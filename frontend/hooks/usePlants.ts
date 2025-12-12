import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import {
  getDummyPlants,
  getDummyPlantById,
  getDummyProductionLines,
  getDummyProductionLineById,
  getDummyMachines,
  getDummyMachineById,
  updateDummyPlant,
  createDummyPlant,
  deleteDummyPlant,
  createDummyProductionLine,
  updateDummyProductionLine,
  deleteDummyProductionLine,
  createDummyMachine,
  updateDummyMachine,
  deleteDummyMachine,
  getDummyPlantsStore,
  getDummyProductionLinesStore,
  getDummyMachinesStore,
  type Plant,
  type ProductionLine,
  type Machine,
  type PlantStatus,
  type ProductionLineStatus,
  type MachineStatus,
} from '@/data/dummy/factory/plants'

// Set to true to use dummy data (frontend-only mode)
// Set to false when backend is ready
const USE_DUMMY_DATA = true

export type { Plant, ProductionLine, Machine, PlantStatus, ProductionLineStatus, MachineStatus }

export interface PlantFilters {
  page?: number
  limit?: number
  search?: string
  locationId?: string
  managerId?: string
  status?: PlantStatus
}

export interface CreatePlantDto {
  name: string
  code: string
  locationId: string
  managerId?: string
  status?: PlantStatus
  description?: string
}

export interface UpdatePlantDto extends Partial<CreatePlantDto> {}

export interface ProductionLineFilters {
  page?: number
  limit?: number
  search?: string
  plantId?: string
  status?: ProductionLineStatus
}

export interface MachineFilters {
  page?: number
  limit?: number
  search?: string
  plantId?: string
  productionLineId?: string
  status?: MachineStatus
  type?: string
}

export interface CreateProductionLineDto {
  plantId: string
  name: string
  code: string
  status?: ProductionLineStatus
  capacity?: number
  currentUtilization?: number
  description?: string
}

export interface UpdateProductionLineDto extends Partial<CreateProductionLineDto> {}

export interface CreateMachineDto {
  plantId: string
  productionLineId?: string
  name: string
  code: string
  type: string
  manufacturer?: string
  model?: string
  serialNumber?: string
  status?: MachineStatus
  lastMaintenanceDate?: string
  nextMaintenanceDate?: string
  maintenanceInterval?: number
  description?: string
}

export interface UpdateMachineDto extends Partial<CreateMachineDto> {}

// Get all plants
export function usePlants(filters?: PlantFilters) {
  return useQuery({
    queryKey: ['plants', filters],
    queryFn: async () => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 300))
        return getDummyPlants(filters)
      }
      
      const params = new URLSearchParams()
      if (filters?.locationId) params.append('locationId', filters.locationId)
      if (filters?.managerId) params.append('managerId', filters.managerId)
      if (filters?.status) params.append('status', filters.status)
      if (filters?.search) params.append('search', filters.search)
      if (filters?.page) params.append('page', String(filters.page))
      if (filters?.limit) params.append('limit', String(filters.limit))
      
      const response = await apiClient.get(`/plants?${params.toString()}`)
      return response.data
    },
  })
}

// Get plant by ID
export function usePlant(id: string) {
  return useQuery({
    queryKey: ['plants', id],
    queryFn: async () => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 200))
        const plant = getDummyPlantById(id)
        if (!plant) throw new Error('Plant not found')
        return plant
      }
      
      const response = await apiClient.get(`/plants/${id}`)
      return response.data
    },
    enabled: !!id,
  })
}

// Get production lines
export function useProductionLines(filters?: ProductionLineFilters) {
  return useQuery({
    queryKey: ['production-lines', filters],
    queryFn: async () => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 300))
        return getDummyProductionLines(filters)
      }
      
      const params = new URLSearchParams()
      if (filters?.plantId) params.append('plantId', filters.plantId)
      if (filters?.status) params.append('status', filters.status)
      if (filters?.search) params.append('search', filters.search)
      if (filters?.page) params.append('page', String(filters.page))
      if (filters?.limit) params.append('limit', String(filters.limit))
      
      const response = await apiClient.get(`/production-lines?${params.toString()}`)
      return response.data
    },
  })
}

// Get production line by ID
export function useProductionLine(id: string) {
  return useQuery({
    queryKey: ['production-lines', id],
    queryFn: async () => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 200))
        const line = getDummyProductionLineById(id)
        if (!line) throw new Error('Production line not found')
        return line
      }
      
      const response = await apiClient.get(`/production-lines/${id}`)
      return response.data
    },
    enabled: !!id,
  })
}

