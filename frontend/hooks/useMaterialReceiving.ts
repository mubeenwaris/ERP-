import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import {
  getDummyMaterialReceivings,
  getMaterialReceivingById,
  createDummyMaterialReceiving,
  updateDummyMaterialReceivingStatus,
  getDummyMaterialReceivingsStore,
  type MaterialReceiving,
  type ReceivingStatus,
  type QualityStatus,
  type ReceivingItem,
  type ReceivingBatch
} from '@/data/dummy/factory/receiving'

// Use dummy data when backend is not available
const getUseDummyData = () => {
  const isAuthBypass = typeof window !== 'undefined' && localStorage.getItem('authBypass') === 'true';
  return process.env.NEXT_PUBLIC_USE_DUMMY_DATA === 'true' || isAuthBypass;
}

export interface MaterialReceivingFilters {
  page?: number
  limit?: number
  search?: string
  status?: ReceivingStatus
  supplierId?: string
  warehouseId?: string
  dateFrom?: string
  dateTo?: string
}

export function useMaterialReceivings(filters?: MaterialReceivingFilters) {
  return useQuery({
    queryKey: ['material-receivings', filters],
    queryFn: async () => {
      if (getUseDummyData()) {
        await new Promise(resolve => setTimeout(resolve, 300))
        return getDummyMaterialReceivings(filters)
      }

      const { data: response } = await apiClient.get('/factory-receiving', { params: filters })
      // Backend ResponseInterceptor wraps: { success: true, data: { receivings: [...], total: ... }, message: "..." }
      // Extract the actual data from the wrapped response
      const responseData = response?.data || response

      // Backend returns: { receivings: [...], total: ... }
      // Convert to expected frontend format: { data: [...], meta: { total, totalPages, ... } }
      if (responseData?.receivings) {
        const limit = filters?.limit ? Number(filters.limit) : 20
        const page = filters?.page ? Number(filters.page) : 1
        const total = responseData.total || 0
        const totalPages = Math.ceil(total / limit)

        return {
          data: responseData.receivings,
          meta: {
            total,
            page,
            limit,
            totalPages,
          },
        }
      }

      // Fallback: if already in expected format
      return responseData
    },
  })
}

export function useMaterialReceiving(id: string) {
  return useQuery({
    queryKey: ['material-receiving', id],
    queryFn: async () => {
      if (getUseDummyData()) {
        await new Promise(resolve => setTimeout(resolve, 200))
        const receiving = getMaterialReceivingById(id)
        if (!receiving) throw new Error('Material receiving not found')
        return receiving
      }

      const { data: response } = await apiClient.get(`/factory-receiving/${id}`)
      // Backend ResponseInterceptor wraps: { success: true, data: {...}, message: "..." }
      // Extract the actual data from the wrapped response
      return response?.data || response
    },
    enabled: !!id,
  })
}

export interface CreateMaterialReceivingDto {
  supplierId?: string
  purchaseOrderId?: string
  receivedDate: string
  warehouseId: string
  zoneId?: string
  notes?: string
  items: Array<{
    productId: string
    quantity: number
    unit: string
    batchNumber?: string
    manufacturingDate?: string
    expiryDate?: string
    notes?: string
  }>
}

