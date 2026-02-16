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
} from '@/data/dummy/factory/production-orders'
import { ProductionOrder, ProductionOrderStatus, ApiResponse } from '@/types/common'

const getUseDummyData = () => {
  const isAuthBypass = typeof window !== 'undefined' && localStorage.getItem('authBypass') === 'true'
  return process.env.NEXT_PUBLIC_USE_DUMMY_DATA === 'true' || isAuthBypass
}

export type { ProductionOrder, ProductionOrderStatus }

interface BackendProductionOrder {
  id: string
  orderNumber: string
  workOrderId?: string
  productId: string
  product?: {
    id: string
    name: string
    sku?: string
    category?: string
  }
  quantity: number
  completedQuantity?: number
  scrapQuantity?: number
  plantId: string
  plant?: {
    id: string
    name: string
    code?: string
  }
  productionLineId?: string
  productionLine?: {
    id: string
    name: string
    code?: string
  }
  actualStartDate?: string
  actualEndDate?: string
  scheduledStartDate?: string
  scheduledEndDate?: string
  status: string
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  materials?: Array<{
    id: string
    materialId: string
    material?: {
      id: string
      name: string
      sku?: string
      unit?: string
    }
    requiredQuantity: number
    actualQuantity?: number
    warehouseId?: string
    warehouse?: {
      id: string
      name: string
    }
    batchId?: string
    batch?: {
      id: string
      batchNumber: string
    }
  }>
  notes?: string
  createdBy?: {
    id: string
    name?: string
    email?: string
  }
  createdById?: string
  createdAt: string
  updatedAt: string
}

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
  orderNumber?: string | number // Optional - backend generates if not provided, accepts string or number
  title: string // Required by backend
  description: string // Required by backend
  productId: string
  quantity: number // Backend expects 'quantity', not 'plannedQuantity'
  plantId: string
  productionLineId?: string
  scheduledStartDate: string // Backend expects 'scheduledStartDate', not 'plannedStartDate'
  scheduledEndDate: string // Backend expects 'scheduledEndDate', not 'plannedEndDate'
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT' // Required by backend
  materialIds?: string[] // Optional array of material UUIDs
  materials?: Array<{
    materialId: string
    requiredQuantity: number
    warehouseId?: string
  }>
  sourceWarehouseId?: string
  notes?: string
  // Frontend-only fields (not sent to backend)
  workOrderId?: string
  plannedQuantity?: number
  plannedStartDate?: string
  plannedEndDate?: string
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

// Map backend status to frontend status
function mapBackendStatusToFrontend(backendStatus: string): ProductionOrderStatus {
  // Backend: PENDING, DRAFT, APPROVED, PLANNED, IN_PROGRESS, COMPLETED, CANCELLED, ON_HOLD
  // Frontend: DRAFT, APPROVED, PLANNED, IN_PROGRESS, COMPLETED, CANCELLED
  const statusMap: Record<string, ProductionOrderStatus> = {
    'PENDING': 'DRAFT',
    'DRAFT': 'DRAFT',
    'APPROVED': 'APPROVED',
    'PLANNED': 'PLANNED',
    'IN_PROGRESS': 'IN_PROGRESS',
    'COMPLETED': 'COMPLETED',
    'CANCELLED': 'CANCELLED',
    'ON_HOLD': 'PLANNED', // Map ON_HOLD to PLANNED for frontend
  }
  return statusMap[backendStatus] || 'DRAFT'
}

// Map frontend status to backend status
function mapFrontendStatusToBackend(frontendStatus: ProductionOrderStatus): string {
  // Frontend: DRAFT, APPROVED, PLANNED, IN_PROGRESS, COMPLETED, CANCELLED
  // Backend: PENDING, DRAFT, APPROVED, PLANNED, IN_PROGRESS, COMPLETED, CANCELLED, ON_HOLD
  const statusMap: Record<ProductionOrderStatus, string> = {
    'DRAFT': 'PENDING',
    'APPROVED': 'APPROVED',
    'PLANNED': 'PLANNED',
    'IN_PROGRESS': 'IN_PROGRESS',
    'COMPLETED': 'COMPLETED',
    'CANCELLED': 'CANCELLED',
    'all': '',
  }
  return statusMap[frontendStatus] || 'PENDING'
}

