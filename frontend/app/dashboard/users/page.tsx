'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Plus,
  Search,
  MoreVertical,
  UserCog,
  Mail,
  Shield,
  Clock,
  Trash2,
  Edit
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useUsers, useDeleteUser } from '@/hooks/useUsers'
import { format } from 'date-fns'
import { useMemo } from 'react'
import toast from 'react-hot-toast'

export default function UsersPage() {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [deactivateDialogOpen, setDeactivateDialogOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<any>(null)
  const { data: usersResponse, isLoading } = useUsers()
  const deleteUserMutation = useDeleteUser()

  // Extract users from response (handle wrapped response structure)
  const users = useMemo(() => {
    const res = usersResponse as any
    if (!res) return []
    // Handle paginated response: { data: User[], meta: {...} }
    if (res.data && Array.isArray(res.data)) {
      return res.data
    }
    // Handle direct array response
    if (Array.isArray(res)) {
      return res
    }
    // Handle wrapped response: { success: true, data: { data: User[], meta: {...} } }
    if (res.data?.data && Array.isArray(res.data.data)) {
      return res.data.data
    }
    return []
  }, [usersResponse])

  const filteredUsers = useMemo(() => {
    if (!search.trim()) return users
    const searchLower = search.toLowerCase()
    return users.filter((user: any) =>
      (user.name || '').toLowerCase().includes(searchLower) ||
      (user.email || '').toLowerCase().includes(searchLower)
    )
  }, [users, search])

  const handleEdit = (user: any) => {
    console.log('Edit clicked for user:', user.id, user.name)
    router.push(`/dashboard/users/${user.id}`)
  }

  const handleDeactivateClick = (user: any) => {
    console.log('Deactivate clicked for user:', user.id, user.name)
    setSelectedUser(user)
    setDeactivateDialogOpen(true)
  }

  const handleConfirmDeactivate = async () => {
    if (!selectedUser) return

    try {
      await deleteUserMutation.mutateAsync(selectedUser.id)
      toast.success(`User ${selectedUser.name || selectedUser.email} has been deactivated`)
      setDeactivateDialogOpen(false)
      setSelectedUser(null)
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || error?.message || 'Failed to deactivate user'
      toast.error(errorMessage)
    }
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Users</h2>
          <p className="text-gray-500">Manage system access and permissions.</p>
        </div>
        <Button
          onClick={() => router.push('/dashboard/users/create')}
          className="bg-green-600 hover:bg-green-700 text-white"
        >
          <Plus className="mr-2 h-4 w-4" /> Add User
        </Button>
      </div>

      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2 max-w-sm">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
              <Input
                placeholder="Search users..."
                className="pl-8 bg-gray-50 border-gray-200"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-gray-200 overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead className="font-semibold text-gray-900">User</TableHead>
                  <TableHead className="font-semibold text-gray-900">Role</TableHead>
                  <TableHead className="font-semibold text-gray-900">Status</TableHead>
                  <TableHead className="font-semibold text-gray-900">Last Login</TableHead>
                  <TableHead className="text-right font-semibold text-gray-900">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-green-600 border-t-transparent"></div>
                        <span>Loading users...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center text-gray-500">
                      No users found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((user: any) => (
                    <TableRow key={user.id} className="hover:bg-gray-50 transition-colors">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center text-green-700 font-bold">
                            {(user.name || user.email || 'U').substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-medium text-gray-900">{user.name || user.email || 'Unknown'}</div>
                            <div className="text-xs text-gray-500 flex items-center gap-1">
                              <Mail className="h-3 w-3" /> {user.email || 'No email'}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="gap-1 text-gray-700">
                          <Shield className="h-3 w-3" /> {user.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {user.status === 'ACTIVE' ? (
                          <Badge className="bg-green-100 text-green-700 border-green-200">Active</Badge>
                        ) : (
                          <Badge className="bg-gray-100 text-gray-700 border-gray-200">Inactive</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-gray-500 text-sm">
                        {user.lastLoginAt ? (
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {format(new Date(user.lastLoginAt), 'MMM dd, yyyy HH:mm')}
                          </div>
                        ) : (
                          <span className="text-gray-400">Never</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreVertical className="h-4 w-4 text-gray-500" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="bg-white border-gray-200">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem
                              onSelect={() => {
                                console.log('Edit onSelect - user:', user?.id)
                                handleEdit(user)
                              }}
                              onClick={(e) => {
                                console.log('Edit onClick - user:', user?.id)
                                handleEdit(user)
                              }}
                              className="cursor-pointer"
                            >
                              <Edit className="mr-2 h-4 w-4" /> Edit
                            </DropdownMenuItem>
                            {user.status === 'ACTIVE' && (
                              <DropdownMenuItem
                                onSelect={() => {
                                  console.log('Deactivate onSelect - user:', user?.id)
                                  handleDeactivateClick(user)
                                }}
                                onClick={(e) => {
                                  console.log('Deactivate onClick - user:', user?.id)
                                  handleDeactivateClick(user)
                                }}
                                className="cursor-pointer text-red-600 focus:text-red-700 focus:bg-red-50"
                              >
                                <Trash2 className="mr-2 h-4 w-4" /> Deactivate
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Deactivate Confirmation Dialog */}
      <Dialog open={deactivateDialogOpen} onOpenChange={setDeactivateDialogOpen}>
        <DialogContent className="bg-white border-gray-200">
          <DialogHeader>
            <DialogTitle className="text-gray-900">Deactivate User</DialogTitle>
            <DialogDescription className="text-gray-600">
              Are you sure you want to deactivate{' '}
              <span className="font-semibold text-gray-900">
                {selectedUser?.name || selectedUser?.email || 'this user'}
              </span>
              ? This will prevent them from accessing the system.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setDeactivateDialogOpen(false)
                setSelectedUser(null)
              }}
              disabled={deleteUserMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmDeactivate}
              disabled={deleteUserMutation.isPending}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteUserMutation.isPending ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2"></div>
                  Deactivating...
                </>
              ) : (
                'Deactivate'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