export function useCreateMaterialReceiving() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: CreateMaterialReceivingDto) => {
      if (getUseDummyData()) {
        await new Promise(resolve => setTimeout(resolve, 500))

        // Get warehouses from dummy data
        const { dummyWarehouses } = await import('@/data/dummy/factory/warehouses')
        const warehouse = dummyWarehouses.find(w => w.id === data.warehouseId)

        if (!warehouse) {
          throw new Error('Warehouse not found')
        }

        // Get products for items
        const { dummyProducts } = await import('@/data/dummy/factory/material-requests')

        const items = data.items.map(item => {
          const product = dummyProducts.find(p => p.id === item.productId)
          return {
            id: `item-${Date.now()}-${Math.random()}`,
            productId: item.productId,
            product: product ? {
              id: product.id,
              name: product.name,
              code: product.code,
              unit: product.unit,
            } : { id: item.productId, name: 'Unknown Product', code: 'UNK', unit: item.unit },
            quantity: item.quantity,
            unit: item.unit,
            batchNumber: item.batchNumber,
            manufacturingDate: item.manufacturingDate,
            expiryDate: item.expiryDate,
            qualityStatus: 'PENDING' as QualityStatus,
            notes: item.notes,
          }
        })

        const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0)

        const newReceiving = createDummyMaterialReceiving({
          supplierId: data.supplierId,
          supplier: data.supplierId ? { id: data.supplierId, name: 'Supplier', code: 'SUP' } : undefined,
          warehouseId: data.warehouseId,
          warehouse: {
            id: warehouse.id,
            name: warehouse.name,
            code: warehouse.code,
          },
          zoneId: data.zoneId,
          zone: data.zoneId ? { id: data.zoneId, name: 'Zone', code: 'Z' } : undefined,
          receivedDate: data.receivedDate || new Date().toISOString(),
          status: 'PENDING',
          items,
          itemsCount: items.length,
          totalQuantity,
          receivedBy: { id: 'user-1', name: 'Current User', email: 'user@factory.com' },
          notes: data.notes,
        })

        queryClient.setQueryData(['material-receivings'], (old: any) => {
          if (!old) return { data: [newReceiving], meta: { total: 1, page: 1, limit: 20, totalPages: 1 } }
          return {
            ...old,
            data: [newReceiving, ...old.data],
            meta: { ...old.meta, total: old.meta.total + 1 },
          }
        })

        return newReceiving
      }

      // Map frontend DTO to backend DTO format
      // Backend requires: receivingNumber, title, description, receivingType, receivedDate, warehouseId, items
      // Generate receiving number (backend will also generate if not provided, but DTO validation requires it)
      const year = new Date().getFullYear()
      const timestamp = Date.now().toString().slice(-6)
      const receivingNumber = `FR-${year}-${timestamp}`

      // Build backend DTO, omitting undefined values
      const backendDto: any = {
        receivingNumber, // Required by DTO validation
        title: `Material Receiving - ${new Date().toLocaleDateString()}`,
        description: `Material receiving for warehouse ${data.warehouseId}${data.supplierId ? ` from supplier ${data.supplierId}` : ''}`,
        receivingType: data.purchaseOrderId ? 'PURCHASE_ORDER' : 'OTHER',
        receivedDate: data.receivedDate,
        warehouseId: data.warehouseId,
        items: data.items.map(item => {
          const itemDto: any = {
            materialId: item.productId, // Backend uses materialId, frontend uses productId
            expectedQuantity: Number(item.quantity), // Ensure it's a number
            receivedQuantity: Number(item.quantity), // Ensure it's a number (same as expected for new receiving)
          }
          // Only include optional fields if they have values
          if (item.batchNumber) itemDto.batchNumber = item.batchNumber
          if (item.expiryDate) itemDto.expiryDate = item.expiryDate
          if (item.notes) itemDto.specifications = item.notes
          return itemDto
        }),
      }

      // Only include optional fields if they have values
      if (data.supplierId) backendDto.supplierId = data.supplierId
      if (data.purchaseOrderId) backendDto.purchaseOrderId = data.purchaseOrderId
      if (data.notes) backendDto.notes = data.notes

      const { data: response } = await apiClient.post('/factory-receiving', backendDto)
      // Backend ResponseInterceptor wraps: { success: true, data: {...}, message: "..." }
      // Extract the actual data from the wrapped response
      return response?.data || response
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['material-receivings'] })
    },
  })
}

export interface QualityCheckDto {
  items: Array<{
    itemId: string
    qualityStatus: QualityStatus
    qualityNotes?: string
    acceptedQuantity?: number
    rejectedQuantity?: number
    inspectionResults?: string
    observations?: string[]
  }>
}

export function useQualityCheckMaterialReceiving() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: QualityCheckDto }) => {
      if (getUseDummyData()) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const updated = updateDummyMaterialReceivingStatus(id, 'QUALITY_CHECK')
        if (!updated) throw new Error('Material receiving not found')

        queryClient.setQueryData(['material-receiving', id], updated)
        queryClient.invalidateQueries({ queryKey: ['material-receivings'] })

        return updated
      }

      // Backend endpoint is /quality-inspection (not /quality-check)
      // Backend expects: receivingItemId, inspectionType, qualityStatus, results, inspectedById?, notes?, observations?
      // Frontend sends: items array with itemId, qualityStatus, qualityNotes
      // Create quality inspections for each item
      const inspections = await Promise.all(
        data.items.map(async (item: any) => {
          // Map frontend qualityStatus to backend QualityStatus enum
          const backendQualityStatus = item.qualityStatus === 'ACCEPTED' ? 'PASSED' :
            item.qualityStatus === 'REJECTED' ? 'FAILED' :
              item.qualityStatus === 'INSPECTED' ? 'CONDITIONAL' : 'PASSED'

          // Build inspection DTO matching backend CreateQualityInspectionDto
          const inspectionDto: any = {
            receivingItemId: item.itemId, // Required - will be used in relation syntax by backend
            inspectionType: 'VISUAL' as const, // Default to VISUAL
            qualityStatus: backendQualityStatus, // Required - PASSED, FAILED, or CONDITIONAL
            results: item.inspectionResults || item.qualityNotes || backendQualityStatus, // Required - use inspectionResults if provided
          }

          // Optional fields - only include if they have values
          if (item.qualityNotes) {
            inspectionDto.notes = item.qualityNotes
          }

          if (item.observations && Array.isArray(item.observations) && item.observations.length > 0) {
            // Filter out empty observations
            const validObservations = item.observations.filter((obs: string) => obs && obs.trim() !== '')
            if (validObservations.length > 0) {
              inspectionDto.observations = validObservations
            }
          }

          const { data: response } = await apiClient.post(`/factory-receiving/${id}/quality-inspection`, inspectionDto)
          return response?.data || response
        })
      )

      return inspections
    },
    onSuccess: async (_, variables) => {
      // Invalidate all receiving queries to ensure fresh data
      await queryClient.invalidateQueries({ queryKey: ['material-receivings'] })
      await queryClient.invalidateQueries({ queryKey: ['material-receiving', variables.id] })
      // Refetch immediately to get updated status
      await queryClient.refetchQueries({ queryKey: ['material-receivings'] })
      await queryClient.refetchQueries({ queryKey: ['material-receiving', variables.id] })
    },
  })
}

