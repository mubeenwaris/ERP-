import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { toast } from 'react-hot-toast'

export type WasteType = 'PRODUCTION' | 'QUALITY_REJECT' | 'EXPIRY' | 'DAMAGE' | 'SPOILAGE' | 'OTHER'
export type SourceType = 'PRODUCTION_ORDER' | 'QUALITY_INSPECTION' | 'WAREHOUSE' | 'PLANT' | 'MANUAL'

export interface WasteRecord {
    id: string
    wasteNumber: string
    recordNumber?: string
    wasteType: WasteType
    productId: string
    productName?: string
    productCode?: string
    batchId?: string
    batchNumber?: string
    quantity: number
    cost?: number
    reason: string
    sourceType: SourceType
    sourceId?: string
    plantId?: string
    plantName?: string
    warehouseId?: string
    warehouseName?: string
    recordedById?: string
    recordedByName?: string
    createdAt: string
    updatedAt: string
}

export interface WasteFilters {
    page?: number
    limit?: number
    search?: string
    wasteType?: WasteType
    sourceType?: SourceType
    productId?: string
    plantId?: string
    warehouseId?: string
    startDate?: string
    endDate?: string
}

const getUseDummyData = () => {
    const isAuthBypass = typeof window !== 'undefined' && localStorage.getItem('authBypass') === 'true'
    return process.env.NEXT_PUBLIC_USE_DUMMY_DATA === 'true' || isAuthBypass
}

function transformWasteRecord(raw: any): WasteRecord {
    if (!raw) {
        return {
            id: '',
            wasteNumber: '',
            wasteType: 'PRODUCTION',
            productId: '',
            quantity: 0,
            reason: '',
            sourceType: 'MANUAL',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        }
    }

    return {
        id: raw.id,
        wasteNumber: raw.wasteNumber || raw.recordNumber || '',
        wasteType: raw.wasteType || raw.type || 'PRODUCTION',
        productId: raw.productId,
        productName: raw.product?.name,
        productCode: raw.product?.sku || raw.product?.code,
        batchId: raw.batchId,
        batchNumber: raw.batch?.batchNumber,
        quantity: raw.quantity || 0,
        cost: raw.cost != null ? Number(raw.cost) : undefined,
        reason: raw.reason || '',
        sourceType: raw.sourceType || 'MANUAL',
        sourceId: raw.sourceId,
        plantId: raw.plantId,
        plantName: raw.plant?.name,
        warehouseId: raw.warehouseId,
        warehouseName: raw.warehouse?.name,
        recordedById: raw.createdBy,
        recordedByName: raw.createdByUser?.name,
        createdAt: raw.createdAt || new Date().toISOString(),
        updatedAt: raw.updatedAt || new Date().toISOString(),
    }
}

const dummyWaste: WasteRecord[] = [
    {
        id: 'waste-1',
        wasteNumber: 'WST-2024-001',
        wasteType: 'PRODUCTION',
        productId: 'prod-1',
        productName: 'Steel Sheet 4x8',
        quantity: 15.5,
        reason: 'Cutting error',
        sourceType: 'PRODUCTION_ORDER',
        plantId: 'plant-1',
        plantName: 'Main Factory',
        recordedById: 'usr-1',
        recordedByName: 'Admin User',
        createdAt: '2024-01-10T10:00:00Z',
        updatedAt: '2024-01-10T10:00:00Z'
    },
    {
        id: 'waste-2',
        wasteNumber: 'WST-2024-002',
        wasteType: 'QUALITY_REJECT',
        productId: 'prod-2',
        productName: 'Aluminum Tube',
        quantity: 5,
        reason: 'Surface scratch',
        sourceType: 'QUALITY_INSPECTION',
        plantId: 'plant-1',
        plantName: 'Main Factory',
        recordedById: 'usr-2',
        recordedByName: 'Bob Quality',
        createdAt: '2024-01-11T11:00:00Z',
        updatedAt: '2024-01-11T11:00:00Z'
    },
    {
        id: 'waste-3',
        wasteNumber: 'WST-2024-003',
        wasteType: 'DAMAGE',
        productId: 'prod-3',
        productName: 'Electronic Component X',
        quantity: 2,
        reason: 'Functional failure',
        sourceType: 'WAREHOUSE',
        plantId: 'plant-2',
        plantName: 'West Annex',
        recordedById: 'usr-3',
        recordedByName: 'Charlie Control',
        createdAt: '2024-01-12T09:00:00Z',
        updatedAt: '2024-01-12T09:00:00Z'
    }
]

