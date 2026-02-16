import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'

// Use dummy data until backend is fully verified for this module
const getUseDummyData = () => {
    const isAuthBypass = typeof window !== 'undefined' && localStorage.getItem('authBypass') === 'true'
    return process.env.NEXT_PUBLIC_USE_DUMMY_DATA === 'true' || isAuthBypass
}

export type BomStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED'

export interface BomComponent {
    id: string
    bomId: string
    productId: string
    productName?: string
    productCode?: string
    quantity: number
    unit: string
    notes?: string
    createdAt: string
    updatedAt: string
}

export interface Bom {
    id: string
    code: string
    name: string
    description?: string
    productId: string
    productName?: string
    productCode?: string
    version: string
    status: BomStatus
    components: BomComponent[]
    totalComponents?: number
    createdAt: string
    updatedAt: string
}

export interface BomFilters {
    page?: number
    limit?: number
    search?: string
    status?: BomStatus
    productId?: string
}

// Dummy Data
const dummyBoms: Bom[] = [
    {
        id: 'bom-1',
        code: 'BOM-001',
        name: 'Standard Widget Assembly',
        description: 'Complete assembly for standard widget production',
        productId: 'prod-1',
        productName: 'Standard Widget',
        productCode: 'WDG-STD-001',
        version: '1.0',
        status: 'ACTIVE',
        totalComponents: 5,
        components: [
            {
                id: 'comp-1',
                bomId: 'bom-1',
                productId: 'prod-2',
                productName: 'Steel Frame',
                productCode: 'FRM-STL-001',
                quantity: 1,
                unit: 'pcs',
                createdAt: '2024-01-01T10:00:00Z',
                updatedAt: '2024-01-01T10:00:00Z'
            },
            {
                id: 'comp-2',
                bomId: 'bom-1',
                productId: 'prod-3',
                productName: 'Bolt M8',
                productCode: 'BLT-M8-001',
                quantity: 4,
                unit: 'pcs',
                createdAt: '2024-01-01T10:00:00Z',
                updatedAt: '2024-01-01T10:00:00Z'
            },
            {
                id: 'comp-3',
                bomId: 'bom-1',
                productId: 'prod-4',
                productName: 'Plastic Cover',
                productCode: 'CVR-PLS-001',
                quantity: 1,
                unit: 'pcs',
                createdAt: '2024-01-01T10:00:00Z',
                updatedAt: '2024-01-01T10:00:00Z'
            }
        ],
        createdAt: '2024-01-01T10:00:00Z',
        updatedAt: '2024-01-01T10:00:00Z'
    },
    {
        id: 'bom-2',
        code: 'BOM-002',
        name: 'Premium Widget Assembly',
        description: 'Enhanced assembly for premium widget line',
        productId: 'prod-5',
        productName: 'Premium Widget',
        productCode: 'WDG-PRM-001',
        version: '2.1',
        status: 'ACTIVE',
        totalComponents: 8,
        components: [],
        createdAt: '2024-01-05T10:00:00Z',
        updatedAt: '2024-01-15T10:00:00Z'
    },
    {
        id: 'bom-3',
        code: 'BOM-003',
        name: 'Legacy Widget Assembly',
        description: 'Old assembly design - deprecated',
        productId: 'prod-6',
        productName: 'Legacy Widget',
        productCode: 'WDG-LEG-001',
        version: '1.0',
        status: 'ARCHIVED',
        totalComponents: 3,
        components: [],
        createdAt: '2023-06-01T10:00:00Z',
        updatedAt: '2023-12-01T10:00:00Z'
    },
    {
        id: 'bom-4',
        code: 'BOM-004',
        name: 'Compact Widget Assembly',
        description: 'Space-saving design for compact widgets',
        productId: 'prod-7',
        productName: 'Compact Widget',
        productCode: 'WDG-CMP-001',
        version: '1.0',
        status: 'DRAFT',
        totalComponents: 4,
        components: [],
        createdAt: '2024-01-20T10:00:00Z',
        updatedAt: '2024-01-20T10:00:00Z'
    }
]

function transformBom(raw: any): Bom {
    if (!raw) {
        const now = new Date().toISOString()
        return {
            id: '',
            code: '',
            name: '',
            description: '',
            productId: '',
            productName: '',
            productCode: '',
            version: '',
            status: 'DRAFT',
            components: [],
            totalComponents: 0,
            createdAt: now,
            updatedAt: now,
        }
    }

    const product = raw.product || {}
    const items = raw.items || []

    // Derive high-level status from isActive + deletedAt flags
    let status: BomStatus = 'DRAFT'
    if (raw.deletedAt) {
        status = 'ARCHIVED'
    } else if (raw.isActive) {
        status = 'ACTIVE'
    } else {
        status = 'DRAFT'
    }

    return {
        id: raw.id,
        code: raw.bomNumber || raw.code || '',
        name: raw.name,
        description: raw.description ?? undefined,
        productId: raw.productId,
        productName: product.name ?? undefined,
        productCode: product.sku ?? product.code ?? undefined,
        version: raw.version,
        status,
        components: items.map((item: any) => ({
            id: item.id,
            bomId: raw.id,
            productId: item.materialId,
            productName: item.material?.name,
            productCode: item.material?.sku ?? item.material?.code,
            quantity: item.quantity,
            unit: item.unit || 'pcs',
            notes: item.notes ?? undefined,
            createdAt: item.createdAt ?? new Date().toISOString(),
            updatedAt: item.updatedAt ?? new Date().toISOString(),
        })),
        totalComponents: items.length,
        createdAt: raw.createdAt ?? new Date().toISOString(),
        updatedAt: raw.updatedAt ?? new Date().toISOString(),
    }
}

