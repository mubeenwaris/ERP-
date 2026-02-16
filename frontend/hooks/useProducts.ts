import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { toast } from 'react-hot-toast'
import { Product, ProductsResponse, PaginatedResponse } from '@/types/common'

export type { Product, ProductsResponse }

const getUseDummyData = () => {
    const isAuthBypass = typeof window !== 'undefined' && localStorage.getItem('authBypass') === 'true'
    return process.env.NEXT_PUBLIC_USE_DUMMY_DATA === 'true' || isAuthBypass
}

export interface ProductFilters {
    search?: string
    category?: string
    status?: string // 'active' | 'inactive' | 'all'
    isActive?: boolean
    page?: number
    limit?: number
}

const dummyProducts: Product[] = [
    {
        id: 'prod-1',
        code: 'P001',
        name: 'Steel Sheet 2mm',
        categoryId: 'cat-1',
        categoryName: 'Raw Materials',
        uom: 'uom-1',
        uomId: 'uom-1',
        uomName: 'Sheet',
        cost: 45.00,
        price: 60.00,
        isActive: true,
        createdAt: '2023-01-15T00:00:00Z'
    },
    {
        id: 'prod-2',
        code: 'P002',
        name: 'Copper Wire 5mm',
        categoryId: 'cat-1',
        categoryName: 'Raw Materials',
        uom: 'uom-2',
        uomId: 'uom-2',
        uomName: 'Meter',
        cost: 12.50,
        price: 18.00,
        isActive: true,
        createdAt: '2023-02-10T00:00:00Z'
    },
    {
        id: 'prod-3',
        code: 'P003',
        name: 'Obsolete Part',
        categoryId: 'cat-2',
        categoryName: 'Spare Parts',
        uom: 'uom-3',
        uomId: 'uom-3',
        uomName: 'Piece',
        cost: 5.00,
        price: 8.00,
        isActive: false,
        createdAt: '2023-03-20T00:00:00Z'
    }
]

export function useProducts(filters: ProductFilters = {}) {
    return useQuery({
        queryKey: ['products', filters],
        queryFn: async () => {
            if (getUseDummyData()) {
                let filtered = [...dummyProducts]

                if (filters.search) {
                    const s = filters.search.toLowerCase()
                    filtered = filtered.filter(p =>
                        p.name.toLowerCase().includes(s) ||
                        (p.code && p.code.toLowerCase().includes(s))
                    )
                }

                if (filters.category && filters.category !== 'all') {
                    filtered = filtered.filter(p => p.categoryId === filters.category)
                }

                if (filters.isActive !== undefined) {
                    filtered = filtered.filter(p => p.isActive === filters.isActive)
                }

                if (filters.status) {
                    if (filters.status === 'active') filtered = filtered.filter(p => p.isActive)
                    if (filters.status === 'inactive') filtered = filtered.filter(p => !p.isActive)
                }

                return filtered as ProductsResponse
            }

            // Backend query - map frontend filters to backend format
            const params: Record<string, string | number | boolean> = {}
            // Ensure page and limit are numbers and within valid range
            if (filters.page) {
                const pageNum = Number(filters.page)
                if (pageNum >= 1) params.page = pageNum
            }
            if (filters.limit) {
                const limitNum = Number(filters.limit)
                // Backend max limit is 100, enforce it
                if (limitNum >= 1 && limitNum <= 100) {
                    params.limit = limitNum
                } else if (limitNum > 100) {
                    params.limit = 100 // Cap at 100
                } else {
                    params.limit = 10 // Default minimum
                }
            }
            // Only include search if it's not empty
            if (filters.search && filters.search.trim() !== '') params.search = filters.search.trim()
            if (filters.category && filters.category !== 'all') params.category = filters.category
            // Map isActive to status: 'active' | 'inactive' | 'all'
            if (filters.status) {
                params.status = filters.status
            } else if (filters.isActive !== undefined) {
                params.status = filters.isActive ? 'active' : 'inactive'
            } else {
                params.status = 'all'
            }
            const { data: response } = await apiClient.get('/products', { params })
            // Backend ResponseInterceptor wraps: { success: true, data: { data: [...], meta: {...} }, message: "..." }
            // Extract the actual data from the wrapped response
            const responseData = response?.data || response
            // Backend returns paginated: { data: [...], meta: {...} }
            // Return in consistent format: { data: [...], meta: {...} }
            const productsArray = Array.isArray(responseData)
                ? responseData
                : (responseData?.data || [])
            return { data: productsArray, meta: responseData?.meta } as ProductsResponse
        },
        retry: false
    })
}

