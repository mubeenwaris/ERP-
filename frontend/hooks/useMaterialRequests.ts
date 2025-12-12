import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { 
  getDummyMaterialRequests, 
  getMaterialRequestById, 
  createDummyMaterialRequest,
  updateDummyMaterialRequest,
  updateDummyMaterialRequestStatus,
  getDummyMaterialRequestsStore,
  type MaterialRequest, 
  type MaterialRequestStatus, 
  type MaterialRequestPriority, 
  type MaterialRequestItem 
} from '@/data/dummy/factory/material-requests'
import { dummyUsers } from '@/data/dummy/factory/warehouses'

// Use dummy data when backend is not available
const USE_DUMMY_DATA = true // Set to false when backend is ready

export interface MaterialRequestFilters {
  page?: number
  limit?: number
  search?: string
  status?: MaterialRequestStatus
  priority?: MaterialRequestPriority
  requestedBy?: string
  plantId?: string
  warehouseId?: string
  dateFrom?: string
  dateTo?: string
}

export function useMaterialRequests(filters?: MaterialRequestFilters) {
  return useQuery({
    queryKey: ['material-requests', filters],
    queryFn: async () => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 300))
        return getDummyMaterialRequests(filters)
      }
      
      const response = await apiClient.get('/material-requests', { params: filters })
      return response.data
    },
  })
}

export function useMaterialRequest(id: string) {
  return useQuery({
    queryKey: ['material-request', id],
    queryFn: async () => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 200))
        const request = getMaterialRequestById(id)
        if (!request) throw new Error('Material request not found')
        return request
      }
      
      const response = await apiClient.get(`/material-requests/${id}`)
      return response.data
    },
    enabled: !!id,
  })
}

// Export store for mutations
export function getDummyDataStore() {
  return {
    materialRequests: getDummyMaterialRequestsStore(),
  }
}

export interface CreateMaterialRequestDto {
  plantId?: string
  warehouseId?: string
  priority: MaterialRequestPriority
  requiredDate?: string
  notes?: string
  items: Array<{
    productId: string
    quantity: number
    unit: string
    notes?: string
  }>
}

export function useCreateMaterialRequest() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async (data: CreateMaterialRequestDto) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        
        // Get current user (dummy)
        const currentUser = dummyUsers[0]
        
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
            notes: item.notes,
          }
        })
        
        const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0)
        
        const newRequest = createDummyMaterialRequest({
          requestedBy: currentUser,
          requestDate: new Date().toISOString(),
          requiredDate: data.requiredDate,
          plantId: data.plantId,
          plant: data.plantId ? { id: data.plantId, name: 'Plant', code: 'PLT' } : undefined,
          warehouseId: data.warehouseId,
          warehouse: data.warehouseId ? { id: data.warehouseId, name: 'Warehouse', code: 'WH' } : undefined,
          status: 'DRAFT',
          priority: data.priority,
          items,
          itemsCount: items.length,
          totalQuantity,
          notes: data.notes,
        })
        
        queryClient.setQueryData(['material-requests'], (old: any) => {
          if (!old) return { data: [newRequest], meta: { total: 1, page: 1, limit: 20, totalPages: 1 } }
          return {
            ...old,
            data: [newRequest, ...old.data],
            meta: { ...old.meta, total: old.meta.total + 1 },
          }
        })
        
        return newRequest
      }
      
      const response = await apiClient.post('/material-requests', data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['material-requests'] })
    },
  })
}

export interface UpdateMaterialRequestDto {
  priority?: MaterialRequestPriority
  requiredDate?: string
  notes?: string
  items?: Array<{
    productId: string
    quantity: number
    unit: string
    notes?: string
  }>
}

