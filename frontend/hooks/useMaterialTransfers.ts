import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { 
  getDummyMaterialTransfers, 
  getMaterialTransferById, 
  createDummyMaterialTransfer,
  updateDummyMaterialTransferStatus,
  getDummyMaterialTransfersStore,
  type MaterialTransfer, 
  type MaterialTransferStatus, 
  type MaterialTransferItem 
} from '@/data/dummy/factory/material-transfers'

// Use dummy data when backend is not available
const USE_DUMMY_DATA = true // Set to false when backend is ready

export interface MaterialTransferFilters {
  page?: number
  limit?: number
  search?: string
  status?: MaterialTransferStatus
  fromWarehouseId?: string
  toWarehouseId?: string
  productId?: string
  dateFrom?: string
  dateTo?: string
}

export function useMaterialTransfers(filters?: MaterialTransferFilters) {
  return useQuery({
    queryKey: ['material-transfers', filters],
    queryFn: async () => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 300))
        return getDummyMaterialTransfers(filters)
      }
      
      const response = await apiClient.get('/material-transfers', { params: filters })
      return response.data
    },
  })
}

export function useMaterialTransfer(id: string) {
  return useQuery({
    queryKey: ['material-transfer', id],
    queryFn: async () => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 200))
        const transfer = getMaterialTransferById(id)
        if (!transfer) throw new Error('Material transfer not found')
        return transfer
      }
      
      const response = await apiClient.get(`/material-transfers/${id}`)
      return response.data
    },
    enabled: !!id,
  })
}

export interface CreateMaterialTransferDto {
  fromWarehouseId: string
  fromZoneId?: string
  toWarehouseId: string
  toZoneId?: string
  transferDate: string
  expectedDeliveryDate?: string
  notes?: string
  items: Array<{
    productId: string
    batchId?: string
    quantity: number
    unit: string
    notes?: string
  }>
}

export function useCreateMaterialTransfer() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async (data: CreateMaterialTransferDto) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        
        // Get warehouses from dummy data
        const { dummyWarehouses } = await import('@/data/dummy/factory/warehouses')
        const fromWarehouse = dummyWarehouses.find(w => w.id === data.fromWarehouseId)
        const toWarehouse = dummyWarehouses.find(w => w.id === data.toWarehouseId)
        
        if (!fromWarehouse || !toWarehouse) {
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
            batchId: item.batchId,
            notes: item.notes,
          }
        })
        
        const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0)
        
        const newTransfer = createDummyMaterialTransfer({
          fromWarehouseId: data.fromWarehouseId,
          fromWarehouse: {
            id: fromWarehouse.id,
            name: fromWarehouse.name,
            code: fromWarehouse.code,
          },
          fromZoneId: data.fromZoneId,
          toWarehouseId: data.toWarehouseId,
          toWarehouse: {
            id: toWarehouse.id,
            name: toWarehouse.name,
            code: toWarehouse.code,
          },
          toZoneId: data.toZoneId,
          transferDate: data.transferDate || new Date().toISOString(),
          expectedDeliveryDate: data.expectedDeliveryDate,
          status: 'PENDING',
          items,
          itemsCount: items.length,
          totalQuantity,
          notes: data.notes,
          createdBy: { id: 'user-1', name: 'Current User', email: 'user@factory.com' },
          receivedBy: undefined,
        })
        
        queryClient.setQueryData(['material-transfers'], (old: any) => {
          if (!old) return { data: [newTransfer], meta: { total: 1, page: 1, limit: 20, totalPages: 1 } }
          return {
            ...old,
            data: [newTransfer, ...old.data],
            meta: { ...old.meta, total: old.meta.total + 1 },
          }
        })
        
        return newTransfer
      }
      
      const response = await apiClient.post('/material-transfers', data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['material-transfers'] })
    },
  })
}

export interface ReceiveMaterialTransferDto {
  items: Array<{
    itemId: string
    receivedQuantity: number
    notes?: string
  }>
}

export function useReceiveMaterialTransfer() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: ReceiveMaterialTransferDto }) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const updated = updateDummyMaterialTransferStatus(id, 'RECEIVED')
        if (!updated) throw new Error('Material transfer not found')
        
        queryClient.setQueryData(['material-transfer', id], updated)
        queryClient.invalidateQueries({ queryKey: ['material-transfers'] })
        
        return updated
      }
      
      const response = await apiClient.post(`/material-transfers/${id}/receive`, data)
      return response.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['material-transfers'] })
      queryClient.invalidateQueries({ queryKey: ['material-transfer', variables.id] })
    },
  })
}

export function useCompleteMaterialTransfer() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async (id: string) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const updated = updateDummyMaterialTransferStatus(id, 'COMPLETED')
        if (!updated) throw new Error('Material transfer not found')
        
        queryClient.setQueryData(['material-transfer', id], updated)
        queryClient.invalidateQueries({ queryKey: ['material-transfers'] })
        
        return updated
      }
      
      const response = await apiClient.post(`/material-transfers/${id}/complete`)
      return response.data
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['material-transfers'] })
      queryClient.invalidateQueries({ queryKey: ['material-transfer', id] })
    },
  })
}

export function useCancelMaterialTransfer() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async (id: string) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const updated = updateDummyMaterialTransferStatus(id, 'CANCELLED')
        if (!updated) throw new Error('Material transfer not found')
        
        queryClient.setQueryData(['material-transfer', id], updated)
        queryClient.invalidateQueries({ queryKey: ['material-transfers'] })
        
        return updated
      }
      
      const response = await apiClient.post(`/material-transfers/${id}/cancel`)
      return response.data
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['material-transfers'] })
      queryClient.invalidateQueries({ queryKey: ['material-transfer', id] })
    },
  })
}

export function useDeleteMaterialTransfer() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async (id: string) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        return { id }
      }
      
      const response = await apiClient.delete(`/material-transfers/${id}`)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['material-transfers'] })
    },
  })
}

export type { MaterialTransfer, MaterialTransferStatus, MaterialTransferItem }

