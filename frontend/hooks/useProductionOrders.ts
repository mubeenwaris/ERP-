// React Query hooks for production orders
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import {
  getDummyProductionOrders,
  getDummyProductionOrderById,
  createDummyProductionOrder,
  updateDummyProductionOrder,
  deleteDummyProductionOrder,
  getDummyProductionOrdersStore,
  type ProductionOrder,
  type ProductionOrderStatus,
} from '@/data/dummy/factory/production-orders'

// Set to true to use dummy data (frontend-only mode)
// Set to false when backend is ready
const USE_DUMMY_DATA = true

export type { ProductionOrder, ProductionOrderStatus }

export interface ProductionOrderFilters {
  status?: ProductionOrderStatus
  plantId?: string
  productionLineId?: string
  productId?: string
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  search?: string
  page?: number
  limit?: number
}

export interface CreateProductionOrderDto {
  workOrderId?: string
  productId: string
  plannedQuantity: number
  plantId: string
  productionLineId?: string
  plannedStartDate: string
  plannedEndDate: string
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  notes?: string
  materialIssues?: Array<{
    materialId: string
    batchId?: string
    requiredQuantity: number
    warehouseId: string
    zoneId?: string
  }>
}

export interface UpdateProductionOrderDto extends Partial<CreateProductionOrderDto> {
  status?: ProductionOrderStatus
  completedQuantity?: number
}

// Get all production orders
export function useProductionOrders(filters?: ProductionOrderFilters) {
  return useQuery({
    queryKey: ['production-orders', filters],
    queryFn: async () => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 300))
        return getDummyProductionOrders(filters)
      }
      
      const params = new URLSearchParams()
      if (filters?.status) params.append('status', filters.status)
      if (filters?.plantId) params.append('plantId', filters.plantId)
      if (filters?.productionLineId) params.append('productionLineId', filters.productionLineId)
      if (filters?.productId) params.append('productId', filters.productId)
      if (filters?.priority) params.append('priority', filters.priority)
      if (filters?.search) params.append('search', filters.search)
      if (filters?.page) params.append('page', String(filters.page))
      if (filters?.limit) params.append('limit', String(filters.limit))
      
      const response = await apiClient.get(`/production-orders?${params.toString()}`)
      return response.data
    },
  })
}

// Get production order by ID
export function useProductionOrder(id: string) {
  return useQuery({
    queryKey: ['production-orders', id],
    queryFn: async () => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 200))
        const order = getDummyProductionOrderById(id)
        if (!order) throw new Error('Production order not found')
        return order
      }
      
      const response = await apiClient.get(`/production-orders/${id}`)
      return response.data
    },
    enabled: !!id,
  })
}

// Create production order
export function useCreateProductionOrder() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async (data: CreateProductionOrderDto) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        
        // Get related data for the order
        const { getDummyPlants } = await import('@/data/dummy/factory/plants')
        const { dummyProducts } = await import('@/data/dummy/factory/warehouse-stock')
        
        const plant = getDummyPlants({ limit: 100 }).data.find(p => p.id === data.plantId)
        const product = dummyProducts.find(p => p.id === data.productId)
        
        if (!plant || !product) {
          throw new Error('Plant or product not found')
        }
        
        const newOrder = createDummyProductionOrder({
          workOrderId: data.workOrderId,
          productId: data.productId,
          product: {
            id: product.id,
            name: product.name,
            sku: product.sku,
            category: product.category,
          },
          plannedQuantity: data.plannedQuantity,
          completedQuantity: 0,
          plantId: data.plantId,
          plant: {
            id: plant.id,
            name: plant.name,
            code: plant.code,
          },
          productionLineId: data.productionLineId,
          plannedStartDate: data.plannedStartDate,
          plannedEndDate: data.plannedEndDate,
          status: 'DRAFT',
          priority: data.priority || 'MEDIUM',
          materialIssues: data.materialIssues?.map(issue => ({
            id: `issue-${Date.now()}-${Math.random()}`,
            materialId: issue.materialId,
            material: {
              id: issue.materialId,
              name: 'Material',
              sku: 'MAT-001',
              unit: 'KG',
            },
            batchId: issue.batchId,
            requiredQuantity: issue.requiredQuantity,
            issuedQuantity: 0,
            warehouseId: issue.warehouseId,
          })) || [],
          progress: {
            completedQuantity: 0,
            plannedQuantity: data.plannedQuantity,
            percentage: 0,
            lastUpdated: new Date().toISOString(),
            qualityChecks: 0,
            wasteRecords: 0,
            wasteQuantity: 0,
          },
          finishedGoodsBatches: [],
          notes: data.notes,
          createdBy: {
            id: 'user-1',
            name: 'Current User',
            email: 'user@example.com',
          },
        })
        
        // Update store reference
        queryClient.setQueryData(['production-orders'], (old: any) => {
          if (!old) return { data: [newOrder], meta: { total: 1, page: 1, limit: 20, totalPages: 1 } }
          return {
            ...old,
            data: [...old.data, newOrder],
            meta: { ...old.meta, total: old.meta.total + 1 },
          }
        })
        
        return newOrder
      }
      
      const response = await apiClient.post('/production-orders', data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production-orders'] })
    },
  })
}