// Get machines
export function useMachines(filters?: MachineFilters) {
  return useQuery({
    queryKey: ['machines', filters],
    queryFn: async () => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 300))
        return getDummyMachines(filters)
      }
      
      const params = new URLSearchParams()
      if (filters?.plantId) params.append('plantId', filters.plantId)
      if (filters?.productionLineId) params.append('productionLineId', filters.productionLineId)
      if (filters?.status) params.append('status', filters.status)
      if (filters?.type) params.append('type', filters.type)
      if (filters?.search) params.append('search', filters.search)
      if (filters?.page) params.append('page', String(filters.page))
      if (filters?.limit) params.append('limit', String(filters.limit))
      
      const response = await apiClient.get(`/machines?${params.toString()}`)
      return response.data
    },
  })
}

// Get machine by ID
export function useMachine(id: string) {
  return useQuery({
    queryKey: ['machines', id],
    queryFn: async () => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 200))
        const machine = getDummyMachineById(id)
        if (!machine) throw new Error('Machine not found')
        return machine
      }
      
      const response = await apiClient.get(`/machines/${id}`)
      return response.data
    },
    enabled: !!id,
  })
}

// Create plant
export function useCreatePlant() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async (data: CreatePlantDto) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const newPlant = createDummyPlant({
          ...data,
          status: data.status || 'ACTIVE',
          productionLinesCount: 0,
          machinesCount: 0,
          activeWorkOrdersCount: 0,
        })
        
        // Update store reference
        queryClient.setQueryData(['plants'], (old: any) => {
          if (!old) return { data: [newPlant], meta: { total: 1, page: 1, limit: 20, totalPages: 1 } }
          return {
            ...old,
            data: [...old.data, newPlant],
            meta: { ...old.meta, total: old.meta.total + 1 },
          }
        })
        
        return newPlant
      }
      
      const response = await apiClient.post('/plants', data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['plants'] })
    },
  })
}

// Update plant
export function useUpdatePlant() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdatePlantDto }) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const updated = updateDummyPlant(id, data)
        if (!updated) throw new Error('Plant not found')
        
        // Update store reference
        queryClient.setQueryData(['plants'], (old: any) => {
          if (!old) return old
          return {
            ...old,
            data: old.data.map((p: Plant) => p.id === id ? updated : p),
          }
        })
        queryClient.setQueryData(['plants', id], updated)
        
        return updated
      }
      
      const response = await apiClient.patch(`/plants/${id}`, data)
      return response.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['plants'] })
      queryClient.invalidateQueries({ queryKey: ['plants', variables.id] })
    },
  })
}

// Delete plant
export function useDeletePlant() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async (id: string) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const deleted = deleteDummyPlant(id)
        if (!deleted) throw new Error('Plant not found')
        
        // Update store reference
        queryClient.setQueryData(['plants'], (old: any) => {
          if (!old) return old
          return {
            ...old,
            data: old.data.filter((p: Plant) => p.id !== id),
            meta: { ...old.meta, total: old.meta.total - 1 },
          }
        })
        
        return { success: true }
      }
      
      const response = await apiClient.delete(`/plants/${id}`)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['plants'] })
    },
  })
}

// Assign plant manager
export function useAssignPlantManager() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async ({ plantId, managerId }: { plantId: string; managerId: string | null }) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const updated = updateDummyPlant(plantId, { managerId: managerId || undefined })
        if (!updated) throw new Error('Plant not found')
        
        queryClient.setQueryData(['plants', plantId], updated)
        queryClient.invalidateQueries({ queryKey: ['plants'] })
        
        return updated
      }
      
      const response = await apiClient.patch(`/plants/${plantId}/manager`, { managerId })
      return response.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['plants', variables.plantId] })
      queryClient.invalidateQueries({ queryKey: ['plants'] })
    },
  })
}

