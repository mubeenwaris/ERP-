'use client'

import { useState, useEffect, useMemo } from 'react'
import { toast } from 'react-hot-toast'
import { Loader2, Save, Eye, CheckSquare, Square, Minus } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { usePermissions, useRolePermissions, useUpdateRolePermissions, useCustomRolePermissions, useUpdateCustomRole, type Permission } from '@/hooks/usePermissions'
import { UserRole } from '@/hooks/useUsers'

interface PermissionAssignmentProps {
  role?: UserRole
  customRoleId?: string
  customRoleName?: string
  onSave?: () => void
}

export function PermissionAssignment({ role, customRoleId, customRoleName, onSave }: PermissionAssignmentProps) {
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<Set<string>>(new Set())
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)

  const { data: permissionsByModule, isLoading: permissionsLoading } = usePermissions()
  const { data: rolePermissions, isLoading: rolePermissionsLoading } = useRolePermissions(role || null)
  const { data: customRolePermissions, isLoading: customRolePermissionsLoading } = useCustomRolePermissions(customRoleId || null)
  const updateMutation = useUpdateRolePermissions()
  const updateCustomRoleMutation = useUpdateCustomRole()

  const isCustomRole = !!customRoleId
  const displayName = customRoleName || role || 'Role'

  // Initialize selected permissions from role permissions or custom role permissions
  useEffect(() => {
    if (isCustomRole && customRolePermissions) {
      const ids = new Set(customRolePermissions.map((rp) => rp.id))
      setSelectedPermissionIds(ids)
    } else if (!isCustomRole && rolePermissions) {
      const ids = new Set(rolePermissions.map((rp) => rp.id))
      setSelectedPermissionIds(ids)
    }
  }, [rolePermissions, customRolePermissions, isCustomRole])

  // Group permissions by module for display
  const groupedPermissions = useMemo(() => {
    if (!permissionsByModule) return {}
    return permissionsByModule
  }, [permissionsByModule])

  const handlePermissionToggle = (permissionId: string) => {
    setSelectedPermissionIds((prev) => {
      const next = new Set(prev)
      if (next.has(permissionId)) {
        next.delete(permissionId)
      } else {
        next.add(permissionId)
      }
      return next
    })
  }

  const handleModuleToggle = (module: string, permissions: Permission[]) => {
    const modulePermissionIds = permissions.map((p) => p.id)
    const allSelected = modulePermissionIds.every((id) => selectedPermissionIds.has(id))

    setSelectedPermissionIds((prev) => {
      const next = new Set(prev)
      if (allSelected) {
        // Deselect all in module
        modulePermissionIds.forEach((id) => next.delete(id))
      } else {
        // Select all in module
        modulePermissionIds.forEach((id) => next.add(id))
      }
      return next
    })
  }

  const handleSave = async () => {
    try {
      if (isCustomRole && customRoleId) {
        await updateCustomRoleMutation.mutateAsync({
          id: customRoleId,
          data: {
            permissionIds: Array.from(selectedPermissionIds),
          },
        })
        toast.success(`Permissions updated for ${customRoleName} role`)
      } else if (role) {
        await updateMutation.mutateAsync({
          role,
          permissionIds: Array.from(selectedPermissionIds),
        })
        toast.success(`Permissions updated for ${role} role`)
      }
      onSave?.()
    } catch (error: any) {
      toast.error(error.response?.data?.message || error.message || 'Failed to update permissions')
    }
  }

  const selectedPermissions = useMemo(() => {
    if (!permissionsByModule) return []
    const allPermissions: Permission[] = []
    Object.values(permissionsByModule).forEach((perms) => {
      allPermissions.push(...perms)
    })
    return allPermissions.filter((p) => selectedPermissionIds.has(p.id))
  }, [permissionsByModule, selectedPermissionIds])

  const isLoading = permissionsLoading || 
    (isCustomRole ? customRolePermissionsLoading : rolePermissionsLoading)
  const isSaving = isCustomRole ? updateCustomRoleMutation.isPending : updateMutation.isPending

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header Actions */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-white">Permission Assignment</h3>
          <p className="text-sm text-gray-400">
            Select permissions for the <span className="font-medium">{displayName}</span> role
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setIsPreviewOpen(true)}
            className="bg-gray-900/50 border-gray-700 text-white"
          >
            <Eye className="mr-2 h-4 w-4" />
            Preview ({selectedPermissionIds.size})
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSaving}
            className="bg-green-600 hover:bg-green-700"
          >
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save Permissions
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Permissions Grid */}
      <ScrollArea className="h-[600px] rounded-lg border border-gray-700">
        <div className="p-4 space-y-6">
          {Object.entries(groupedPermissions).map(([module, permissions]) => {
            const modulePermissionIds = permissions.map((p) => p.id)
            const allSelected = modulePermissionIds.every((id) => selectedPermissionIds.has(id))
            const someSelected = modulePermissionIds.some((id) => selectedPermissionIds.has(id))

            return (
              <Card key={module} className="bg-gray-800/50 border-gray-700">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <Checkbox
                          checked={allSelected}
                          onCheckedChange={() => handleModuleToggle(module, permissions)}
                          className="border-gray-600"
                        />
                        {someSelected && !allSelected && (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <Minus className="h-3 w-3 text-white" />
                          </div>
                        )}
                      </div>
                      <CardTitle className="text-white capitalize">
                        {module.replace('_', ' ')}
                      </CardTitle>
                      <Badge variant="outline" className="bg-gray-900/50 border-gray-700 text-gray-300">
                        {permissions.length} permission{permissions.length !== 1 ? 's' : ''}
                      </Badge>
                    </div>
                    <Badge
                      variant="outline"
                      className={`${
                        allSelected
                          ? 'bg-green-500/20 text-green-300 border-green-500/50'
                          : someSelected
                          ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/50'
                          : 'bg-gray-900/50 border-gray-700 text-gray-300'
                      }`}
                    >
                      {modulePermissionIds.filter((id) => selectedPermissionIds.has(id)).length} /{' '}
                      {permissions.length}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {permissions.map((permission) => (
                      <div
                        key={permission.id}
                        className="flex items-start gap-2 p-2 rounded-lg hover:bg-gray-900/30 transition-colors cursor-pointer"
                        onClick={() => handlePermissionToggle(permission.id)}
                      >
                        <Checkbox
                          checked={selectedPermissionIds.has(permission.id)}
                          onCheckedChange={() => handlePermissionToggle(permission.id)}
                          className="mt-1 border-gray-600"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-white">
                            {permission.action.replace('_', ' ')}
                          </div>
                          {permission.description && (
                            <p className="text-xs text-gray-400 mt-1">{permission.description}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </ScrollArea>

      {/* Preview Dialog */}
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="bg-gray-800 border-gray-700 max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-white">Selected Permissions Preview</DialogTitle>
            <DialogDescription className="text-gray-400">
              {selectedPermissions.length} permission{selectedPermissions.length !== 1 ? 's' : ''}{' '}
              selected for {displayName} role
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="flex-1 pr-4">
            <div className="space-y-4">
              {Object.entries(groupedPermissions).map(([module, permissions]) => {
                const moduleSelected = permissions.filter((p) => selectedPermissionIds.has(p.id))
                if (moduleSelected.length === 0) return null

                return (
                  <div key={module} className="space-y-2">
                    <h4 className="text-sm font-semibold text-white capitalize">
                      {module.replace('_', ' ')}
                    </h4>
                    <div className="space-y-1">
                      {moduleSelected.map((permission) => (
                        <div
                          key={permission.id}
                          className="flex items-center gap-2 p-2 rounded bg-gray-900/50"
                        >
                          <CheckSquare className="h-4 w-4 text-green-400" />
                          <div>
                            <p className="text-sm text-white">{permission.name}</p>
                            {permission.description && (
                              <p className="text-xs text-gray-400">{permission.description}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </ScrollArea>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsPreviewOpen(false)}
              className="bg-gray-900/50 border-gray-700 text-white"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

