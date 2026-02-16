import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'

const getUseDummyData = () => {
  const isAuthBypass = typeof window !== 'undefined' && localStorage.getItem('authBypass') === 'true'
  return process.env.NEXT_PUBLIC_USE_DUMMY_DATA === 'true' || isAuthBypass
}

export interface PurchaseOrder {
  id: string
  orderNumber: string
  supplier: {
    id: string
    name: string
    contactPerson?: string
    email?: string
    phone?: string
  }
  orderDate: string
  expectedDate?: string
  status: 'PENDING' | 'RECEIVED' | 'PARTIAL' | 'CANCELLED'
  paymentStatus: 'PENDING' | 'PARTIAL' | 'PAID'
  totalAmount: number
  amountPaid: number
  remarks?: string
  items: Array<{
    id: string
    product: {
      id: string
      name: string
      sku: string
      uom: {
        symbol: string
      }
    }
    quantity: number
    costPrice: number
    retailPrice: number
    totalPrice: number
  }>
  creator: {
    id: string
    name: string
    email: string
  }
  createdAt: string
  updatedAt: string
}

export interface CreatePurchaseOrderDto {
  supplierId: string
  referenceNo?: string
  orderDate: string
  expectedDate?: string
  remarks?: string
  items: Array<{
    productId: string
    quantity: number
    costPrice: number
    retailPrice: number
    expiryDate?: string
    totalPrice: number
  }>
}

export interface UpdatePurchaseOrderDto {
  referenceNo?: string
  expectedDate?: string
  remarks?: string
  status?: 'PENDING' | 'RECEIVED' | 'PARTIAL' | 'CANCELLED'
  amountPaid?: number
  paymentStatus?: 'PENDING' | 'PARTIAL' | 'PAID'
}

export interface CreatePurchaseReturnDto {
  purchaseOrderId: string
  supplierId: string
  reason: string
  remarks?: string
  items: Array<{
    productId: string
    quantity: number
    costPrice: number
    totalPrice: number
    reason?: string
  }>
}

export interface PurchaseQueryParams {
  search?: string
  supplierId?: string
  status?: 'PENDING' | 'RECEIVED' | 'PARTIAL' | 'CANCELLED'
  paymentStatus?: 'PENDING' | 'PARTIAL' | 'PAID'
  startDate?: string
  endDate?: string
  page?: number
  limit?: number
}

// Get all purchase orders
export const usePurchases = (params: PurchaseQueryParams = {}) => {
  return useQuery({
    queryKey: ['purchases', params],
    queryFn: async () => {
      if (getUseDummyData()) {
        const { getDummyPurchases } = await import('@/data/dummy/dashboard')
        const purchases = getDummyPurchases()
        return { data: purchases, meta: { total: purchases.length } }
      }
      const searchParams = new URLSearchParams()
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          searchParams.append(key, value.toString())
        }
      })

      const { data: response } = await apiClient.get(`/purchases?${searchParams.toString()}`)
      // Backend ResponseInterceptor wraps: { success: true, data: { data: [...], meta: {...} }, message: "..." }
      // Extract the actual data from the wrapped response
      const responseData = response?.data || response
      return responseData
    },
    retry: 1,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

// Get single purchase order
export const usePurchase = (id: string) => {
  return useQuery({
    queryKey: ['purchase', id],
    queryFn: async () => {
      if (getUseDummyData()) {
        const { getDummyPurchases } = await import('@/data/dummy/dashboard')
        const purchases = getDummyPurchases()
        const purchase = purchases.find((p: any) => p.id === id)
        return (purchase || purchases[0]) as unknown as PurchaseOrder
      }
      const { data: response } = await apiClient.get(`/purchases/${id}`)
      // Extract data from wrapped response: { success: true, data: {...}, message: "..." }
      return response?.data || response
    },
    enabled: !!id,
    retry: 1,
    staleTime: 5 * 60 * 1000,
  })
}