// Create production line
export function useCreateProductionLine() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async (data: CreateProductionLineDto) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const newLine = createDummyProductionLine({
          ...data,
          status: data.status || 'ACTIVE',
          capacity: data.capacity || 100,
          currentUtilization: data.currentUtilization || 0,
          activeWorkOrdersCount: 0,
        })
        
        // Update store reference
        queryClient.setQueryData(['production-lines'], (old: any) => {
          if (!old) return { data: [newLine], meta: { total: 1, page: 1, limit: 20, totalPages: 1 } }
          return {
            ...old,
            data: [...old.data, newLine],
            meta: { ...old.meta, total: old.meta.total + 1 },
          }
        })
        
        return newLine
      }
      
      const response = await apiClient.post('/production-lines', data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production-lines'] })
      queryClient.invalidateQueries({ queryKey: ['plants'] })
    },
  })
}

// Update production line
export function useUpdateProductionLine() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateProductionLineDto }) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const updated = updateDummyProductionLine(id, data)
        if (!updated) throw new Error('Production line not found')
        
        // Update store reference
        queryClient.setQueryData(['production-lines'], (old: any) => {
          if (!old) return old
          return {
            ...old,
            data: old.data.map((l: ProductionLine) => l.id === id ? updated : l),
          }
        })
        queryClient.setQueryData(['production-lines', id], updated)
        
        return updated
      }
      
      const response = await apiClient.patch(`/production-lines/${id}`, data)
      return response.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['production-lines'] })
      queryClient.invalidateQueries({ queryKey: ['production-lines', variables.id] })
      queryClient.invalidateQueries({ queryKey: ['plants'] })
    },
  })
}

// Delete production line
export function useDeleteProductionLine() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async (id: string) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const deleted = deleteDummyProductionLine(id)
        if (!deleted) throw new Error('Production line not found')
        
        // Update store reference
        queryClient.setQueryData(['production-lines'], (old: any) => {
          if (!old) return old
          return {
            ...old,
            data: old.data.filter((l: ProductionLine) => l.id !== id),
            meta: { ...old.meta, total: old.meta.total - 1 },
          }
        })
        
        return { success: true }
      }
      
      const response = await apiClient.delete(`/production-lines/${id}`)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production-lines'] })
      queryClient.invalidateQueries({ queryKey: ['machines'] })
      queryClient.invalidateQueries({ queryKey: ['plants'] })
    },
  })
}

// Create machine
export function useCreateMachine() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async (data: CreateMachineDto) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const newMachine = createDummyMachine({
          ...data,
          status: data.status || 'OPERATIONAL',
        })
        
        // Update store reference
        queryClient.setQueryData(['machines'], (old: any) => {
          if (!old) return { data: [newMachine], meta: { total: 1, page: 1, limit: 20, totalPages: 1 } }
          return {
            ...old,
            data: [...old.data, newMachine],
            meta: { ...old.meta, total: old.meta.total + 1 },
          }
        })
        
        return newMachine
      }
      
      const response = await apiClient.post('/machines', data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['machines'] })
      queryClient.invalidateQueries({ queryKey: ['plants'] })
    },
  })
}

// Update machine
export function useUpdateMachine() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateMachineDto }) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const updated = updateDummyMachine(id, data)
        if (!updated) throw new Error('Machine not found')
        
        // Update store reference
        queryClient.setQueryData(['machines'], (old: any) => {
          if (!old) return old
          return {
            ...old,
            data: old.data.map((m: Machine) => m.id === id ? updated : m),
          }
        })
        queryClient.setQueryData(['machines', id], updated)
        
        return updated
      }
      
      const response = await apiClient.patch(`/machines/${id}`, data)
      return response.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['machines'] })
      queryClient.invalidateQueries({ queryKey: ['machines', variables.id] })
      queryClient.invalidateQueries({ queryKey: ['plants'] })
    },
  })
}

// Delete machine
export function useDeleteMachine() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async (id: string) => {
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500))
        const deleted = deleteDummyMachine(id)
        if (!deleted) throw new Error('Machine not found')
        
        // Update store reference
        queryClient.setQueryData(['machines'], (old: any) => {
          if (!old) return old
          return {
            ...old,
            data: old.data.filter((m: Machine) => m.id !== id),
            meta: { ...old.meta, total: old.meta.total - 1 },
          }
        })
        
        return { success: true }
      }
      
      const response = await apiClient.delete(`/machines/${id}`)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['machines'] })
      queryClient.invalidateQueries({ queryKey: ['plants'] })
    },
  })
}

// Export store for mutations
export function getDummyDataStore() {
  return {
    plants: getDummyPlantsStore(),
    productionLines: getDummyProductionLinesStore(),
    machines: getDummyMachinesStore(),
  }
}