export function useWasteManagement(filters: WasteFilters = {}) {
    return useQuery({
        queryKey: ['waste-management', filters],
        queryFn: async () => {
            if (getUseDummyData()) {
                let filtered = [...dummyWaste]

                if (filters.wasteType) {
                    filtered = filtered.filter(w => w.wasteType === filters.wasteType)
                }

                if (filters.sourceType) {
                    filtered = filtered.filter(w => w.sourceType === filters.sourceType)
                }

                if (filters.plantId) {
                    filtered = filtered.filter(w => w.plantId === filters.plantId)
                }

                if (filters.productId) {
                    filtered = filtered.filter(w => w.productId === filters.productId)
                }

                if (filters.search) {
                    const s = filters.search.toLowerCase()
                    filtered = filtered.filter(w =>
                        w.wasteNumber.toLowerCase().includes(s) ||
                        w.productName?.toLowerCase().includes(s) ||
                        w.reason.toLowerCase().includes(s)
                    )
                }

                // Simple pagination
                const page = filters.page || 1
                const limit = filters.limit || 10
                const start = (page - 1) * limit
                const end = start + limit
                const paginated = filtered.slice(start, end)

                return {
                    data: paginated,
                    meta: {
                        total: filtered.length,
                        page,
                        limit,
                        totalPages: Math.ceil(filtered.length / limit)
                    }
                }
            }

            const response = await apiClient.get('/waste-management', { params: filters })
            const payload = response.data?.data || response.data

            if (payload && Array.isArray(payload.data)) {
                return {
                    ...payload,
                    data: payload.data.map(transformWasteRecord),
                }
            }

            if (Array.isArray(payload)) {
                return {
                    data: payload.map(transformWasteRecord),
                    meta: {
                        total: payload.length,
                        page: filters.page || 1,
                        limit: filters.limit || payload.length,
                        totalPages: 1,
                    },
                }
            }

            return payload
        }
    })
}

export function useRecordWaste() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (data: {
            productId: string
            wasteType: WasteType
            sourceType: SourceType
            quantity: number
            reason: string
            batchId?: string
            cost?: number
            sourceId?: string
            plantId?: string
            warehouseId?: string
        }) => {
            if (getUseDummyData()) {
                const newRecord: WasteRecord = {
                    ...data,
                    id: Math.random().toString(36).substr(2, 9),
                    wasteNumber: `WST-2024-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
                    recordedById: 'usr-1',
                    recordedByName: 'Admin User',
                    plantName: 'Main Factory',
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                }
                dummyWaste.unshift(newRecord)
                return newRecord
            }
            const response = await apiClient.post('/waste-management', data)
            const payload = response.data?.data || response.data
            return transformWasteRecord(payload)
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['waste-management'] })
            toast.success('Waste recorded successfully')
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || error.response?.data?.error || 'Failed to record waste'
            toast.error(errorMessage)
        }
    })
}

export function useWasteRecord(id: string) {
    return useQuery({
        queryKey: ['waste-management', id],
        queryFn: async () => {
            if (getUseDummyData()) {
                const record = dummyWaste.find(w => w.id === id)
                if (!record) throw new Error('Waste record not found')
                return record
            }
            const response = await apiClient.get(`/waste-management/${id}`)
            const payload = response.data?.data || response.data
            return transformWasteRecord(payload)
        },
        enabled: !!id
    })
}

export function useUpdateWasteRecord() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async ({ id, data }: {
            id: string, data: Partial<{
                wasteType: WasteType
                quantity: number
                cost: number
                reason: string
            }>
        }) => {
            if (getUseDummyData()) {
                const index = dummyWaste.findIndex(w => w.id === id)
                if (index !== -1) {
                    dummyWaste[index] = {
                        ...dummyWaste[index],
                        ...data,
                        updatedAt: new Date().toISOString()
                    }
                    return dummyWaste[index]
                }
                throw new Error('Waste record not found')
            }
            const response = await apiClient.patch(`/waste-management/${id}`, data)
            const payload = response.data?.data || response.data
            return transformWasteRecord(payload)
        },
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['waste-management'] })
            queryClient.invalidateQueries({ queryKey: ['waste-management', variables.id] })
            toast.success('Waste record updated successfully')
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || error.response?.data?.error || 'Failed to update waste record'
            toast.error(errorMessage)
        }
    })
}

export function useDeleteWasteRecord() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (id: string) => {
            if (getUseDummyData()) {
                const index = dummyWaste.findIndex(w => w.id === id)
                if (index !== -1) {
                    dummyWaste.splice(index, 1)
                    return { success: true }
                }
                throw new Error('Waste record not found')
            }
            const response = await apiClient.delete(`/waste-management/${id}`)
            return response.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['waste-management'] })
            toast.success('Waste record deleted successfully')
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || error.response?.data?.error || 'Failed to delete waste record'
            toast.error(errorMessage)
        }
    })
}
