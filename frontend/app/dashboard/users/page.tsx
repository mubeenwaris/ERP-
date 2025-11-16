'use client'

import { useState, useEffect } from 'react'
import { toast } from 'react-hot-toast'
import { Plus, Search, Edit, Trash2, Eye, Users, Mail, Phone, Shield, UserCheck, UserX, Loader2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useRouter } from 'next/navigation'
import { 
  useUsers, 
  useDeleteUser, 
  useChangeUserStatus,
  type User,
  type UserRole,
  type UserStatus 
} from '@/hooks/useUsers'
import { UserForm } from '@/components/users/user-form'

// Custom hook for debounced search
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      clearTimeout(handler)
    }
  }, [value, delay])

  return debouncedValue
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

const statusColors: Record<UserStatus, string> = {
  ACTIVE: 'bg-green-500/20 text-green-300 border-green-500/50',
  INACTIVE: 'bg-gray-500/20 text-gray-300 border-gray-500/50',
  SUSPENDED: 'bg-red-500/20 text-red-300 border-red-500/50',
  PENDING: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/50',
}

export default function UsersPage() {
  const router = useRouter()
  const [searchTerm, setSearchTerm] = useState('')
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all')
  const [statusFilter, setStatusFilter] = useState<UserStatus | 'all'>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null)
  const [statusChangeUserId, setStatusChangeUserId] = useState<string | null>(null)
  const [statusChangeNewStatus, setStatusChangeNewStatus] = useState<UserStatus | null>(null)

  const debouncedSearch = useDebounce(searchTerm, 300)
  const pageSize = 10

  // Build filters
  const filters = {
    page: currentPage,
    limit: pageSize,
    ...(roleFilter !== 'all' && { role: roleFilter }),
    ...(statusFilter !== 'all' && { status: statusFilter }),
    ...(debouncedSearch && { search: debouncedSearch }),
  }

  const { data: usersResponse, isLoading, error, refetch } = useUsers(filters)
  const deleteMutation = useDeleteUser()
  const statusChangeMutation = useChangeUserStatus()

  const users = usersResponse?.data || []
  const meta = usersResponse?.meta || {}
  const totalPages = meta.totalPages || 1

  const handleEdit = (user: User) => {
    setEditingUser(user)
    setIsCreateOpen(true)
  }

  const handleDelete = (user: User) => {
    setDeleteUserId(user.id)
  }

  const handleStatusChange = (user: User, newStatus: UserStatus) => {
    setStatusChangeUserId(user.id)
    setStatusChangeNewStatus(newStatus)
  }

  const confirmDelete = async () => {
    if (!deleteUserId) return

    try {
      await deleteMutation.mutateAsync(deleteUserId)
      toast.success('User deactivated successfully')
      setDeleteUserId(null)
    } catch (error: any) {
      toast.error(error.response?.data?.message || error.message || 'Failed to deactivate user')
    }
  }

  const confirmStatusChange = async () => {
    if (!statusChangeUserId || !statusChangeNewStatus) return

    try {
      await statusChangeMutation.mutateAsync({
        id: statusChangeUserId,
        status: statusChangeNewStatus,
      })
      toast.success(`User status changed to ${statusChangeNewStatus}`)
      setStatusChangeUserId(null)
      setStatusChangeNewStatus(null)
    } catch (error: any) {
      toast.error(error.response?.data?.message || error.message || 'Failed to change user status')
    }
  }

  const handleFormSuccess = () => {
    setIsCreateOpen(false)
    setEditingUser(null)
    refetch()
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Users</h1>
          <p className="text-gray-400 mt-1">Manage system users and their access</p>
        </div>
        <Button onClick={() => {
          setEditingUser(null)
          setIsCreateOpen(true)
        }} className="bg-green-600 hover:bg-green-700">
          <Plus className="mr-2 h-4 w-4" />
          Create User
        </Button>
      </div>

      {/* Filters */}
      <Card className="bg-gray-800/50 border-gray-700">
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value)
                  setCurrentPage(1)
                }}
                className="pl-10 bg-gray-900/50 border-gray-700 text-white"
              />
              {searchTerm && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
                >
                  <X className="h-3 w-3" />
                </Button>
              )}
            </div>
            <Select
              value={roleFilter}
              onValueChange={(value) => {
                setRoleFilter(value as UserRole | 'all')
                setCurrentPage(1)
              }}
            >
              <SelectTrigger className="bg-gray-900/50 border-gray-700 text-white">
                <SelectValue placeholder="Filter by role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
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
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value as UserStatus | 'all')
                setCurrentPage(1)
              }}
            >
              <SelectTrigger className="bg-gray-900/50 border-gray-700 text-white">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="INACTIVE">Inactive</SelectItem>
                <SelectItem value="SUSPENDED">Suspended</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="bg-gray-900/50 border-gray-700 text-gray-300">
                Total: {meta.total || 0}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card className="bg-gray-800/50 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">Users List</CardTitle>
          <CardDescription className="text-gray-400">
            {isLoading ? 'Loading users...' : `${users.length} user(s) found`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="mb-4 p-4 bg-red-500/20 border border-red-500/50 rounded-lg text-red-300">
              Error loading users. Please try again.
            </div>
          )}

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No users found</p>
            </div>
          ) : (
            <>
              <div className="rounded-lg border border-gray-700 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-900/50 border-gray-700">
                      <TableHead className="text-gray-300">Name</TableHead>
                      <TableHead className="text-gray-300">Email</TableHead>
                      <TableHead className="text-gray-300">Role</TableHead>
                      <TableHead className="text-gray-300">Status</TableHead>
                      <TableHead className="text-gray-300">Phone</TableHead>
                      <TableHead className="text-gray-300">Last Login</TableHead>
                      <TableHead className="text-gray-300">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => (
                      <TableRow key={user.id} className="border-gray-700 hover:bg-gray-900/30">
                        <TableCell className="text-white">
                          <div className="flex items-center gap-2">
                            {user.avatar ? (
                              <img
                                src={user.avatar}
                                alt={user.name}
                                className="h-8 w-8 rounded-full"
                              />
                            ) : (
                              <div className="h-8 w-8 rounded-full bg-gray-700 flex items-center justify-center">
                                <Users className="h-4 w-4 text-gray-400" />
                              </div>
                            )}
                            <span>{user.name}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-gray-300">
                          <div className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {user.email}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={roleColors[user.role]}>
                            {user.role.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={statusColors[user.status]}>
                            {user.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-gray-300">
                          {user.phone ? (
                            <div className="flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {user.phone}
                            </div>
                          ) : (
                            <span className="text-gray-500">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-gray-300">
                          {user.lastLoginAt ? (
                            new Date(user.lastLoginAt).toLocaleDateString()
                          ) : (
                            <span className="text-gray-500">Never</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => router.push(`/dashboard/users/${user.id}`)}
                              className="h-8 w-8 p-0 hover:bg-blue-500/20"
                            >
                              <Eye className="h-4 w-4 text-blue-400" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(user)}
                              className="h-8 w-8 p-0 hover:bg-green-500/20"
                            >
                              <Edit className="h-4 w-4 text-green-400" />
                            </Button>
                            {user.status === 'ACTIVE' ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleStatusChange(user, 'INACTIVE')}
                                className="h-8 w-8 p-0 hover:bg-yellow-500/20"
                                disabled={statusChangeMutation.isPending}
                              >
                                <UserX className="h-4 w-4 text-yellow-400" />
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleStatusChange(user, 'ACTIVE')}
                                className="h-8 w-8 p-0 hover:bg-green-500/20"
                                disabled={statusChangeMutation.isPending}
                              >
                                <UserCheck className="h-4 w-4 text-green-400" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(user)}
                              className="h-8 w-8 p-0 hover:bg-red-500/20"
                              disabled={deleteMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4 text-red-400" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-gray-400">
                    Page {currentPage} of {totalPages}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="bg-gray-900/50 border-gray-700 text-white"
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="bg-gray-900/50 border-gray-700 text-white"
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit User Dialog */}
      <UserForm
        open={isCreateOpen}
        onOpenChange={(open) => {
          setIsCreateOpen(open)
          if (!open) setEditingUser(null)
        }}
        user={editingUser}
        onSuccess={handleFormSuccess}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteUserId} onOpenChange={(open) => !open && setDeleteUserId(null)}>
        <DialogContent className="bg-gray-800 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">Deactivate User</DialogTitle>
            <DialogDescription className="text-gray-400">
              Are you sure you want to deactivate this user? They will not be able to log in.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteUserId(null)}
              className="bg-gray-900/50 border-gray-700 text-white"
            >
              Cancel
            </Button>
            <Button
              onClick={confirmDelete}
              disabled={deleteMutation.isPending}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deactivating...
                </>
              ) : (
                'Deactivate'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Status Change Confirmation Dialog */}
      <Dialog open={!!statusChangeUserId} onOpenChange={(open) => !open && setStatusChangeUserId(null)}>
        <DialogContent className="bg-gray-800 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">Change User Status</DialogTitle>
            <DialogDescription className="text-gray-400">
              Are you sure you want to change this user's status to {statusChangeNewStatus}?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setStatusChangeUserId(null)
                setStatusChangeNewStatus(null)
              }}
              className="bg-gray-900/50 border-gray-700 text-white"
            >
              Cancel
            </Button>
            <Button
              onClick={confirmStatusChange}
              disabled={statusChangeMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {statusChangeMutation.isPending ? (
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