export function useAcceptMaterialReceiving() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      if (getUseDummyData()) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const updated = updateDummyMaterialReceivingStatus(id, 'ACCEPTED')
        if (!updated) throw new Error('Material receiving not found')

        queryClient.setQueryData(['material-receiving', id], updated)
        queryClient.invalidateQueries({ queryKey: ['material-receivings'] })

        return updated
      }

      const { data: response } = await apiClient.post(`/factory-receiving/${id}/accept`)
      // Backend ResponseInterceptor wraps: { success: true, data: {...}, message: "..." }
      return response?.data || response
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['material-receivings'] })
      queryClient.invalidateQueries({ queryKey: ['material-receiving', id] })
    },
  })
}

export function useRejectMaterialReceiving() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      if (getUseDummyData()) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const updated = updateDummyMaterialReceivingStatus(id, 'REJECTED')
        if (!updated) throw new Error('Material receiving not found')

        queryClient.setQueryData(['material-receiving', id], updated)
        queryClient.invalidateQueries({ queryKey: ['material-receivings'] })

        return updated
      }

      const { data: response } = await apiClient.post(`/factory-receiving/${id}/reject`, { reason })
      // Backend ResponseInterceptor wraps: { success: true, data: {...}, message: "..." }
      return response?.data || response
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['material-receivings'] })
      queryClient.invalidateQueries({ queryKey: ['material-receiving', variables.id] })
    },
  })
}

export function useStartInspectionMaterialReceiving() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, comments }: { id: string; comments?: string }) => {
      if (getUseDummyData()) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const updated = updateDummyMaterialReceivingStatus(id, 'INSPECTING')
        if (!updated) throw new Error('Material receiving not found')

        queryClient.setQueryData(['material-receiving', id], updated)
        queryClient.invalidateQueries({ queryKey: ['material-receivings'] })

        return updated
      }

      const { data: response } = await apiClient.patch(`/factory-receiving/${id}/start-inspection`, { comments: comments || '' })
      // Backend ResponseInterceptor wraps: { success: true, data: {...}, message: "..." }
      return response?.data || response
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['material-receivings'] })
      queryClient.invalidateQueries({ queryKey: ['material-receiving', variables.id] })
    },
  })
}

export function useUpdateReceivingStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      if (getUseDummyData()) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const updated = updateDummyMaterialReceivingStatus(id, status as any)
        if (!updated) throw new Error('Material receiving not found')

        queryClient.setQueryData(['material-receiving', id], updated)
        queryClient.invalidateQueries({ queryKey: ['material-receivings'] })

        return updated
      }

      const { data: response } = await apiClient.patch(`/factory-receiving/${id}/status`, { status })
      // Backend ResponseInterceptor wraps: { success: true, data: {...}, message: "..." }
      return response?.data || response
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['material-receivings'] })
      queryClient.invalidateQueries({ queryKey: ['material-receiving', variables.id] })
    },
  })
}

export function useDeleteMaterialReceiving() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      if (getUseDummyData()) {
        await new Promise(resolve => setTimeout(resolve, 500))
        return { id }
      }

      const { data: response } = await apiClient.delete(`/factory-receiving/${id}`)
      // Backend ResponseInterceptor wraps: { success: true, data: {...}, message: "..." }
      return response?.data || response
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['material-receivings'] })
    },
  })
}

export type { MaterialReceiving, ReceivingStatus, QualityStatus, ReceivingItem, ReceivingBatch }