export function useProduct(id: string) {
    return useQuery({
        queryKey: ['products', id],
        queryFn: async () => {
            if (getUseDummyData()) {
                const p = dummyProducts.find(x => x.id === id)
                if (!p) throw new Error('Product not found')
                return p
            }
            const { data } = await apiClient.get(`/products/${id}`)
            return data
        },
        enabled: !!id
    })
}

export function useCreateProduct() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (data: any) => {
            if (getUseDummyData()) {
                const newProd = {
                    ...data,
                    id: `prod-${Date.now()}`,
                    createdAt: new Date().toISOString(),
                    isActive: true
                }
                dummyProducts.push(newProd)
                return newProd
            }
            const { data: response } = await apiClient.post('/products', data)
            // Extract data from wrapped response: { success: true, data: {...}, message: "..." }
            return response?.data || response
        },
        onSuccess: async (newProduct) => {
            // Optimistically update all product queries with the new product
            queryClient.setQueriesData({ queryKey: ['products'] }, (oldData: any) => {
                if (!oldData) return oldData

                // Handle different response structures
                const dataArray = Array.isArray(oldData)
                    ? oldData
                    : (oldData?.data || [])

                // Check if product already exists (avoid duplicates)
                if (dataArray.some((p: any) => p.id === newProduct?.id)) {
                    return oldData
                }

                // Add new product to the beginning of the array
                if (Array.isArray(oldData)) {
                    return [newProduct, ...oldData]
                } else if (oldData?.data) {
                    return {
                        ...oldData,
                        data: [newProduct, ...dataArray],
                        meta: oldData.meta ? {
                            ...oldData.meta,
                            total: (oldData.meta.total || 0) + 1
                        } : undefined
                    }
                }
                return oldData
            })

            // Invalidate and refetch all product queries
            await queryClient.invalidateQueries({ queryKey: ['products'] })
            // Explicitly refetch to ensure UI updates
            await queryClient.refetchQueries({ queryKey: ['products'] })
            toast.success('Product created successfully')
        }
    })
}

export function useUpdateProduct() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async ({ id, data }: { id: string, data: any }) => {
            if (getUseDummyData()) {
                // In a real app we'd update the dummy array, but for now just mock success
                return { id, ...data }
            }
            const { data: response } = await apiClient.patch(`/products/${id}`, data)
            return response
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['products'] })
            toast.success('Product updated successfully')
        }
    })
}

export function useDeleteProduct() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (id: string) => {
            if (getUseDummyData()) return true
            await apiClient.delete(`/products/${id}`)
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['products'] })
            queryClient.invalidateQueries({ queryKey: ['deleted-products'] })
            toast.success('Product deleted')
        }
    })
}

export function useDeletedProducts() {
    return useQuery({
        queryKey: ['deleted-products'],
        queryFn: async () => {
            if (getUseDummyData()) {
                return dummyProducts.filter(p => !p.isActive)
            }
            const { data } = await apiClient.get('/products/deleted')
            return data
        },
        retry: false
    })
}

export function useRestoreProduct() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (id: string) => {
            if (getUseDummyData()) {
                const product = dummyProducts.find(p => p.id === id)
                if (product) product.isActive = true
                return { id }
            }
            const { data: response } = await apiClient.patch(`/products/${id}/restore`)
            return response
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['products'] })
            queryClient.invalidateQueries({ queryKey: ['deleted-products'] })
            toast.success('Product restored successfully')
        }
    })
}

export function useBulkImport() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (file: File) => {
            const formData = new FormData()
            formData.append('file', file)

            const { data: response } = await apiClient.post('/products/bulk-import', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            })
            return response
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['products'] })
            queryClient.invalidateQueries({ queryKey: ['bulk-import-history'] })
            toast.success('File uploaded successfully. Processing started.')
        },
        onError: (error: any) => {
            const message = error?.response?.data?.message || error?.message || 'Failed to upload file'
            toast.error(Array.isArray(message) ? message[0] : message)
        }
    })
}

export function useBulkImportHistory() {
    return useQuery({
        queryKey: ['bulk-import-history'],
        queryFn: async () => {
            // Use CSV endpoint - it's simpler and doesn't require special permissions
            const { data: response } = await apiClient.get('/csv/bulk-import-history')

            // Standard API responses are wrapped: { success: true, data: [...], message: "..." }
            // Extract the actual records array
            const records = response?.data || response

            if (records && Array.isArray(records)) {
                return records
            }
            return []
        },
        retry: false
    })
}