export function useUpdateMaterialRequest() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateMaterialRequestDto }) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        // Convert DTO items to MaterialRequestItem format
        const { dummyProducts } = await import('@/data/dummy/factory/material-requests')
        const items = data.items?.map(item => {
          const product = dummyProducts.find((p: any) => p.id === item.productId)
          return {
            id: `item-${Date.now()}-${Math.random()}`,
            productId: item.productId,
            product: product ? {
              id: product.id,
              name: product.name,
              code: product.code,
              unit: product.unit,
            } : {
              id: item.productId,
              name: 'Unknown Product',
              code: 'UNK',
              unit: item.unit,
            },
            quantity: item.quantity,
            unit: item.unit,
            notes: item.notes,
          }
        }) || undefined
        
        const updateData: Partial<MaterialRequest> = {
          ...data,
          items,
        }
        const updated = updateDummyMaterialRequest(id, updateData)
        if (!updated) throw new Error('Material request not found')
        
        queryClient.setQueryData(['material-request', id], updated)
        queryClient.invalidateQueries({ queryKey: ['material-requests'] })
        
        return updated
      }
      
      const response = await apiClient.patch(`/material-requests/${id}`, data)
      return response.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['material-requests'] })
      queryClient.invalidateQueries({ queryKey: ['material-request', variables.id] })
    },
  })
}

export function useApproveMaterialRequest() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async ({ id, notes }: { id: string; notes?: string }) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const currentUser = dummyUsers[0]
        const updated = updateDummyMaterialRequestStatus(id, 'APPROVED', currentUser, notes)
        if (!updated) throw new Error('Material request not found')
        
        queryClient.setQueryData(['material-request', id], updated)
        queryClient.invalidateQueries({ queryKey: ['material-requests'] })
        
        return updated
      }
      
      const response = await apiClient.post(`/material-requests/${id}/approve`, { notes })
      return response.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['material-requests'] })
      queryClient.invalidateQueries({ queryKey: ['material-request', variables.id] })
    },
  })
}

export function useRejectMaterialRequest() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const currentUser = dummyUsers[0]
        const updated = updateDummyMaterialRequestStatus(id, 'REJECTED', currentUser, reason)
        if (!updated) throw new Error('Material request not found')
        
        // Update rejection reason
        const store = getDummyMaterialRequestsStore()
        const index = store.findIndex(r => r.id === id)
        if (index !== -1) {
          store[index] = { ...updated, rejectionReason: reason }
        }
        
        queryClient.setQueryData(['material-request', id], store[index])
        queryClient.invalidateQueries({ queryKey: ['material-requests'] })
        
        return store[index]
      }
      
      const response = await apiClient.post(`/material-requests/${id}/reject`, { reason })
      return response.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['material-requests'] })
      queryClient.invalidateQueries({ queryKey: ['material-request', variables.id] })
    },
  })
}

export function useReleaseMaterialRequest() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async ({ id, batchSelections }: { id: string; batchSelections?: Array<{ itemId: string; batchId: string; quantity: number }> }) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const currentUser = dummyUsers[0]
        const updated = updateDummyMaterialRequestStatus(id, 'RELEASED', currentUser)
        if (!updated) throw new Error('Material request not found')
        
        queryClient.setQueryData(['material-request', id], updated)
        queryClient.invalidateQueries({ queryKey: ['material-requests'] })
        
        return updated
      }
      
      const response = await apiClient.post(`/material-requests/${id}/release`, { batchSelections })
      return response.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['material-requests'] })
      queryClient.invalidateQueries({ queryKey: ['material-request', variables.id] })
    },
  })
}

export function useCompleteMaterialRequest() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async (id: string) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const currentUser = dummyUsers[0]
        const updated = updateDummyMaterialRequestStatus(id, 'COMPLETED', currentUser)
        if (!updated) throw new Error('Material request not found')
        
        queryClient.setQueryData(['material-request', id], updated)
        queryClient.invalidateQueries({ queryKey: ['material-requests'] })
        
        return updated
      }
      
      const response = await apiClient.post(`/material-requests/${id}/complete`)
      return response.data
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['material-requests'] })
      queryClient.invalidateQueries({ queryKey: ['material-request', id] })
    },
  })
}

export function useDeleteMaterialRequest() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async (id: string) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        return { id }
      }
      
      const response = await apiClient.delete(`/material-requests/${id}`)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['material-requests'] })
    },
  })
}

export type { MaterialRequest, MaterialRequestStatus, MaterialRequestPriority, MaterialRequestItem }

