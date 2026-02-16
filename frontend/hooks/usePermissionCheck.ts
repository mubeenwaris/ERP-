import { useMemo } from 'react'
import { useAuth } from '@/contexts/auth-context'
import { useUserPermissions } from './useUsers'

/**
 * Hook to check user permissions
 * 
 * Usage:
 * const { hasPermission, hasAnyPermission, hasAllPermissions, isLoading } = usePermissionCheck()
 * 
 * if (hasPermission('products.create')) {
 *   // Show create button
 * }
 */
export function usePermissionCheck() {
  const { user, isLoading: authLoading } = useAuth()
  const userId = user?.id

  // Fetch user permissions
  const { data: permissionsData, isLoading: permissionsLoading } = useUserPermissions(
    userId || '',
  )

  // Extract permission names from the response
  // Response structure: { userId: string, role: UserRole, permissions: string[] }
  const userPermissions = useMemo(() => {
    if (!permissionsData?.permissions) return []
    return Array.isArray(permissionsData.permissions) ? permissionsData.permissions : []
  }, [permissionsData])

  const isLoading = authLoading || permissionsLoading

  /**
   * Check if user has a specific permission
   */
  const hasPermission = (permission: string): boolean => {
    if (!userId || isLoading) return false
    // Admin always has all permissions
    if (user?.role === 'ADMIN') return true
    return userPermissions.includes(permission)
  }

  /**
   * Check if user has any of the specified permissions
   */
  const hasAnyPermission = (permissions: string[]): boolean => {
    if (!userId || isLoading) return false
    // Admin always has all permissions
    if (user?.role === 'ADMIN') return true
    return permissions.some((permission) => userPermissions.includes(permission))
  }

  /**
   * Check if user has all of the specified permissions
   */
  const hasAllPermissions = (permissions: string[]): boolean => {
    if (!userId || isLoading) return false
    // Admin always has all permissions
    if (user?.role === 'ADMIN') return true
    return permissions.every((permission) => userPermissions.includes(permission))
  }

  return {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    isLoading,
    userPermissions,
    isAdmin: user?.role === 'ADMIN',
  }
}

