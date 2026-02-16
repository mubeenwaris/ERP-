import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'

const getUseDummyData = () => {
  const isAuthBypass = typeof window !== 'undefined' && localStorage.getItem('authBypass') === 'true'
  return process.env.NEXT_PUBLIC_USE_DUMMY_DATA === 'true' || isAuthBypass
}

export type UserRole = 'ADMIN' | 'MANAGER' | 'SALES_PERSON' | 'CASHIER' | 'WAREHOUSE_STAFF' | 'ACCOUNTANT' | 'VIEWER' | 'STAFF'
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING'

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  status: UserStatus
  phone?: string
  avatar?: string
  lastLoginAt?: string
  lastActivityAt?: string
  emailVerified: boolean
  createdAt: string
  updatedAt: string
  createdBy?: string
  createdByUser?: {
    id: string
    name: string
    email: string
  }
}

export interface UserFilters {
  page?: number
  limit?: number
  role?: UserRole
  status?: UserStatus
  search?: string
}

export interface CreateUserData {
  name: string
  email: string
  password: string
  role?: UserRole
  status?: UserStatus
  phone?: string
  avatar?: string
}

export interface UpdateUserData {
  name?: string
  email?: string
  password?: string
  role?: UserRole
  status?: UserStatus
  phone?: string
  avatar?: string
}

export interface Permission {
  id: string
  name: string
  description: string | null
  module: string
  action: string
}

export interface UserPermissionsResponse {
  permissions: string[]
  rolePermissions: Permission[]
  userPermissions: Permission[]
}

// Get all users with filters
export const useUsers = (filters?: UserFilters) => {
  return useQuery<{ data: User[]; meta: any }>({
    queryKey: ['users', filters],
    queryFn: async () => {
      if (getUseDummyData()) {
        return { data: [], meta: { total: 0, page: 1, limit: 10 } }
      }
      const searchParams = new URLSearchParams()
      if (filters?.page) searchParams.set('page', String(filters.page))
      if (filters?.limit) searchParams.set('limit', String(filters.limit))
      if (filters?.role) searchParams.set('role', filters.role)
      if (filters?.status) searchParams.set('status', filters.status)
      if (filters?.search) searchParams.set('search', filters.search)

      const res = await apiClient.get(`/users?${searchParams.toString()}`)
      // Handle wrapped response structure
      const responseData = res.data?.data || res.data
      return responseData
    },
  })
}

// Get single user
export const useUser = (id: string) => {
  return useQuery<User>({
    queryKey: ['user', id],
    queryFn: async () => {
      if (getUseDummyData()) {
        return { id, name: 'Demo User', email: 'demo@example.com', role: 'ADMIN', status: 'ACTIVE' } as User
      }
      const res = await apiClient.get(`/users/${id}`)
      return res.data
    },
    enabled: !!id,
  })
}

// Get current user
export const useCurrentUser = () => {
  return useQuery<User>({
    queryKey: ['current-user'],
    queryFn: async () => {
      if (getUseDummyData()) {
        return { id: 'demo-id', name: 'Demo User', email: 'demo@example.com', role: 'ADMIN', status: 'ACTIVE' } as User
      }
      const res = await apiClient.get('/users/me')
      return res.data
    },
  })
}

// Get user permissions
export const useUserPermissions = (id: string) => {
  return useQuery<UserPermissionsResponse>({
    queryKey: ['user-permissions', id],
    queryFn: async () => {
      if (getUseDummyData()) {
        return { permissions: ['*'], rolePermissions: [], userPermissions: [] }
      }
      const res = await apiClient.get(`/users/${id}/permissions`)
      return res.data
    },
    enabled: !!id,
  })
}

// Create user
export const useCreateUser = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateUserData) => {
      const res = await apiClient.post('/users', data)
      return res.data
    },
    onSuccess: () => {
      // Invalidate all users queries (with or without filters)
      qc.invalidateQueries({ queryKey: ['users'] })
      // Also refetch to ensure fresh data
      qc.refetchQueries({ queryKey: ['users'] })
    },
  })
}

// Update user
export const useUpdateUser = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateUserData }) => {
      const res = await apiClient.put(`/users/${id}`, data)
      return res.data
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['users'] })
      qc.invalidateQueries({ queryKey: ['user', variables.id] })
    },
  })
}

// Delete user (soft delete - sets status to INACTIVE)
export const useDeleteUser = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await apiClient.delete(`/users/${id}`)
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] })
    },
  })
}

// Change user status
export const useChangeUserStatus = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: UserStatus }) => {
      const res = await apiClient.put(`/users/${id}/status`, { status })
      return res.data
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['users'] })
      qc.invalidateQueries({ queryKey: ['user', variables.id] })
    },
  })
}

// Reset user password
export const useResetUserPassword = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, newPassword }: { id: string; newPassword: string }) => {
      const res = await apiClient.put(`/users/${id}/password`, { newPassword })
      return res.data
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['user', variables.id] })
    },
  })
}

// Change user role
export const useChangeUserRole = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, role }: { id: string; role: UserRole }) => {
      const res = await apiClient.put(`/users/${id}/role`, { role })
      return res.data
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['users'] })
      qc.invalidateQueries({ queryKey: ['user', variables.id] })
    },
  })
}

// Get audit logs for a user
export const useUserAuditLogs = (userId: string, limit: number = 50) => {
  return useQuery({
    queryKey: ['user-audit-logs', userId, limit],
    queryFn: async () => {
      const res = await apiClient.get(`/audit-logs?userId=${userId}&limit=${limit}`)
      return res.data
    },
    enabled: !!userId,
  })
}

