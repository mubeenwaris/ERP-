import { useSession } from 'next-auth/react'
import { useMemo } from 'react'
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
  const { data: session, status: sessionStatus } = useSession()
  const userId = session?.user?.id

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

  const isLoading = sessionStatus === 'loading' || permissionsLoading

  /**
   * Check if user has a specific permission
   */
  const hasPermission = (permission: string): boolean => {
    if (!userId || isLoading) return false
    // Admin always has all permissions
    if (session?.user?.role === 'ADMIN') return true
    return userPermissions.includes(permission)
  }

  /**
   * Check if user has any of the specified permissions
   */
  const hasAnyPermission = (permissions: string[]): boolean => {
    if (!userId || isLoading) return false
    // Admin always has all permissions
    if (session?.user?.role === 'ADMIN') return true
    return permissions.some((permission) => userPermissions.includes(permission))
  }

  /**
   * Check if user has all of the specified permissions
   */
  const hasAllPermissions = (permissions: string[]): boolean => {
    if (!userId || isLoading) return false
    // Admin always has all permissions
    if (session?.user?.role === 'ADMIN') return true
    return permissions.every((permission) => userPermissions.includes(permission))
  }

  return {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    isLoading,
    userPermissions,
    isAdmin: session?.user?.role === 'ADMIN',
  }
}

