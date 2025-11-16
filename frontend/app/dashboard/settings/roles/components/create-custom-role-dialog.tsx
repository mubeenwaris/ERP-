'use client'

import { useState, useEffect } from 'react'
import { toast } from 'react-hot-toast'
import { Plus, Loader2, X } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { usePermissions, useCreateCustomRole, Permission } from '@/hooks/usePermissions'

interface CreateCustomRoleDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export function CreateCustomRoleDialog({
  open,
  onOpenChange,
  onSuccess,
}: CreateCustomRoleDialogProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<Set<string>>(new Set())
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set())

  const { data: permissionsByModule, isLoading: permissionsLoading } = usePermissions()
  const createMutation = useCreateCustomRole()

  // Expand all modules by default
  useEffect(() => {
    if (permissionsByModule) {
      setExpandedModules(new Set(Object.keys(permissionsByModule)))
    }
  }, [permissionsByModule])

  const handleModuleToggle = (module: string) => {
    const newExpanded = new Set(expandedModules)
    if (newExpanded.has(module)) {
      newExpanded.delete(module)
    } else {
      newExpanded.add(module)
    }
    setExpandedModules(newExpanded)
  }

  const handlePermissionToggle = (permissionId: string) => {
    const newSelected = new Set(selectedPermissionIds)
    if (newSelected.has(permissionId)) {
      newSelected.delete(permissionId)
    } else {
      newSelected.add(permissionId)
    }
    setSelectedPermissionIds(newSelected)
  }

  const handleModuleSelectAll = (module: string, permissions: Permission[]) => {
    const modulePermissionIds = permissions.map((p) => p.id)
    const allSelected = modulePermissionIds.every((id) => selectedPermissionIds.has(id))

    const newSelected = new Set(selectedPermissionIds)
    if (allSelected) {
      // Deselect all
      modulePermissionIds.forEach((id) => newSelected.delete(id))
    } else {
      // Select all
      modulePermissionIds.forEach((id) => newSelected.add(id))
    }
    setSelectedPermissionIds(newSelected)
  }

  const handleSelectAll = () => {
    if (!permissionsByModule) return

    const allPermissionIds = Object.values(permissionsByModule)
      .flat()
      .map((p) => p.id)
    const allSelected = allPermissionIds.every((id) => selectedPermissionIds.has(id))

    if (allSelected) {
      setSelectedPermissionIds(new Set())
    } else {
      setSelectedPermissionIds(new Set(allPermissionIds))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!name.trim()) {
      toast.error('Role name is required')
      return
    }

    if (selectedPermissionIds.size === 0) {
      toast.error('Please select at least one permission')
      return
    }

    try {
      await createMutation.mutateAsync({
        name: name.trim(),
        description: description.trim() || undefined,
        permissionIds: Array.from(selectedPermissionIds),
      })

      toast.success('Custom role created successfully')
      onSuccess?.()
      handleReset()
      onOpenChange(false)
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create custom role')
    }
  }

  const handleReset = () => {
    setName('')
    setDescription('')
    setSelectedPermissionIds(new Set())
  }

  const getModuleIndeterminate = (module: string, permissions: Permission[]) => {
    const modulePermissionIds = permissions.map((p) => p.id)
    const selectedCount = modulePermissionIds.filter((id) => selectedPermissionIds.has(id)).length
    return selectedCount > 0 && selectedCount < modulePermissionIds.length
  }

  const allPermissionIds = permissionsByModule
    ? Object.values(permissionsByModule).flat().map((p) => p.id)
    : []
  const allSelected = allPermissionIds.length > 0 && allPermissionIds.every((id) => selectedPermissionIds.has(id))
  const someSelected = allPermissionIds.some((id) => selectedPermissionIds.has(id))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-4xl max-h-[95vh] sm:max-h-[90vh] overflow-hidden flex flex-col bg-gray-900 border-gray-700 p-0">
        <DialogHeader className="px-6 pt-6 pb-4 flex-shrink-0">
          <DialogTitle className="text-white text-xl sm:text-2xl">Create Custom Role</DialogTitle>
          <DialogDescription className="text-gray-400 text-sm">
            Create a new custom role with specific permissions. This role can be assigned to users.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex-1 overflow-hidden flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto px-6">
            <div className="space-y-6 pr-4 pb-4">
              {/* Basic Information */}
              <div className="space-y-4 pb-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-white text-sm sm:text-base">
                    Role Name <span className="text-red-400">*</span>
                  </Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Sales Manager, Warehouse Supervisor"
                    className="bg-gray-800 border-gray-700 text-white text-sm sm:text-base"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description" className="text-white text-sm sm:text-base">
                    Description
                  </Label>
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the purpose and responsibilities of this role..."
                    className="bg-gray-800 border-gray-700 text-white min-h-[80px] sm:min-h-[100px] text-sm sm:text-base"
                    rows={3}
                  />
                </div>
              </div>

              {/* Permissions Selection */}
              <div className="space-y-4 pb-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                  <Label className="text-white text-base sm:text-lg font-semibold">Permissions</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleSelectAll}
                    className="bg-gray-800 border-gray-700 text-white hover:bg-gray-700 w-full sm:w-auto"
                  >
                    {allSelected ? 'Deselect All' : someSelected ? 'Select All' : 'Select All'}
                  </Button>
                </div>

                {permissionsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                  </div>
                ) : permissionsByModule ? (
                  <div className="space-y-3">
                    {Object.entries(permissionsByModule).map(([module, permissions]) => {
                      const modulePermissionIds = permissions.map((p) => p.id)
                      const selectedCount = modulePermissionIds.filter((id) =>
                        selectedPermissionIds.has(id),
                      ).length
                      const allModuleSelected = selectedCount === modulePermissionIds.length
                      const indeterminate = getModuleIndeterminate(module, permissions)

                      return (
                        <Card key={module} className="bg-gray-800/50 border-gray-700">
                          <CardHeader className="pb-2 sm:pb-3 p-3 sm:p-4">
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-0">
                              <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0 w-full sm:w-auto">
                                <Checkbox
                                  checked={allModuleSelected}
                                  ref={(el) => {
                                    if (el) {
                                      // Access the underlying input element for indeterminate state
                                      const input = el.querySelector('input') as HTMLInputElement | null
                                      if (input) {
                                        input.indeterminate = indeterminate
                                      }
                                    }
                                  }}
                                  onCheckedChange={() => handleModuleSelectAll(module, permissions)}
                                  className="border-gray-600 data-[state=checked]:bg-blue-600 flex-shrink-0"
                                />
                                <CardTitle className="text-white capitalize text-sm sm:text-base truncate flex-1 min-w-0">
                                  {module.replace('_', ' ')}
                                </CardTitle>
                                <Badge
                                  variant="outline"
                                  className="bg-gray-700/50 border-gray-600 text-gray-300 text-xs flex-shrink-0"
                                >
                                  {selectedCount} / {permissions.length}
                                </Badge>
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleModuleToggle(module)}
                                className="text-gray-400 hover:text-white text-xs sm:text-sm w-full sm:w-auto"
                              >
                                {expandedModules.has(module) ? 'Hide' : 'Show'}
                              </Button>
                            </div>
                          </CardHeader>
                          {expandedModules.has(module) && (
                            <CardContent className="p-3 sm:p-4">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {permissions.map((permission) => (
                                  <div
                                    key={permission.id}
                                    className="flex items-center gap-2 p-2 rounded bg-gray-900/50 hover:bg-gray-900 transition-colors"
                                  >
                                    <Checkbox
                                      checked={selectedPermissionIds.has(permission.id)}
                                      onCheckedChange={() => handlePermissionToggle(permission.id)}
                                      className="border-gray-600 data-[state=checked]:bg-blue-600 flex-shrink-0"
                                    />
                                    <div className="flex-1 min-w-0">
                                      <div className="text-xs sm:text-sm text-white font-medium truncate">
                                        {permission.name}
                                      </div>
                                      {permission.description && (
                                        <div className="text-xs text-gray-400 line-clamp-1">
                                          {permission.description}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </CardContent>
                          )}
                        </Card>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-gray-400 text-center py-8">No permissions available</p>
                )}
              </div>

              {/* Summary */}
              {selectedPermissionIds.size > 0 && (
                <div className="p-3 sm:p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg mb-4">
                  <p className="text-blue-300 text-xs sm:text-sm">
                    <strong>{selectedPermissionIds.size}</strong> permission
                    {selectedPermissionIds.size !== 1 ? 's' : ''} selected
                  </p>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="px-6 py-4 border-t border-gray-700 flex-shrink-0 flex-col sm:flex-row gap-2 sm:gap-0">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                handleReset()
                onOpenChange(false)
              }}
              className="text-gray-400 hover:text-white w-full sm:w-auto order-2 sm:order-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending || !name.trim() || selectedPermissionIds.size === 0}
              className="bg-blue-600 hover:bg-blue-700 text-white w-full sm:w-auto order-1 sm:order-2"
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Role
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