// Update production order
export function useUpdateProductionOrder() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateProductionOrderDto }) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        // Convert DTO materialIssues to MaterialIssue format
        const { dummyProducts } = await import('@/data/dummy/factory/warehouse-stock')
        const materialIssues = data.materialIssues?.map(issue => {
          const product = dummyProducts.find((p: any) => p.id === issue.materialId)
          return {
            id: `issue-${Date.now()}-${Math.random()}`,
            materialId: issue.materialId,
            material: product ? {
              id: product.id,
              name: product.name,
              sku: product.sku || '',
              unit: 'UNIT', // warehouse-stock products don't have unit, default to UNIT
            } : {
              id: issue.materialId,
              name: 'Unknown Material',
              sku: 'UNK',
              unit: 'UNIT',
            },
            batchId: issue.batchId,
            requiredQuantity: issue.requiredQuantity,
            issuedQuantity: 0,
            warehouseId: issue.warehouseId,
            zoneId: issue.zoneId,
          }
        }) || undefined
        
        const updateData: Partial<ProductionOrder> = {
          ...data,
          materialIssues,
        }
        const updated = updateDummyProductionOrder(id, updateData)
        if (!updated) throw new Error('Production order not found')
        
        // Update store reference
        queryClient.setQueryData(['production-orders'], (old: any) => {
          if (!old) return old
          return {
            ...old,
            data: old.data.map((o: ProductionOrder) => o.id === id ? updated : o),
          }
        })
        queryClient.setQueryData(['production-orders', id], updated)
        
        return updated
      }
      
      const response = await apiClient.patch(`/production-orders/${id}`, data)
      return response.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['production-orders'] })
      queryClient.invalidateQueries({ queryKey: ['production-orders', variables.id] })
    },
  })
}

// Delete production order
export function useDeleteProductionOrder() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async (id: string) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const deleted = deleteDummyProductionOrder(id)
        if (!deleted) throw new Error('Production order not found')
        
        // Update store reference
        queryClient.setQueryData(['production-orders'], (old: any) => {
          if (!old) return old
          return {
            ...old,
            data: old.data.filter((o: ProductionOrder) => o.id !== id),
            meta: { ...old.meta, total: old.meta.total - 1 },
          }
        })
        
        return { success: true }
      }
      
      const response = await apiClient.delete(`/production-orders/${id}`)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production-orders'] })
    },
  })
}

// Start production
export function useStartProduction() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async (id: string) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const updated = updateDummyProductionOrder(id, {
          status: 'IN_PROGRESS',
          startDate: new Date().toISOString(),
        })
        if (!updated) throw new Error('Production order not found')
        
        queryClient.setQueryData(['production-orders', id], updated)
        queryClient.invalidateQueries({ queryKey: ['production-orders'] })
        
        return updated
      }
      
      const response = await apiClient.post(`/production-orders/${id}/start`)
      return response.data
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['production-orders', id] })
      queryClient.invalidateQueries({ queryKey: ['production-orders'] })
    },
  })
}

// Complete production
export function useCompleteProduction() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async ({ id, completedQuantity }: { id: string; completedQuantity: number }) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const order = getDummyProductionOrderById(id)
        if (!order) throw new Error('Production order not found')
        
        const updated = updateDummyProductionOrder(id, {
          status: 'COMPLETED',
          completedQuantity,
          endDate: new Date().toISOString(),
        })
        
        queryClient.setQueryData(['production-orders', id], updated)
        queryClient.invalidateQueries({ queryKey: ['production-orders'] })
        
        return updated
      }
      
      const response = await apiClient.post(`/production-orders/${id}/complete`, { completedQuantity })
      return response.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['production-orders', variables.id] })
      queryClient.invalidateQueries({ queryKey: ['production-orders'] })
    },
  })
}

// Issue materials
export function useIssueMaterials() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async ({ id, materialIssues }: { id: string; materialIssues: Array<{ materialIssueId: string; batchId?: string; quantity: number }> }) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const order = getDummyProductionOrderById(id)
        if (!order) throw new Error('Production order not found')
        
        const updatedMaterialIssues = order.materialIssues.map(issue => {
          const update = materialIssues.find(mi => mi.materialIssueId === issue.id)
          if (update) {
            return {
              ...issue,
              batchId: update.batchId || issue.batchId,
              issuedQuantity: update.quantity,
              issuedAt: new Date().toISOString(),
              issuedBy: {
                id: 'user-1',
                name: 'Current User',
              },
            }
          }
          return issue
        })
        
        const updated = updateDummyProductionOrder(id, {
          materialIssues: updatedMaterialIssues,
        })
        
        queryClient.setQueryData(['production-orders', id], updated)
        queryClient.invalidateQueries({ queryKey: ['production-orders'] })
        
        return updated
      }
      
      const response = await apiClient.post(`/production-orders/${id}/issue-materials`, { materialIssues })
      return response.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['production-orders', variables.id] })
      queryClient.invalidateQueries({ queryKey: ['production-orders'] })
    },
  })
}

// Update progress
export function useUpdateProgress() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async ({ id, completedQuantity }: { id: string; completedQuantity: number }) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const updated = updateDummyProductionOrder(id, {
          completedQuantity,
        })
        if (!updated) throw new Error('Production order not found')
        
        queryClient.setQueryData(['production-orders', id], updated)
        queryClient.invalidateQueries({ queryKey: ['production-orders'] })
        
        return updated
      }
      
      const response = await apiClient.patch(`/production-orders/${id}/progress`, { completedQuantity })
      return response.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['production-orders', variables.id] })
      queryClient.invalidateQueries({ queryKey: ['production-orders'] })
    },
  })
}

// Export store for mutations
export function getDummyDataStore() {
  return {
    productionOrders: getDummyProductionOrdersStore(),
  }
}

