'use client'

import { useState } from 'react'
import { toast } from 'react-hot-toast'
import { Shield, Users, CheckCircle2, Loader2, Eye, Settings, Plus, Edit, Trash2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { usePermissions, useRolePermissions, useCustomRoles, useDeleteCustomRole, CustomRole } from '@/hooks/usePermissions'
import { UserRole } from '@/hooks/useUsers'
import { PermissionAssignment } from './components/permission-assignment'
import { CreateCustomRoleDialog } from './components/create-custom-role-dialog'

const roleDescriptions: Record<UserRole, string> = {
  ADMIN: 'Full system access with all permissions',
  MANAGER: 'Management access with most permissions except user management',
  SALES_PERSON: 'Sales and POS operations with customer management',
  CASHIER: 'Basic POS operations and payment processing',
  WAREHOUSE_STAFF: 'Stock management and warehouse operations',
  ACCOUNTANT: 'Financial reporting and audit access',
  VIEWER: 'Read-only access to most modules',
  STAFF: 'Basic read access to products and stock',
}

const roleColors: Record<UserRole, string> = {
  ADMIN: 'bg-purple-500/20 text-purple-300 border-purple-500/50',
  MANAGER: 'bg-blue-500/20 text-blue-300 border-blue-500/50',
  SALES_PERSON: 'bg-green-500/20 text-green-300 border-green-500/50',
  CASHIER: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/50',
  WAREHOUSE_STAFF: 'bg-orange-500/20 text-orange-300 border-orange-500/50',
  ACCOUNTANT: 'bg-pink-500/20 text-pink-300 border-pink-500/50',
  VIEWER: 'bg-gray-500/20 text-gray-300 border-gray-500/50',
  STAFF: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50',
}

const allRoles: UserRole[] = [
  'ADMIN',
  'MANAGER',
  'SALES_PERSON',
  'CASHIER',
  'WAREHOUSE_STAFF',
  'ACCOUNTANT',
  'VIEWER',
  'STAFF',
]

export default function RolesManagementPage() {
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null)
  const [selectedCustomRole, setSelectedCustomRole] = useState<CustomRole | null>(null)
  const [viewMode, setViewMode] = useState<'list' | 'assign' | 'assign-custom'>('list')
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [roleToDelete, setRoleToDelete] = useState<CustomRole | null>(null)

  const { data: permissionsByModule, isLoading: permissionsLoading } = usePermissions()
  const { data: customRoles, isLoading: customRolesLoading } = useCustomRoles()
  const deleteCustomRoleMutation = useDeleteCustomRole()

  const handleRoleSelect = (role: UserRole) => {
    setSelectedRole(role)
    setSelectedCustomRole(null)
    setViewMode('assign')
  }

  const handleCustomRoleSelect = (customRole: CustomRole) => {
    setSelectedCustomRole(customRole)
    setSelectedRole(null)
    setViewMode('assign-custom')
  }

  const handleBackToList = () => {
    setSelectedRole(null)
    setSelectedCustomRole(null)
    setViewMode('list')
  }

  const handlePermissionSave = () => {
    toast.success('Permissions updated successfully')
  }

  const handleDeleteClick = (customRole: CustomRole) => {
    setRoleToDelete(customRole)
    setDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (!roleToDelete) return

    try {
      await deleteCustomRoleMutation.mutateAsync(roleToDelete.id)
      toast.success('Custom role deleted successfully')
      setDeleteDialogOpen(false)
      setRoleToDelete(null)
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete custom role')
    }
  }

  if (permissionsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    )
  }

  if (viewMode === 'assign' && selectedRole) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <Button
              variant="ghost"
              onClick={handleBackToList}
              className="text-gray-400 hover:text-white mb-4"
            >
              ← Back to Roles
            </Button>
            <h1 className="text-3xl font-bold text-white">Manage Role Permissions</h1>
            <p className="text-gray-400 mt-1">
              Configure permissions for the <span className="font-medium">{selectedRole}</span> role
            </p>
          </div>
        </div>
        <PermissionAssignment role={selectedRole} onSave={handlePermissionSave} />
      </div>
    )
  }

  if (viewMode === 'assign-custom' && selectedCustomRole) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <Button
              variant="ghost"
              onClick={handleBackToList}
              className="text-gray-400 hover:text-white mb-4"
            >
              ← Back to Roles
            </Button>
            <h1 className="text-3xl font-bold text-white">Manage Custom Role Permissions</h1>
            <p className="text-gray-400 mt-1">
              Configure permissions for <span className="font-medium">{selectedCustomRole.name}</span>
            </p>
          </div>
        </div>
        <PermissionAssignment 
          customRoleId={selectedCustomRole.id} 
          customRoleName={selectedCustomRole.name}
          onSave={handlePermissionSave} 
        />
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Roles & Permissions</h1>
          <p className="text-gray-400 mt-1">Manage system roles and their access permissions</p>
        </div>
        <Button
          onClick={() => setCreateDialogOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          <Plus className="mr-2 h-4 w-4" />
          Create Custom Role
        </Button>
      </div>

      <Tabs defaultValue="roles" className="space-y-4">
        <TabsList className="bg-gray-800/50 border-gray-700">
          <TabsTrigger value="roles" className="data-[state=active]:bg-gray-700">
            <Shield className="mr-2 h-4 w-4" />
            Roles
          </TabsTrigger>
          <TabsTrigger value="templates" className="data-[state=active]:bg-gray-700">
            <Users className="mr-2 h-4 w-4" />
            Role Templates
          </TabsTrigger>
        </TabsList>

        {/* Roles Tab */}
        <TabsContent value="roles" className="space-y-6">
          {/* System Roles */}
          <div>
            <h2 className="text-xl font-semibold text-white mb-4">System Roles</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {allRoles.map((role) => (
                <RoleCard
                  key={role}
                  role={role}
                  onSelect={() => handleRoleSelect(role)}
                />
              ))}
            </div>
          </div>

          {/* Custom Roles */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-white">Custom Roles</h2>
              <Button
                onClick={() => setCreateDialogOpen(true)}
                variant="outline"
                size="sm"
                className="bg-gray-800 border-gray-700 text-white hover:bg-gray-700"
              >
                <Plus className="mr-2 h-4 w-4" />
                Create Role
              </Button>
            </div>
            {customRolesLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
              </div>
            ) : customRoles && customRoles.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {customRoles.map((customRole) => (
                  <CustomRoleCard
                    key={customRole.id}
                    customRole={customRole}
                    onSelect={() => handleCustomRoleSelect(customRole)}
                    onDelete={() => handleDeleteClick(customRole)}
                  />
                ))}
              </div>
            ) : (
              <Card className="bg-gray-800/50 border-gray-700">
                <CardContent className="py-8 text-center">
                  <p className="text-gray-400">No custom roles created yet</p>
                  <Button
                    onClick={() => setCreateDialogOpen(true)}
                    variant="outline"
                    className="mt-4 bg-gray-800 border-gray-700 text-white hover:bg-gray-700"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Create Your First Custom Role
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* Role Templates Tab */}
        <TabsContent value="templates" className="space-y-4">
          <Card className="bg-gray-800/50 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white">Default Role Templates</CardTitle>
              <CardDescription className="text-gray-400">
                These are the default permission sets assigned to each role when the system is
                initialized
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {allRoles.map((role) => (
                  <RoleTemplateCard key={role} role={role} />
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Custom Role Dialog */}
      <CreateCustomRoleDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onSuccess={() => {
          // Refresh will happen automatically via query invalidation
        }}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="bg-gray-900 border-gray-700">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">Delete Custom Role</AlertDialogTitle>
            <AlertDialogDescription className="text-gray-400">
              Are you sure you want to delete the custom role "{roleToDelete?.name}"? This action cannot be undone.
              Users assigned to this role will need to be reassigned to another role.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-gray-800 border-gray-700 text-white hover:bg-gray-700">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-red-600 hover:bg-red-700 text-white"
              disabled={deleteCustomRoleMutation.isPending}
            >
              {deleteCustomRoleMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

// Role Card Component
function RoleCard({ role, onSelect }: { role: UserRole; onSelect: () => void }) {
  const { data: rolePermissions, isLoading } = useRolePermissions(role)
  const { data: permissionsByModule } = usePermissions()

  const totalPermissions = Object.values(permissionsByModule || {}).flat().length
  const assignedCount = rolePermissions?.length || 0

  return (
    <Card className="bg-gray-800/50 border-gray-700 hover:border-gray-600 transition-colors cursor-pointer">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-gray-700 flex items-center justify-center">
              <Shield className="h-5 w-5 text-gray-300" />
            </div>
            <div>
              <CardTitle className="text-white">{role.replace('_', ' ')}</CardTitle>
              <CardDescription className="text-gray-400 text-xs">
                {roleDescriptions[role]}
              </CardDescription>
            </div>
          </div>
          <Badge className={roleColors[role]}>{role}</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-400">Permissions</span>
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
            ) : (
              <span className="text-white font-medium">
                {assignedCount} / {totalPermissions}
              </span>
            )}
          </div>
          <div className="w-full bg-gray-700 rounded-full h-2">
            <div
              className="bg-green-500 h-2 rounded-full transition-all"
              style={{
                width: `${totalPermissions > 0 ? (assignedCount / totalPermissions) * 100 : 0}%`,
              }}
            />
          </div>
          <Button
            onClick={onSelect}
            className="w-full bg-blue-600 hover:bg-blue-700"
            disabled={isLoading}
          >
            <Settings className="mr-2 h-4 w-4" />
            Manage Permissions
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

// Custom Role Card Component
function CustomRoleCard({
  customRole,
  onSelect,
  onDelete,
}: {
  customRole: CustomRole
  onSelect: () => void
  onDelete: () => void
}) {
  const { data: permissionsByModule } = usePermissions()
  const totalPermissions = permissionsByModule
    ? Object.values(permissionsByModule).flat().length
    : 0
  const assignedCount = customRole.rolePermissions?.length || 0

  return (
    <Card className="bg-gray-800/50 border-gray-700 hover:border-blue-500/50 transition-colors">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="h-10 w-10 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0">
              <Shield className="h-5 w-5 text-blue-300" />
            </div>
            <div className="flex-1 min-w-0">
              <CardTitle className="text-white truncate">{customRole.name}</CardTitle>
              <CardDescription className="text-gray-400 text-xs truncate">
                {customRole.description || 'Custom role'}
              </CardDescription>
            </div>
          </div>
          <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/50">Custom</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-400">Permissions</span>
            <span className="text-white font-medium">
              {assignedCount} / {totalPermissions}
            </span>
          </div>
          <div className="w-full bg-gray-700 rounded-full h-2">
            <div
              className="bg-blue-500 h-2 rounded-full transition-all"
              style={{
                width: `${totalPermissions > 0 ? (assignedCount / totalPermissions) * 100 : 0}%`,
              }}
            />
          </div>
          <div className="flex gap-2">
            <Button
              onClick={onSelect}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
              size="sm"
            >
              <Settings className="mr-2 h-4 w-4" />
              Manage
            </Button>
            <Button
              onClick={onDelete}
              variant="destructive"
              size="sm"
              className="px-3"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Role Template Card Component
function RoleTemplateCard({ role }: { role: UserRole }) {
  const { data: rolePermissions, isLoading } = useRolePermissions(role)

  return (
    <Card className="bg-gray-900/50 border-gray-700">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Badge className={roleColors[role]}>{role.replace('_', ' ')}</Badge>
            <CardTitle className="text-white text-base">{roleDescriptions[role]}</CardTitle>
          </div>
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
          ) : (
            <Badge variant="outline" className="bg-gray-800/50 border-gray-700 text-gray-300">
              {rolePermissions?.length || 0} permissions
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
          </div>
        ) : rolePermissions && rolePermissions.length > 0 ? (
          <div className="space-y-2">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {rolePermissions.slice(0, 12).map((permission) => (
                <div
                  key={permission.id}
                  className="flex items-center gap-2 p-2 rounded bg-gray-800/50"
                >
                  <CheckCircle2 className="h-3 w-3 text-green-400 flex-shrink-0" />
                  <span className="text-xs text-gray-300 truncate">{permission.name}</span>
                </div>
              ))}
            </div>
            {rolePermissions.length > 12 && (
              <p className="text-xs text-gray-400 text-center pt-2">
                +{rolePermissions.length - 12} more permissions
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm text-gray-400 text-center py-4">No permissions assigned</p>
        )}
      </CardContent>
    </Card>
  )
}

