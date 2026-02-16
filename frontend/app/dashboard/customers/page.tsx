'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Plus,
  Search,
  MoreVertical,
  Users,
  Edit,
  Trash2,
  FileText,
  Phone,
  Mail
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
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { useCustomerLedgerOverview } from '@/hooks/useCustomerLedgerOverview'
import { ensureArray } from '@/app/dashboard/products/lib/normalize'
import { apiClient } from '@/lib/api-client'
import { toast } from 'react-hot-toast'

export default function CustomersPage() {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const { data: customersResponse, isLoading, refetch } = useCustomerLedgerOverview(search || undefined)
  const customers = ensureArray(customersResponse)

  const filteredCustomers = customers.filter((customer: any) => {
    const matchesSearch = !search || 
      customer.name?.toLowerCase().includes(search.toLowerCase()) || 
      customer.customerNumber?.toLowerCase().includes(search.toLowerCase())
    const matchesStatus = statusFilter === 'all' || customer.isActive === (statusFilter === 'ACTIVE')
    return matchesSearch && matchesStatus
  })

  const getStatusBadge = (isActive: boolean) => {
    if (isActive) {
      return <Badge className="bg-green-100 text-green-700 border-green-200">Active</Badge>
    } else {
      return <Badge className="bg-gray-100 text-gray-700 border-gray-200">Inactive</Badge>
    }
  }

  const handleSoftDelete = async (customer: any) => {
    if (!customer?.id) return

    if (!confirm(`Are you sure you want to delete customer "${customer.name}"?`)) {
      return
    }

    try {
      await apiClient.delete(`/customers/${customer.id}`)
      toast.success('Customer deleted successfully')
      await refetch()
    } catch (error: any) {
      console.error('Error deleting customer:', error)
      const message = error?.response?.data?.message || 'Failed to delete customer'
      toast.error(Array.isArray(message) ? message[0] : message)
    }
  }

  return (
    <ProtectedRoute>
      <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-gray-900">Customers</h2>
            <p className="text-gray-500">Manage customer accounts and information.</p>
          </div>
          <Button
            onClick={() => router.push('/dashboard/customers/create')}
            className="bg-green-600 hover:bg-green-700 text-white"
          >
            <Plus className="mr-2 h-4 w-4" /> Add Customer
          </Button>
        </div>

        <Card className="bg-white border-gray-200 shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-1 items-center gap-2 max-w-sm">
                <div className="relative flex-1">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
                  <Input
                    placeholder="Search customers..."
                    className="pl-8 bg-gray-50 border-gray-200"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-500">Status:</span>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[150px] bg-white border-gray-200">
                    <SelectValue placeholder="All" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="INACTIVE">Inactive</SelectItem>
                    <SelectItem value="BLOCKED">Blocked</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border border-gray-200 overflow-hidden">
              <Table>
                <TableHeader className="bg-gray-50">
                  <TableRow>
                    <TableHead className="font-semibold text-gray-900">Code</TableHead>
                    <TableHead className="font-semibold text-gray-900">Name</TableHead>
                    <TableHead className="font-semibold text-gray-900 text-center">Status</TableHead>
                    <TableHead className="font-semibold text-gray-900">Contact</TableHead>
                    <TableHead className="font-semibold text-gray-900 text-right">Balance</TableHead>
                    <TableHead className="text-right font-semibold text-gray-900">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-24 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-green-600 border-t-transparent"></div>
                          <span className="text-gray-500">Loading customers...</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : filteredCustomers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-24 text-center text-gray-500">
                        No customers found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredCustomers.map((customer: any) => (
                      <TableRow key={customer.id} className="hover:bg-gray-50 transition-colors">
                        <TableCell className="font-medium text-gray-700">
                          {customer.customerNumber || customer.id}
                        </TableCell>
                        <TableCell className="font-medium text-gray-900">
                          <div className="flex items-center gap-2">
                            <Users className="h-4 w-4 text-gray-400" />
                            {customer.name}
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          {getStatusBadge(customer.isActive !== false)}
                        </TableCell>
                        <TableCell className="text-gray-600">
                          <div className="flex flex-col text-sm">
                            {customer.email && (
                              <span className="flex items-center gap-1"><Mail className="h-3 w-3" /> {customer.email}</span>
                            )}
                            {customer.phone && (
                              <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {customer.phone}</span>
                            )}
                            {!customer.email && !customer.phone && (
                              <span className="text-gray-400">No contact info</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          <span className={(customer.balance || 0) > 0 ? 'text-red-600' : (customer.balance || 0) < 0 ? 'text-green-600' : 'text-gray-600'}>
                            ${Math.abs(customer.balance || 0).toFixed(2)} {(customer.balance || 0) > 0 ? 'Owes' : (customer.balance || 0) < 0 ? 'Credit' : 'Paid Up'}
                          </span>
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
                                className="cursor-pointer"
                                onClick={() => router.push(`/dashboard/customers/ledger?customerId=${customer.id}`)}
                              >
                                <FileText className="mr-2 h-4 w-4" /> View Ledger
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="cursor-pointer"
                                onClick={() => router.push(`/dashboard/customers/${customer.id}/edit`)}
                              >
                                <Edit className="mr-2 h-4 w-4" /> Edit Details
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="cursor-pointer text-red-600 focus:text-red-700 focus:bg-red-50"
                                onClick={() => handleSoftDelete(customer)}
                              >
                                <Trash2 className="mr-2 h-4 w-4" /> Delete
                              </DropdownMenuItem>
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
      </div>
    </ProtectedRoute>
  )
}