export function useBoms(filters?: BomFilters) {
    return useQuery({
        queryKey: ['boms', filters],
        queryFn: async () => {
            if (getUseDummyData()) {
                // Simulate API delay
                await new Promise(resolve => setTimeout(resolve, 600))

                let filtered = [...dummyBoms]

                if (filters?.search) {
                    const searchLower = filters.search.toLowerCase()
                    filtered = filtered.filter(bom =>
                        bom.code.toLowerCase().includes(searchLower) ||
                        bom.name.toLowerCase().includes(searchLower) ||
                        bom.productName?.toLowerCase().includes(searchLower)
                    )
                }

                if (filters?.status) {
                    filtered = filtered.filter(bom => bom.status === filters.status)
                }

                if (filters?.productId) {
                    filtered = filtered.filter(bom => bom.productId === filters.productId)
                }

                return {
                    data: filtered,
                    meta: {
                        total: filtered.length,
                        page: filters?.page || 1,
                        limit: filters?.limit || 20,
                        totalPages: 1
                    }
                }
            }

            // Map high-level status filter to backend query params
            const backendFilters: any = { ...(filters || {}) }

            // Remove status field and map to backend-specific filters
            if (backendFilters.status) {
                if (backendFilters.status === 'ARCHIVED') {
                    // Keep status for ARCHIVED (backend handles deletedAt)
                    // No change needed
                } else if (backendFilters.status === 'ACTIVE') {
                    // Map ACTIVE to isActive boolean
                    backendFilters.isActive = true
                    delete backendFilters.status // Remove status, use isActive instead
                } else if (backendFilters.status === 'DRAFT') {
                    // Map DRAFT to isActive false
                    backendFilters.isActive = false
                    delete backendFilters.status // Remove status, use isActive instead
                }
            }

            const response = await apiClient.get('/bom', { params: backendFilters })
            const payload = response.data

            if (payload && Array.isArray(payload.data)) {
                return {
                    ...payload,
                    data: payload.data.map(transformBom),
                }
            }

            if (Array.isArray(payload)) {
                return {
                    data: payload.map(transformBom),
                    meta: {
                        total: payload.length,
                        page: backendFilters.page || 1,
                        limit: backendFilters.limit || payload.length,
                        totalPages: 1,
                    },
                }
            }

            return payload
        }
    })
}

export function useBom(id: string) {
    return useQuery({
        queryKey: ['boms', id],
        queryFn: async () => {
            if (getUseDummyData()) {
                await new Promise(resolve => setTimeout(resolve, 500))
                return dummyBoms.find(b => b.id === id) || null
            }
            const response = await apiClient.get(`/bom/${id}`)
            const payload = response.data?.data || response.data
            return transformBom(payload)
        },
        enabled: !!id
    })
}

export function useCreateBom() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (data: Partial<Bom>) => {
            if (getUseDummyData()) {
                await new Promise(resolve => setTimeout(resolve, 1000))
                const newBom: Bom = {
                    ...data,
                    id: `bom-${Date.now()}`,
                    code: `BOM-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
                    status: data.status as BomStatus || 'DRAFT',
                    version: data.version || '1.0',
                    productId: data.productId || `prod-${Date.now()}`,
                    components: [],
                    totalComponents: 0,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                } as Bom
                dummyBoms.push(newBom)
                return newBom
            }
            const response = await apiClient.post('/bom', data)
            return response.data?.data || response.data
        },
        onSuccess: (newBom) => {
            // Immediately set the new BOM in the cache so the detail page can find it
            queryClient.setQueryData(['boms', newBom.id], newBom)
            queryClient.invalidateQueries({ queryKey: ['boms'] })
        }
    })
}

export function useUpdateBom() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async ({ id, data }: { id: string; data: Partial<Bom> }) => {
            if (getUseDummyData()) {
                await new Promise(resolve => setTimeout(resolve, 1000))
                const index = dummyBoms.findIndex(b => b.id === id)
                if (index !== -1) {
                    dummyBoms[index] = { ...dummyBoms[index], ...data, updatedAt: new Date().toISOString() }
                    return dummyBoms[index]
                }
                throw new Error('BOM not found')
            }
            const response = await apiClient.patch(`/bom/${id}`, data)
            return response.data?.data || response.data
        },
        onSuccess: (data, variables) => {
            queryClient.invalidateQueries({ queryKey: ['boms'] })
            queryClient.invalidateQueries({ queryKey: ['boms', variables.id] })
        }
    })
}

export function useDeleteBom() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (id: string) => {
            if (getUseDummyData()) {
                await new Promise(resolve => setTimeout(resolve, 800))
                const index = dummyBoms.findIndex(b => b.id === id)
                if (index !== -1) {
                    dummyBoms.splice(index, 1)
                    return { success: true }
                }
                throw new Error('BOM not found')
            }
            const response = await apiClient.delete(`/bom/${id}`)
            return response.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['boms'] })
        }
    })
}

export function useValidateBOM(productId: string) {
    return useQuery({
        queryKey: ['boms', 'validate', productId],
        queryFn: async () => {
            if (getUseDummyData()) {
                await new Promise(resolve => setTimeout(resolve, 500))
                return { valid: true, bom: dummyBoms[0] }
            }
            const response = await apiClient.get(`/bom/validate/${productId}`)
            return response.data
        },
        enabled: !!productId
    })
}
