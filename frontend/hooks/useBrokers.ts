import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'

export function useBrokers(filters?: any) {
    return useQuery({
        queryKey: ['brokers', filters],
        queryFn: async () => {
            const params = new URLSearchParams()
            if (filters?.search) params.append('search', filters.search)
            if (filters?.status) params.append('status', filters.status)
            if (filters?.zoneId) params.append('zoneId', filters.zoneId)

            const response = await apiClient.get(`/brokers?${params.toString()}`)
            return response.data.data
        },
    })
}

export function useBroker(id: string) {
    return useQuery({
        queryKey: ['broker', id],
        queryFn: async () => {
            const response = await apiClient.get(`/brokers/${id}`)
            return response.data.data
        },
        enabled: !!id,
    })
}

export function useCreateBroker() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (data: any) => {
            const response = await apiClient.post('/brokers', data)
            return response.data.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['brokers'] })
        },
    })
}

export function useUpdateBroker() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async ({ id, data }: { id: string; data: any }) => {
            const response = await apiClient.patch(`/brokers/${id}`, data)
            return response.data.data
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['brokers'] })
            queryClient.invalidateQueries({ queryKey: ['broker', data.id] })
        },
    })
}

export function useDeleteBroker() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (id: string) => {
            const response = await apiClient.delete(`/brokers/${id}`)
            return response.data.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['brokers'] })
        },
    })
}

export function useAssignProducts() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async ({ id, data }: { id: string; data: any }) => {
            const response = await apiClient.post(`/brokers/${id}/products`, data)
            return response.data.data
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['broker', data.id] })
        },
    })
}

export function useAssignTerritories() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async ({ id, data }: { id: string; data: any }) => {
            const response = await apiClient.post(`/brokers/${id}/territories`, data)
            return response.data.data
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['broker', data.id] })
        },
    })
}

export function useBrokerCommissions(filters?: any) {
    return useQuery({
        queryKey: ['broker-commissions', filters],
        queryFn: async () => {
            const params = new URLSearchParams()
            if (filters?.brokerId) params.append('brokerId', filters.brokerId)
            if (filters?.status) params.append('status', filters.status)
            if (filters?.startDate) params.append('startDate', filters.startDate)
            if (filters?.endDate) params.append('endDate', filters.endDate)

            const response = await apiClient.get(`/brokers/commissions?${params.toString()}`)
            return response.data.data
        },
    })
}

export function useApproveCommission() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (id: string) => {
            const response = await apiClient.post(`/brokers/commissions/${id}/approve`)
            return response.data.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['broker-commissions'] })
        },
    })
}

export function usePayCommission() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async ({ id, data }: { id: string; data: any }) => {
            const response = await apiClient.post(`/brokers/commissions/${id}/pay`, data)
            return response.data.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['broker-commissions'] })
        },
    })
}

export function useBrokerPerformance(brokerId: string, startDate?: string, endDate?: string) {
    return useQuery({
        queryKey: ['broker-performance', brokerId, startDate, endDate],
        queryFn: async () => {
            const params = new URLSearchParams()
            if (startDate) params.append('startDate', startDate)
            if (endDate) params.append('endDate', endDate)

            const response = await apiClient.get(`/brokers/${brokerId}/performance?${params.toString()}`)
            return response.data.data
        },
        enabled: !!brokerId,
    })
}

export function useSuggestedBrokers(productId?: string, customerArea?: string) {
    return useQuery({
        queryKey: ['suggested-brokers', productId, customerArea],
        queryFn: async () => {
            const params = new URLSearchParams()
            if (productId) params.append('productId', productId)
            if (customerArea) params.append('customerArea', customerArea)

            const response = await apiClient.get(`/brokers/suggest?${params.toString()}`)
            return response.data.data
        },
        enabled: !!productId,
    })
}
