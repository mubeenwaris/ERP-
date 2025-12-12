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
const USE_DUMMY_DATA = true // Set to false when backend is ready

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
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 300))
        return getDummyMaterialReceivings(filters)
      }
      
      const response = await apiClient.get('/material-receivings', { params: filters })
      return response.data
    },
  })
}

export function useMaterialReceiving(id: string) {
  return useQuery({
    queryKey: ['material-receiving', id],
    queryFn: async () => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 200))
        const receiving = getMaterialReceivingById(id)
        if (!receiving) throw new Error('Material receiving not found')
        return receiving
      }
      
      const response = await apiClient.get(`/material-receivings/${id}`)
      return response.data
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
      if (USE_DUMMY_DATA) {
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
      
      const response = await apiClient.post('/material-receivings', data)
      return response.data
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
  }>
}

export function useQualityCheckMaterialReceiving() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: QualityCheckDto }) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const updated = updateDummyMaterialReceivingStatus(id, 'QUALITY_CHECK')
        if (!updated) throw new Error('Material receiving not found')
        
        queryClient.setQueryData(['material-receiving', id], updated)
        queryClient.invalidateQueries({ queryKey: ['material-receivings'] })
        
        return updated
      }
      
      const response = await apiClient.post(`/material-receivings/${id}/quality-check`, data)
      return response.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['material-receivings'] })
      queryClient.invalidateQueries({ queryKey: ['material-receiving', variables.id] })
    },
  })
}

export function useAcceptMaterialReceiving() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async (id: string) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const updated = updateDummyMaterialReceivingStatus(id, 'ACCEPTED')
        if (!updated) throw new Error('Material receiving not found')
        
        queryClient.setQueryData(['material-receiving', id], updated)
        queryClient.invalidateQueries({ queryKey: ['material-receivings'] })
        
        return updated
      }
      
      const response = await apiClient.post(`/material-receivings/${id}/accept`)
      return response.data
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
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const updated = updateDummyMaterialReceivingStatus(id, 'REJECTED')
        if (!updated) throw new Error('Material receiving not found')
        
        queryClient.setQueryData(['material-receiving', id], updated)
        queryClient.invalidateQueries({ queryKey: ['material-receivings'] })
        
        return updated
      }
      
      const response = await apiClient.post(`/material-receivings/${id}/reject`, { reason })
      return response.data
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
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        return { id }
      }
      
      const response = await apiClient.delete(`/material-receivings/${id}`)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['material-receivings'] })
    },
  })
}

export type { MaterialReceiving, ReceivingStatus, QualityStatus, ReceivingItem, ReceivingBatch }

