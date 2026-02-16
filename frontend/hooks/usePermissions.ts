import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { UserRole } from './useUsers'

export interface Permission {
  id: string
  name: string
  description: string | null
  module: string
  action: string
}

export interface PermissionsByModule {
  [module: string]: Permission[]
}

export interface RolePermission {
  id: string
  name: string
  description: string | null
}

// Get all permissions grouped by module
export const usePermissions = () => {
  return useQuery<PermissionsByModule>({
    queryKey: ['permissions'],
    queryFn: async () => {
      const res = await apiClient.get('/permissions')
      return res.data
    },
  })
}

// Get all modules
export const usePermissionModules = () => {
  return useQuery<string[]>({
    queryKey: ['permission-modules'],
    queryFn: async () => {
      const res = await apiClient.get('/permissions/modules')
      return res.data
    },
  })
}

// Get all available standard roles
export interface AvailableRole {
  value: UserRole
  label: string
  description: string
}

export const useAvailableRoles = () => {
  return useQuery<AvailableRole[]>({
    queryKey: ['available-roles'],
    queryFn: async () => {
      const res = await apiClient.get('/permissions/roles')
      // Handle different response structures
      const data = res.data?.data || res.data
      // Ensure we return an array
      if (Array.isArray(data)) {
        return data
      }
      // If it's an object, try to find an array property
      if (data && typeof data === 'object') {
        const arrayValue = Object.values(data).find(val => Array.isArray(val))
        if (Array.isArray(arrayValue)) {
          return arrayValue
        }
      }
      // Fallback to empty array
      return []
    },
  })
}

// Get permissions for a specific role
export const useRolePermissions = (role: UserRole | null) => {
  return useQuery<RolePermission[]>({
    queryKey: ['role-permissions', role],
    queryFn: async () => {
      if (!role) throw new Error('Role is required')
      const res = await apiClient.get(`/permissions/roles/${role}`)
      return res.data
    },
    enabled: !!role,
  })
}

// Update role permissions
export const useUpdateRolePermissions = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ role, permissionIds }: { role: UserRole; permissionIds: string[] }) => {
      const res = await apiClient.put(`/permissions/roles/${role}`, { permissionIds })
      return res.data
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['role-permissions', variables.role] })
      qc.invalidateQueries({ queryKey: ['permissions'] })
    },
  })
}

// Custom Roles
export interface CustomRole {
  id: string
  name: string
  description: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
  createdBy: string | null
  createdByUser?: {
    id: string
    name: string
    email: string
  } | null
  rolePermissions: Array<{
    id: string
    permission: Permission
  }>
}

export interface CreateCustomRoleData {
  name: string
  description?: string
  permissionIds: string[]
}

export interface UpdateCustomRoleData {
  name?: string
  description?: string
  permissionIds?: string[]
  isActive?: boolean
}

// Get all custom roles
export const useCustomRoles = () => {
  return useQuery<CustomRole[]>({
    queryKey: ['custom-roles'],
    queryFn: async () => {
      const res = await apiClient.get('/permissions/custom-roles')
      return res.data
    },
  })
}

// Get a custom role by ID
export const useCustomRole = (id: string | null) => {
  return useQuery<CustomRole>({
    queryKey: ['custom-role', id],
    queryFn: async () => {
      const res = await apiClient.get(`/permissions/custom-roles/${id}`)
      return res.data
    },
    enabled: !!id,
  })
}

// Get permissions for a custom role
export const useCustomRolePermissions = (customRoleId: string | null) => {
  return useQuery<RolePermission[]>({
    queryKey: ['custom-role-permissions', customRoleId],
    queryFn: async () => {
      const res = await apiClient.get(`/permissions/custom-roles/${customRoleId}/permissions`)
      return res.data
    },
    enabled: !!customRoleId,
  })
}

// Create custom role
export const useCreateCustomRole = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateCustomRoleData) => {
      const res = await apiClient.post('/permissions/custom-roles', data)
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['custom-roles'] })
    },
  })
}

// Update custom role
export const useUpdateCustomRole = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateCustomRoleData }) => {
      const res = await apiClient.put(`/permissions/custom-roles/${id}`, data)
      return res.data
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['custom-roles'] })
      qc.invalidateQueries({ queryKey: ['custom-role', variables.id] })
      qc.invalidateQueries({ queryKey: ['custom-role-permissions', variables.id] })
    },
  })
}

// Delete custom role
export const useDeleteCustomRole = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await apiClient.delete(`/permissions/custom-roles/${id}`)
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['custom-roles'] })
    },
  })
}