// Transform backend production order to frontend format
function transformProductionOrder(order: BackendProductionOrder): ProductionOrder {
  const quantity = order.quantity || 0
  const completedQuantity = order.completedQuantity || 0
  const percentage = quantity > 0 ? Math.round((completedQuantity / quantity) * 100) : 0

  return {
    id: order.id,
    orderNumber: order.orderNumber,
    workOrderId: order.workOrderId,
    productId: order.productId,
    quantity: quantity,
    product: order.product ? {
      id: order.product.id,
      name: order.product.name,
      sku: order.product.sku || '',
      category: order.product.category || '',
    } : {
      id: order.productId,
      name: 'Unknown Product',
      sku: '',
      category: '',
    },
    plannedQuantity: quantity,
    completedQuantity: completedQuantity,
    plantId: order.plantId,
    plant: order.plant ? {
      id: order.plant.id,
      name: order.plant.name,
      code: order.plant.code || '',
    } : {
      id: order.plantId,
      name: 'Unknown Plant',
      code: '',
    },
    productionLineId: order.productionLineId,
    productionLine: order.productionLine ? {
      id: order.productionLine.id,
      name: order.productionLine.name,
      code: order.productionLine.code || '',
    } : undefined,
    startDate: order.actualStartDate ? new Date(order.actualStartDate).toISOString() : undefined,
    endDate: order.actualEndDate ? new Date(order.actualEndDate).toISOString() : undefined,
    plannedStartDate: order.scheduledStartDate ? new Date(order.scheduledStartDate).toISOString() : undefined,
    plannedEndDate: order.scheduledEndDate ? new Date(order.scheduledEndDate).toISOString() : undefined,
    status: mapBackendStatusToFrontend(order.status),
    priority: order.priority,
    materialIssues: order.materials?.map((m) => ({
      id: m.id,
      materialId: m.materialId,
      material: m.material ? {
        id: m.material.id,
        name: m.material.name,
        sku: m.material.sku || '',
        unit: m.material.unit || 'UNIT',
      } : {
        id: m.materialId,
        name: 'Unknown Material',
        sku: '',
        unit: 'UNIT',
      },
      requiredQuantity: m.requiredQuantity || 0,
      issuedQuantity: m.actualQuantity || 0,
      warehouseId: m.warehouseId || '',
      warehouse: m.warehouse ? {
        id: m.warehouse.id,
        name: m.warehouse.name,
      } : undefined,
      batch: m.batch ? {
        id: m.batch.id,
        batchNumber: m.batch.batchNumber,
      } : undefined,
    })) || [],
    progress: {
      completedQuantity: completedQuantity,
      plannedQuantity: quantity,
      percentage: percentage,
      lastUpdated: order.updatedAt ? new Date(order.updatedAt).toISOString() : new Date().toISOString(),
      qualityChecks: 0,
      wasteRecords: 0,
      wasteQuantity: order.scrapQuantity || 0,
    },
    finishedGoodsBatches: [],
    notes: order.notes,
    createdBy: order.createdBy ? {
      id: order.createdBy.id,
      name: order.createdBy.name || order.createdBy.email || 'Unknown',
      email: order.createdBy.email || '',
    } : {
      id: order.createdById || 'unknown',
      name: 'Unknown',
      email: '',
    },
    createdAt: order.createdAt ? new Date(order.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: order.updatedAt ? new Date(order.updatedAt).toISOString() : new Date().toISOString(),
  }
}

// Get all production orders
export function useProductionOrders(filters?: ProductionOrderFilters) {
  return useQuery({
    queryKey: ['production-orders', filters],
    queryFn: async () => {
      if (getUseDummyData()) {
        await new Promise(resolve => setTimeout(resolve, 300))
        return getDummyProductionOrders(filters)
      }

      const params = new URLSearchParams()
      if (filters?.status) {
        // Map frontend status to backend status for API call
        const backendStatus = mapFrontendStatusToBackend(filters.status)
        params.append('status', backendStatus)
      }
      if (filters?.plantId) params.append('plantId', filters.plantId)
      if (filters?.productionLineId) params.append('productionLineId', filters.productionLineId)
      if (filters?.productId) params.append('productId', filters.productId)
      if (filters?.priority) params.append('priority', filters.priority)
      if (filters?.search) params.append('search', filters.search)
      if (filters?.page) params.append('page', String(filters.page))
      if (filters?.limit) params.append('limit', String(filters.limit))

      const { data: response } = await apiClient.get(`/production-orders?${params.toString()}`)
      // Backend ResponseInterceptor wraps: { success: true, data: { orders: [...], total: number }, message: "..." }
      // Backend service returns: { orders: [...], total: number }
      // So response.data = { orders: [...], total: number }
      const responseData = response?.data || response

      // Extract orders array from paginated response
      // responseData should be { orders: [...], total: number }
      const rawOrdersArray = Array.isArray(responseData)
        ? responseData
        : (responseData?.orders || responseData?.data || [])

      // Transform backend orders to frontend format
      const ordersArray = rawOrdersArray.map(transformProductionOrder)

      // Calculate total pages from total count
      const limit = Number(filters?.limit || 10)
      const total = responseData?.total || ordersArray.length
      const totalPages = Math.ceil(total / limit)

      return {
        data: ordersArray,
        meta: {
          total,
          totalPages,
          page: Number(filters?.page || 1),
          limit
        }
      }
    },
  })
}

// Get production order by ID
export function useProductionOrder(id: string) {
  return useQuery({
    queryKey: ['production-orders', id],
    queryFn: async () => {
      if (getUseDummyData()) {
        await new Promise(resolve => setTimeout(resolve, 200))
        const order = getDummyProductionOrderById(id)
        if (!order) throw new Error('Production order not found')
        return order
      }

      const { data: response } = await apiClient.get(`/production-orders/${id}`)
      // Backend ResponseInterceptor wraps: { success: true, data: {...}, message: "..." }
      // Extract the actual data from the wrapped response
      const orderData = response?.data || response
      // Transform backend order to frontend format
      return transformProductionOrder(orderData)
    },
    enabled: !!id,
  })
}

// Create production order
export function useCreateProductionOrder() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: CreateProductionOrderDto) => {
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/56a9e1c9-01c1-40be-a4cd-798dd9e71b5f', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ location: 'useProductionOrders.ts:create', message: 'Received create data', data: { dataKeys: Object.keys(data), hasTitle: !!data.title, hasDescription: !!data.description, hasQuantity: !!data.quantity, hasPlannedQuantity: !!data.plannedQuantity, hasScheduledStartDate: !!data.scheduledStartDate, hasPlannedStartDate: !!data.plannedStartDate, rawData: data }, timestamp: Date.now(), sessionId: 'debug-session', runId: 'run1', hypothesisId: 'B' }) }).catch(() => { })
      // #endregion

      // Transform frontend DTO to backend DTO format
      // Backend requires: title, description, quantity, scheduledStartDate, scheduledEndDate, priority
      // orderNumber is optional - backend generates it if not provided, but accepts string or number if provided
      const backendPayload: any = {
        productId: data.productId,
        quantity: data.quantity || data.plannedQuantity || 0, // Map plannedQuantity to quantity
        plantId: data.plantId,
        scheduledStartDate: data.scheduledStartDate || data.plannedStartDate || new Date().toISOString(),
        scheduledEndDate: data.scheduledEndDate || data.plannedEndDate || new Date().toISOString(),
        priority: data.priority || 'MEDIUM',
      }

      // Include orderNumber if provided (accepts string or number - backend will transform)
      if (data.orderNumber !== undefined && data.orderNumber !== null) {
        // Backend Transform will convert number to string if needed
        backendPayload.orderNumber = data.orderNumber
      }

      // Only include optional fields if they have values (don't send undefined)
      if (data.productionLineId) {
        backendPayload.productionLineId = data.productionLineId
      }
      if (data.notes) {
        backendPayload.notes = data.notes
      }
      if (data.materialIds && data.materialIds.length > 0) {
        backendPayload.materialIds = data.materialIds
      }
      if (data.materials && data.materials.length > 0) {
        backendPayload.materials = data.materials
      }
      if (data.sourceWarehouseId) {
        backendPayload.sourceWarehouseId = data.sourceWarehouseId
      }

      // Add required fields (title and description are required by backend)
      if (data.title) {
        backendPayload.title = data.title
      } else {
        backendPayload.title = `Production Order for ${data.productId}`
      }

      if (data.description) {
        backendPayload.description = data.description
      } else {
        backendPayload.description = `Production order created for product ${data.productId}`
      }

      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/56a9e1c9-01c1-40be-a4cd-798dd9e71b5f', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ location: 'useProductionOrders.ts:create', message: 'Transformed backend payload', data: { payloadKeys: Object.keys(backendPayload), payload: backendPayload }, timestamp: Date.now(), sessionId: 'debug-session', runId: 'run1', hypothesisId: 'B' }) }).catch(() => { })
      // #endregion

      if (getUseDummyData()) {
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
          plannedQuantity: data.quantity || data.plannedQuantity || 0,
          completedQuantity: 0,
          plantId: data.plantId,
          plant: {
            id: plant.id,
            name: plant.name,
            code: plant.code,
          },
          productionLineId: data.productionLineId,
          plannedStartDate: data.scheduledStartDate || data.plannedStartDate || new Date().toISOString(),
          plannedEndDate: data.scheduledEndDate || data.plannedEndDate || new Date().toISOString(),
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
            plannedQuantity: data.quantity || data.plannedQuantity || 0,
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

      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/56a9e1c9-01c1-40be-a4cd-798dd9e71b5f', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ location: 'useProductionOrders.ts:create', message: 'Sending API request', data: { endpoint: '/production-orders', payload: backendPayload, payloadKeys: Object.keys(backendPayload) }, timestamp: Date.now(), sessionId: 'debug-session', runId: 'run1', hypothesisId: 'C' }) }).catch(() => { })
      // #endregion

      try {
        const { data: response } = await apiClient.post('/production-orders', backendPayload)
        // Backend ResponseInterceptor wraps: { success: true, data: {...}, message: "..." }
        // Extract the actual data from the wrapped response
        const orderData = response?.data || response
        // Transform backend order to frontend format
        return transformProductionOrder(orderData)
      } catch (error: any) {
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/56a9e1c9-01c1-40be-a4cd-798dd9e71b5f', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ location: 'useProductionOrders.ts:create', message: 'API request failed', data: { errorStatus: error?.response?.status, errorMessage: error?.response?.data?.message, errorData: error?.response?.data, errorResponse: error?.response, fullError: error?.toString(), isNetworkError: !error?.response, errorCode: error?.code, errorMessage2: error?.message }, timestamp: Date.now(), sessionId: 'debug-session', runId: 'run1', hypothesisId: 'C' }) }).catch(() => { })
        // #endregion

        // Provide better error message for network errors
        if (!error?.response) {
          const networkError = new Error('Cannot connect to backend server. Please ensure the backend is running.')
            ; (networkError as any).isNetworkError = true
          throw networkError
        }

        throw error
      }
    },
    onSuccess: async (newOrder) => {
      // Optimistically update the cache if we have the new order
      if (newOrder?.id) {
        queryClient.setQueriesData({ queryKey: ['production-orders'] }, (oldData: any) => {
          if (!oldData) return oldData

          // Handle different response structures
          const dataArray = oldData?.data || []

          // Check if order already exists (avoid duplicates)
          if (Array.isArray(dataArray) && dataArray.some((o: any) => o.id === newOrder.id)) {
            return oldData
          }

          // Add new order to the beginning of the array
          return {
            ...oldData,
            data: [newOrder, ...(Array.isArray(dataArray) ? dataArray : [])],
            meta: oldData.meta ? {
              ...oldData.meta,
              total: (oldData.meta.total || 0) + 1
            } : undefined
          }
        })
      }

      // Invalidate and refetch all production order queries
      await queryClient.invalidateQueries({ queryKey: ['production-orders'] })
      // Explicitly refetch to ensure UI updates
      await queryClient.refetchQueries({ queryKey: ['production-orders'] })
    },
  })
}