// Create purchase order
export const useCreatePurchase = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: CreatePurchaseOrderDto) => {
      const { data: response } = await apiClient.post('/purchases', data)
      // Extract data from wrapped response: { success: true, data: {...}, message: "..." }
      return response?.data || response
    },
    onSuccess: async (newPurchase) => {
      // Optimistically update all purchase queries with the new purchase
      queryClient.setQueriesData({ queryKey: ['purchases'] }, (oldData: any) => {
        if (!oldData) return oldData
        
        // Handle different response structures
        const dataArray = Array.isArray(oldData) 
          ? oldData 
          : (oldData?.data || [])
        
        // Check if purchase already exists (avoid duplicates)
        if (dataArray.some((p: any) => p.id === newPurchase?.id)) {
          return oldData
        }
        
        // Add new purchase to the beginning of the array
        if (Array.isArray(oldData)) {
          return [newPurchase, ...oldData]
        } else if (oldData?.data) {
          return {
            ...oldData,
            data: [newPurchase, ...dataArray],
            meta: oldData.meta ? {
              ...oldData.meta,
              total: (oldData.meta.total || 0) + 1
            } : undefined
          }
        }
        return oldData
      })
      
      // Invalidate and refetch all purchase queries
      await queryClient.invalidateQueries({ queryKey: ['purchases'] })
      // Explicitly refetch to ensure UI updates
      await queryClient.refetchQueries({ queryKey: ['purchases'] })
    },
  })
}

// Update purchase order
export const useUpdatePurchase = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdatePurchaseOrderDto }) => {
      const { data: response } = await apiClient.patch(`/purchases/${id}`, data)
      // Extract data from wrapped response: { success: true, data: {...}, message: "..." }
      return response?.data || response
    },
    onSuccess: async (_, { id }) => {
      await queryClient.invalidateQueries({ queryKey: ['purchases'] })
      await queryClient.invalidateQueries({ queryKey: ['purchase', id] })
      await queryClient.refetchQueries({ queryKey: ['purchases'] })
    },
  })
}

// Mark purchase as received
export const useMarkPurchaseReceived = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data?: any }) => {
      const { data: response } = await apiClient.post(`/purchases/${id}/receive`, data || {})
      // Extract data from wrapped response: { success: true, data: {...}, message: "..." }
      return response?.data || response
    },
    onSuccess: async (_, { id }) => {
      await queryClient.invalidateQueries({ queryKey: ['purchases'] })
      await queryClient.invalidateQueries({ queryKey: ['purchase', id] })
      await queryClient.refetchQueries({ queryKey: ['purchases'] })
    },
  })
}

// Delete purchase order
export const useDeletePurchase = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/purchases/${id}`)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['purchases'] })
      await queryClient.refetchQueries({ queryKey: ['purchases'] })
    },
  })
}

// Create purchase return
export const useCreatePurchaseReturn = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: CreatePurchaseReturnDto) => {
      const { data: response } = await apiClient.post('/purchases/returns', data)
      // Extract data from wrapped response: { success: true, data: {...}, message: "..." }
      return response?.data || response
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['purchases'] })
      await queryClient.refetchQueries({ queryKey: ['purchases'] })
    },
  })
}

// Get purchase returns
export const usePurchaseReturns = (params: PurchaseQueryParams = {}) => {
  return useQuery({
    queryKey: ['purchase-returns', params],
    queryFn: async () => {
      if (getUseDummyData()) {
        return { data: [], meta: { total: 0 } }
      }
      const searchParams = new URLSearchParams()
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          searchParams.append(key, value.toString())
        }
      })

      const { data: response } = await apiClient.get(`/purchases/returns?${searchParams.toString()}`)
      // Extract data from wrapped response: { success: true, data: { data: [...], meta: {...} }, message: "..." }
      const responseData = response?.data || response
      return responseData
    },
    retry: 1,
    staleTime: 5 * 60 * 1000,
  })
}
