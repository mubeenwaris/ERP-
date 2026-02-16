import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { toast } from 'react-hot-toast'

export interface Supplier {
    id: string
    code: string
    name: string
    contactPerson: string
    email: string
    phone: string
    address: string
    balance: number
    currency: string
    status: 'ACTIVE' | 'INACTIVE' | 'BLOCKED'
    createdAt: string
}

export interface SupplierFilters {
    search?: string
    status?: string
}

const getUseDummyData = () => {
    const isAuthBypass = typeof window !== 'undefined' && localStorage.getItem('authBypass') === 'true'
    return process.env.NEXT_PUBLIC_USE_DUMMY_DATA === 'true' || isAuthBypass
}

const dummySuppliers: Supplier[] = [
    {
        id: 'sup-1',
        code: 'SPL-001',
        name: 'MetalCorp Inc.',
        contactPerson: 'John Smith',
        email: 'john@metalcorp.com',
        phone: '+1 555-0123',
        address: '123 Industrial Blvd, Steel City',
        balance: 15000.00,
        currency: 'USD',
        status: 'ACTIVE',
        createdAt: '2023-11-15T00:00:00Z'
    },
    {
        id: 'sup-2',
        code: 'SPL-002',
        name: 'ElectroParts Ltd.',
        contactPerson: 'Sarah Chen',
        email: 'sales@electroparts.com',
        phone: '+1 555-0124',
        address: '456 Tech Park, Silicon Valley',
        balance: 2450.50,
        currency: 'USD',
        status: 'ACTIVE',
        createdAt: '2023-12-01T00:00:00Z'
    },
    {
        id: 'sup-3',
        code: 'SPL-003',
        name: 'Polymer Solutions',
        contactPerson: 'Mike Ross',
        email: 'mross@polysol.com',
        phone: '+1 555-0125',
        address: '789 Chem Drive, Labtown',
        balance: -500.00,
        currency: 'USD',
        status: 'INACTIVE',
        createdAt: '2024-01-05T00:00:00Z'
    },
]

export function useSuppliers(filters: SupplierFilters = {}) {
    return useQuery({
        queryKey: ['suppliers', filters],
        queryFn: async () => {
            if (getUseDummyData()) {
                let filtered = [...dummySuppliers]
                if (filters.search) {
                    const s = filters.search.toLowerCase()
                    filtered = filtered.filter(sup =>
                        sup.name.toLowerCase().includes(s) ||
                        sup.code.toLowerCase().includes(s) ||
                        sup.email.toLowerCase().includes(s)
                    )
                }
                if (filters.status && filters.status !== 'all') {
                    filtered = filtered.filter(sup => sup.status === filters.status)
                }
                return filtered
            }
            const { data: response } = await apiClient.get('/suppliers', { params: filters })
            // Backend ResponseInterceptor wraps: { success: true, data: { data: [...], meta: {...} }, message: "..." }
            // Extract the actual data from the wrapped response
            const responseData = response?.data || response
            return responseData
        }
    })
}

export function useSupplier(id: string) {
    return useQuery({
        queryKey: ['suppliers', id],
        queryFn: async () => {
            if (getUseDummyData()) {
                const supplier = dummySuppliers.find(s => s.id === id)
                if (!supplier) throw new Error('Supplier not found')
                return supplier
            }
            const { data } = await apiClient.get(`/suppliers/${id}`)
            return data
        },
        enabled: !!id
    })
}

export function useCreateSupplier() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (data: Omit<Supplier, 'id' | 'createdAt' | 'updatedAt'>) => {
            if (getUseDummyData()) {
                const newSupplier = {
                    ...data,
                    id: `sup-${Date.now()}`,
                    createdAt: new Date().toISOString()
                }
                dummySuppliers.unshift(newSupplier as Supplier)
                return newSupplier
            }
            const { data: response } = await apiClient.post('/suppliers', data)
            // Extract data from wrapped response: { success: true, data: {...}, message: "..." }
            return response?.data || response
        },
        onSuccess: async (newSupplier) => {
            // Optimistically update all supplier queries with the new supplier
            queryClient.setQueriesData({ queryKey: ['suppliers'] }, (oldData: any) => {
                if (!oldData) return oldData
                
                // Handle different response structures
                const dataArray = Array.isArray(oldData) 
                    ? oldData 
                    : (oldData?.data || [])
                
                // Check if supplier already exists (avoid duplicates)
                if (dataArray.some((s: any) => s.id === newSupplier?.id)) {
                    return oldData
                }
                
                // Add new supplier to the beginning of the array
                if (Array.isArray(oldData)) {
                    return [newSupplier, ...oldData]
                } else if (oldData?.data) {
                    return {
                        ...oldData,
                        data: [newSupplier, ...dataArray],
                        meta: oldData.meta ? {
                            ...oldData.meta,
                            total: (oldData.meta.total || 0) + 1
                        } : undefined
                    }
                }
                return oldData
            })
            
            // Invalidate and refetch all supplier queries
            await queryClient.invalidateQueries({ queryKey: ['suppliers'] })
            // Explicitly refetch to ensure UI updates
            await queryClient.refetchQueries({ queryKey: ['suppliers'] })
            toast.success('Supplier added successfully')
        }
    })
}

export function useUpdateSupplier() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async ({ id, data }: { id: string; data: Partial<Omit<Supplier, 'id' | 'createdAt' | 'updatedAt'>> }) => {
            if (getUseDummyData()) {
                const index = dummySuppliers.findIndex(s => s.id === id)
                if (index === -1) throw new Error('Supplier not found')
                dummySuppliers[index] = { ...dummySuppliers[index], ...data } as Supplier
                return dummySuppliers[index]
            }
            const { data: response } = await apiClient.patch(`/suppliers/${id}`, data)
            return response
        },
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['suppliers'] })
            queryClient.invalidateQueries({ queryKey: ['suppliers', variables.id] })
            toast.success('Supplier updated successfully')
        }
    })
}

export function useDeleteSupplier() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (id: string) => {
            if (getUseDummyData()) return true
            await apiClient.delete(`/suppliers/${id}`)
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['suppliers'] })
            toast.success('Supplier deleted successfully')
        }
    })
}