// Update production order
export function useUpdateProductionOrder() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateProductionOrderDto }) => {
      if (getUseDummyData()) {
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
          orderNumber: data.orderNumber !== undefined ? String(data.orderNumber) : undefined,
          materialIssues,
        }
        const updated = updateDummyProductionOrder(id, updateData as any) // Dummy storage expects its own version of ProductionOrder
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

      // Transform frontend payload to backend payload
      const backendPayload: Record<string, any> = { ...data }

      // Map status from frontend format to backend format if present
      if (backendPayload.status) {
        backendPayload.status = mapFrontendStatusToBackend(backendPayload.status as ProductionOrderStatus)
      }

      // Ensure orderNumber is a string if it exists and is not already
      if (backendPayload.orderNumber !== undefined && typeof backendPayload.orderNumber !== 'string') {
        backendPayload.orderNumber = String(backendPayload.orderNumber);
      }

      const { data: response } = await apiClient.patch(`/production-orders/${id}`, backendPayload)
      // Backend ResponseInterceptor wraps: { success: true, data: {...}, message: "..." }
      // Extract the actual data from the wrapped response
      const orderData = response?.data || response
      // Transform backend order to frontend format
      return transformProductionOrder(orderData)
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['production-orders'] })
      await queryClient.invalidateQueries({ queryKey: ['production-orders', variables.id] })
      await queryClient.refetchQueries({ queryKey: ['production-orders'] })
    },
  })
}

