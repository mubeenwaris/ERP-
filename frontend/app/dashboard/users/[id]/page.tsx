'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { toast } from 'react-hot-toast'
import { 
  ArrowLeft, 
  Edit, 
  Shield, 
  History, 
  Key, 
  UserCheck, 
  UserX, 
  Mail, 
  Phone, 
  Calendar,
  Loader2,
  Users
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { 
  useUser, 
  useUserPermissions, 
  useUserAuditLogs,
  useResetUserPassword,
  useChangeUserRole,
  useChangeUserStatus,
  type UserRole,
  type UserStatus
} from '@/hooks/useUsers'
import { UserForm } from '@/components/users/user-form'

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

const statusColors: Record<UserStatus, string> = {
  ACTIVE: 'bg-green-500/20 text-green-300 border-green-500/50',
  INACTIVE: 'bg-gray-500/20 text-gray-300 border-gray-500/50',
  SUSPENDED: 'bg-red-500/20 text-red-300 border-red-500/50',
  PENDING: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/50',
}

export default function UserDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const userId = params.id as string

  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false)
  const [isRoleDialogOpen, setIsRoleDialogOpen] = useState(false)
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [selectedRole, setSelectedRole] = useState<UserRole>('STAFF')
  const [selectedStatus, setSelectedStatus] = useState<UserStatus>('ACTIVE')

  const { data: user, isLoading: userLoading, refetch: refetchUser } = useUser(userId)
  const { data: permissionsData, isLoading: permissionsLoading } = useUserPermissions(userId)
  const { data: auditLogsData, isLoading: auditLogsLoading } = useUserAuditLogs(userId, 50)

  const resetPasswordMutation = useResetUserPassword()
  const changeRoleMutation = useChangeUserRole()
  const changeStatusMutation = useChangeUserStatus()

  const auditLogs = auditLogsData?.logs || []
  const permissions = permissionsData?.permissions || []

  const handlePasswordReset = async () => {
    if (!newPassword || newPassword.length < 8) {
      toast.error('Password must be at least 8 characters')
      return
    }

    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match')
      return
    }

    try {
      await resetPasswordMutation.mutateAsync({
        id: userId,
        newPassword,
      })
      toast.success('Password reset successfully')
      setIsPasswordDialogOpen(false)
      setNewPassword('')
      setConfirmPassword('')
    } catch (error: any) {
      toast.error(error.response?.data?.message || error.message || 'Failed to reset password')
    }
  }

  const handleRoleChange = async () => {
    try {
      await changeRoleMutation.mutateAsync({
        id: userId,
        role: selectedRole,
      })
      toast.success('User role changed successfully')
      setIsRoleDialogOpen(false)
      refetchUser()
    } catch (error: any) {
      toast.error(error.response?.data?.message || error.message || 'Failed to change role')
    }
  }

  const handleStatusChange = async () => {
    try {
      await changeStatusMutation.mutateAsync({
        id: userId,
        status: selectedStatus,
      })
      toast.success(`User status changed to ${selectedStatus}`)
      setIsStatusDialogOpen(false)
      refetchUser()
    } catch (error: any) {
      toast.error(error.response?.data?.message || error.message || 'Failed to change status')
    }
  }

  if (userLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="text-center py-12 text-gray-400">
        <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
        <p>User not found</p>
        <Button onClick={() => router.push('/dashboard/users')} className="mt-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Users
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => router.push('/dashboard/users')}
            className="text-gray-400 hover:text-white"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-white">{user.name}</h1>
            <p className="text-gray-400 mt-1">{user.email}</p>
          </div>
        </div>
        <Button onClick={() => setIsEditOpen(true)} className="bg-green-600 hover:bg-green-700">
          <Edit className="mr-2 h-4 w-4" />
          Edit User
        </Button>
      </div>

      {/* User Info Card */}
      <Card className="bg-gray-800/50 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">User Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex items-center gap-4">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="h-20 w-20 rounded-full"
                />
              ) : (
                <div className="h-20 w-20 rounded-full bg-gray-700 flex items-center justify-center">
                  <Users className="h-10 w-10 text-gray-400" />
                </div>
              )}
              <div>
                <h3 className="text-xl font-semibold text-white">{user.name}</h3>
                <div className="flex items-center gap-2 mt-2">
                  <Badge className={roleColors[user.role]}>
                    {user.role.replace('_', ' ')}
                  </Badge>
                  <Badge className={statusColors[user.status]}>
                    {user.status}
                  </Badge>
                </div>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-gray-300">
                <Mail className="h-4 w-4" />
                <span>{user.email}</span>
              </div>
              {user.phone && (
                <div className="flex items-center gap-2 text-gray-300">
                  <Phone className="h-4 w-4" />
                  <span>{user.phone}</span>
                </div>
              )}
              <div className="flex items-center gap-2 text-gray-300">
                <Calendar className="h-4 w-4" />
                <span>Created: {new Date(user.createdAt).toLocaleDateString()}</span>
              </div>
              {user.lastLoginAt && (
                <div className="flex items-center gap-2 text-gray-300">
                  <Calendar className="h-4 w-4" />
                  <span>Last Login: {new Date(user.lastLoginAt).toLocaleDateString()}</span>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="permissions" className="space-y-4">
        <TabsList className="bg-gray-800/50 border-gray-700">
          <TabsTrigger value="permissions" className="data-[state=active]:bg-gray-700">
            <Shield className="mr-2 h-4 w-4" />
            Permissions
          </TabsTrigger>
          <TabsTrigger value="activity" className="data-[state=active]:bg-gray-700">
            <History className="mr-2 h-4 w-4" />
            Activity Log
          </TabsTrigger>
          <TabsTrigger value="actions" className="data-[state=active]:bg-gray-700">
            <Key className="mr-2 h-4 w-4" />
            Actions
          </TabsTrigger>
        </TabsList>

        {/* Permissions Tab */}
        <TabsContent value="permissions" className="space-y-4">
          <Card className="bg-gray-800/50 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white">User Permissions</CardTitle>
              <CardDescription className="text-gray-400">
                {permissionsLoading ? 'Loading permissions...' : `${permissions.length} permission(s) assigned`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {permissionsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                </div>
              ) : permissions.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <Shield className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No permissions assigned</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {permissions.map((permission) => (
                    <Badge
                      key={permission}
                      variant="outline"
                      className="bg-gray-900/50 border-gray-700 text-gray-300 p-2"
                    >
                      {permission}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Activity Log Tab */}
        <TabsContent value="activity" className="space-y-4">
          <Card className="bg-gray-800/50 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white">Activity Log</CardTitle>
              <CardDescription className="text-gray-400">
                {auditLogsLoading ? 'Loading activity...' : `${auditLogs.length} activity record(s)`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {auditLogsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                </div>
              ) : auditLogs.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <History className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No activity records</p>
                </div>
              ) : (
                <div className="rounded-lg border border-gray-700 overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-gray-900/50 border-gray-700">
                        <TableHead className="text-gray-300">Action</TableHead>
                        <TableHead className="text-gray-300">Entity</TableHead>
                        <TableHead className="text-gray-300">Timestamp</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {auditLogs.map((log: any) => (
                        <TableRow key={log.id} className="border-gray-700 hover:bg-gray-900/30">
                          <TableCell>
                            <Badge variant="outline" className="bg-gray-900/50 border-gray-700 text-gray-300">
                              {log.action}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-gray-300">
                            {log.entityName} ({log.entityId.slice(0, 8)}...)
                          </TableCell>
                          <TableCell className="text-gray-300">
                            {new Date(log.timestamp).toLocaleString()}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Actions Tab */}
        <TabsContent value="actions" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-gray-800/50 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Key className="h-5 w-5" />
                  Change Password
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Reset user password
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  onClick={() => setIsPasswordDialogOpen(true)}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  Reset Password
                </Button>
              </CardContent>
            </Card>

            <Card className="bg-gray-800/50 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Change Role
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Update user role
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  onClick={() => {
                    setSelectedRole(user.role)
                    setIsRoleDialogOpen(true)
                  }}
                  className="w-full bg-purple-600 hover:bg-purple-700"
                >
                  Change Role
                </Button>
              </CardContent>
            </Card>

            <Card className="bg-gray-800/50 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  {user.status === 'ACTIVE' ? (
                    <UserX className="h-5 w-5" />
                  ) : (
                    <UserCheck className="h-5 w-5" />
                  )}
                  Change Status
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Update user status
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  onClick={() => {
                    setSelectedStatus(user.status)
                    setIsStatusDialogOpen(true)
                  }}
                  className={`w-full ${
                    user.status === 'ACTIVE'
                      ? 'bg-yellow-600 hover:bg-yellow-700'
                      : 'bg-green-600 hover:bg-green-700'
                  }`}
                >
                  {user.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Edit User Dialog */}
      <UserForm
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        user={user}
        onSuccess={() => {
          refetchUser()
        }}
      />

      {/* Change Password Dialog */}
      <Dialog open={isPasswordDialogOpen} onOpenChange={setIsPasswordDialogOpen}>
        <DialogContent className="bg-gray-800 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">Reset Password</DialogTitle>
            <DialogDescription className="text-gray-400">
              Enter a new password for {user.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="newPassword" className="text-gray-300">
                New Password
              </Label>
              <Input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="bg-gray-900/50 border-gray-700 text-white"
                minLength={8}
              />
            </div>
            <div>
              <Label htmlFor="confirmPassword" className="text-gray-300">
                Confirm Password
              </Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="bg-gray-900/50 border-gray-700 text-white"
                minLength={8}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsPasswordDialogOpen(false)
                setNewPassword('')
                setConfirmPassword('')
              }}
              className="bg-gray-900/50 border-gray-700 text-white"
            >
              Cancel
            </Button>
            <Button
              onClick={handlePasswordReset}
              disabled={resetPasswordMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {resetPasswordMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Resetting...
                </>
              ) : (
                'Reset Password'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Change Role Dialog */}
      <Dialog open={isRoleDialogOpen} onOpenChange={setIsRoleDialogOpen}>
        <DialogContent className="bg-gray-800 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">Change Role</DialogTitle>
            <DialogDescription className="text-gray-400">
              Select a new role for {user.name}
            </DialogDescription>
          </DialogHeader>
          <div>
            <Label htmlFor="role" className="text-gray-300">
              Role
            </Label>
            <Select value={selectedRole} onValueChange={(value) => setSelectedRole(value as UserRole)}>
              <SelectTrigger className="bg-gray-900/50 border-gray-700 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ADMIN">Admin</SelectItem>
                <SelectItem value="MANAGER">Manager</SelectItem>
                <SelectItem value="SALES_PERSON">Sales Person</SelectItem>
                <SelectItem value="CASHIER">Cashier</SelectItem>
                <SelectItem value="WAREHOUSE_STAFF">Warehouse Staff</SelectItem>
                <SelectItem value="ACCOUNTANT">Accountant</SelectItem>
                <SelectItem value="VIEWER">Viewer</SelectItem>
                <SelectItem value="STAFF">Staff</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsRoleDialogOpen(false)}
              className="bg-gray-900/50 border-gray-700 text-white"
            >
              Cancel
            </Button>
            <Button
              onClick={handleRoleChange}
              disabled={changeRoleMutation.isPending}
              className="bg-purple-600 hover:bg-purple-700"
            >
              {changeRoleMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Changing...
                </>
              ) : (
                'Change Role'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Change Status Dialog */}
      <Dialog open={isStatusDialogOpen} onOpenChange={setIsStatusDialogOpen}>
        <DialogContent className="bg-gray-800 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">Change Status</DialogTitle>
            <DialogDescription className="text-gray-400">
              Select a new status for {user.name}
            </DialogDescription>
          </DialogHeader>
          <div>
            <Label htmlFor="status" className="text-gray-300">
              Status
            </Label>
            <Select value={selectedStatus} onValueChange={(value) => setSelectedStatus(value as UserStatus)}>
              <SelectTrigger className="bg-gray-900/50 border-gray-700 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="INACTIVE">Inactive</SelectItem>
                <SelectItem value="SUSPENDED">Suspended</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsStatusDialogOpen(false)}
              className="bg-gray-900/50 border-gray-700 text-white"
            >
              Cancel
            </Button>
            <Button
              onClick={handleStatusChange}
              disabled={changeStatusMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {changeStatusMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Changing...
                </>
              ) : (
                'Change Status'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