// Delete production order
export function useDeleteProductionOrder() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      if (getUseDummyData()) {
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

      const { data: response } = await apiClient.delete(`/production-orders/${id}`)
      // Backend ResponseInterceptor wraps: { success: true, data: {...}, message: "..." }
      return response?.data || response
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['production-orders'] })
      await queryClient.refetchQueries({ queryKey: ['production-orders'] })
    },
  })
}

// Start production
export function useStartProduction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      if (getUseDummyData()) {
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

      const { data: response } = await apiClient.post(`/production-orders/${id}/start`)
      // Backend ResponseInterceptor wraps: { success: true, data: {...}, message: "..." }
      return response?.data || response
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
      if (getUseDummyData()) {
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

      const { data: response } = await apiClient.post(`/production-orders/${id}/complete`, { completedQuantity })
      // Backend ResponseInterceptor wraps: { success: true, data: {...}, message: "..." }
      return response?.data || response
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['production-orders', variables.id] })
      queryClient.invalidateQueries({ queryKey: ['production-orders'] })
    },
  })
}

// Cancel production
export function useCancelProduction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      if (getUseDummyData()) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const updated = updateDummyProductionOrder(id, {
          status: 'CANCELLED',
        })
        if (!updated) throw new Error('Production order not found')

        queryClient.setQueryData(['production-orders', id], updated)
        queryClient.invalidateQueries({ queryKey: ['production-orders'] })

        return updated
      }

      const { data: response } = await apiClient.post(`/production-orders/${id}/cancel`)
      // Backend ResponseInterceptor wraps: { success: true, data: {...}, message: "..." }
      return response?.data || response
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['production-orders', id] })
      queryClient.invalidateQueries({ queryKey: ['production-orders'] })
    },
  })
}

// Issue materials
export function useIssueMaterials() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, materialIssues }: { id: string; materialIssues: Array<{ materialIssueId: string; batchId?: string; quantity: number }> }) => {
      if (getUseDummyData()) {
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

      const { data: response } = await apiClient.post(`/production-orders/${id}/issue-materials`, { materialIssues })
      // Backend ResponseInterceptor wraps: { success: true, data: {...}, message: "..." }
      return response?.data || response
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
      if (getUseDummyData()) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const updated = updateDummyProductionOrder(id, {
          completedQuantity,
        })
        if (!updated) throw new Error('Production order not found')

        queryClient.setQueryData(['production-orders', id], updated)
        queryClient.invalidateQueries({ queryKey: ['production-orders'] })

        return updated
      }

      const { data: response } = await apiClient.patch(`/production-orders/${id}/progress`, { completedQuantity })
      // Backend ResponseInterceptor wraps: { success: true, data: {...}, message: "..." }
      return response?.data || response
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

