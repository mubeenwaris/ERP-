'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ShoppingCart, Search, Filter, Eye, MoreHorizontal, Plus, Loader2 } from 'lucide-react'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import Link from 'next/link'
import { usePurchases, PurchaseOrder } from '@/hooks/usePurchases'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export default function PurchasesPage() {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>('all')
  const [page, setPage] = useState(1)
  const limit = 10

  const { data, isLoading, error } = usePurchases({
    search: search || undefined,
    status: statusFilter !== 'all' ? statusFilter as any : undefined,
    paymentStatus: paymentStatusFilter !== 'all' ? paymentStatusFilter as any : undefined,
    page,
    limit,
  })

  // Ensure purchaseOrders is always an array, even if API returns unexpected structure
  const purchaseOrders = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : [])
  const total = data?.meta?.total || (Array.isArray(data?.data) ? data.data.length : 0)
  const totalPages = Math.ceil(total / limit)

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'PENDING': return 'bg-yellow-100 text-yellow-700 border-yellow-200'
      case 'RECEIVED': return 'bg-green-100 text-green-700 border-green-200'
      case 'PARTIAL': return 'bg-blue-100 text-blue-700 border-blue-200'
      case 'CANCELLED': return 'bg-red-100 text-red-700 border-red-200'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const getPaymentStatusStyle = (status: string) => {
    switch (status) {
      case 'PENDING': return 'bg-gray-100 text-gray-700 border-gray-200'
      case 'PARTIAL': return 'bg-yellow-100 text-yellow-700 border-yellow-200'
      case 'PAID': return 'bg-green-100 text-green-700 border-green-200'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  if (error) {
    return (
      <ProtectedRoute>
        <div className="factory-section">
          <div className="factory-page-container">
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <p className="text-red-500 mb-4">Error loading purchase orders</p>
                <Button onClick={() => window.location.reload()}>Retry</Button>
              </div>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute>
      <div className="factory-section">
        <div className="factory-page-container">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                  <ShoppingCart className="h-8 w-8 text-green-600" />
                  Purchase Orders
                </h1>
                <p className="text-gray-600 mt-1">
                  Manage and track all purchase orders
                </p>
              </div>
              <Link href="/dashboard/purchases/add">
                <Button className="bg-green-600 hover:bg-green-700 text-white shadow-sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Create PO
                </Button>
              </Link>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card className="bg-white border md:col-span-1 border-gray-200 shadow-sm">
                <CardContent className="pt-6">
                  <p className="text-sm font-medium text-gray-500">Total Orders</p>
                  <h3 className="text-2xl font-bold text-gray-900 mt-2">
                    {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : total}
                  </h3>
                </CardContent>
              </Card>
              <Card className="bg-white border md:col-span-1 border-gray-200 shadow-sm">
                <CardContent className="pt-6">
                  <p className="text-sm font-medium text-gray-500">Pending Delivery</p>
                  <h3 className="text-2xl font-bold text-blue-600 mt-2">
                    {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : purchaseOrders.filter((o: any) => o.status === 'PENDING' || o.status === 'PARTIAL').length}
                  </h3>
                </CardContent>
              </Card>
              <Card className="bg-white border md:col-span-1 border-gray-200 shadow-sm">
                <CardContent className="pt-6">
                  <p className="text-sm font-medium text-gray-500">Completed</p>
                  <h3 className="text-2xl font-bold text-green-600 mt-2">
                    {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : purchaseOrders.filter((o: any) => o.status === 'RECEIVED').length}
                  </h3>
                </CardContent>
              </Card>
              <Card className="bg-white border md:col-span-1 border-gray-200 shadow-sm">
                <CardContent className="pt-6">
                  <p className="text-sm font-medium text-gray-500">Total Value</p>
                  <h3 className="text-2xl font-bold text-gray-900 mt-2">
                    {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : `Rs. ${purchaseOrders.reduce((acc: number, curr: any) => acc + Number(curr.totalAmount), 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
                  </h3>
                </CardContent>
              </Card>
            </div>

            {/* Filters & Search */}
            <div className="flex flex-wrap gap-4">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search by Order # or Supplier..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setPage(1)
                  }}
                  className="pl-9 bg-white border-gray-300 focus:ring-green-500 focus:border-green-500"
                />
              </div>
              <div className="flex gap-2">
                <Select value={statusFilter} onValueChange={(value) => { setStatusFilter(value); setPage(1) }}>
                  <SelectTrigger className="w-[150px] bg-white border-gray-300">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="PENDING">Pending</SelectItem>
                    <SelectItem value="PARTIAL">Partial</SelectItem>
                    <SelectItem value="RECEIVED">Received</SelectItem>
                    <SelectItem value="CANCELLED">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={paymentStatusFilter} onValueChange={(value) => { setPaymentStatusFilter(value); setPage(1) }}>
                  <SelectTrigger className="w-[150px] bg-white border-gray-300">
                    <SelectValue placeholder="Payment" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Payment</SelectItem>
                    <SelectItem value="PENDING">Pending</SelectItem>
                    <SelectItem value="PARTIAL">Partial</SelectItem>
                    <SelectItem value="PAID">Paid</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Table */}
            <Card className="bg-white border border-gray-200 shadow-sm overflow-hidden">
              <CardHeader className="border-b border-gray-100 bg-gray-50/50 py-4">
                <CardTitle className="text-base font-semibold text-gray-900">
                  All Orders
                </CardTitle>
              </CardHeader>
              <div className="rounded-none">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50 border-gray-200">
                      <TableHead className="font-semibold text-gray-700">Order #</TableHead>
                      <TableHead className="font-semibold text-gray-700">Date</TableHead>
                      <TableHead className="font-semibold text-gray-700">Supplier</TableHead>
                      <TableHead className="font-semibold text-gray-700">Amount</TableHead>
                      <TableHead className="font-semibold text-gray-700">Status</TableHead>
                      <TableHead className="font-semibold text-gray-700">Payment</TableHead>
                      <TableHead className="text-right font-semibold text-gray-700">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableRow>
                        <TableCell colSpan={7} className="h-32 text-center">
                          <Loader2 className="h-6 w-6 animate-spin mx-auto text-gray-400" />
                        </TableCell>
                      </TableRow>
                    ) : purchaseOrders.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="h-32 text-center text-gray-500">
                          No purchase orders found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      purchaseOrders.map((order: PurchaseOrder) => (
                        <TableRow
                          key={order.id}
                          className="hover:bg-gray-50 border-gray-100 cursor-pointer"
                          onClick={() => router.push(`/dashboard/purchases/${order.id}`)}
                        >
                          <TableCell className="font-medium text-gray-900">{order.orderNumber}</TableCell>
                          <TableCell className="text-gray-600">
                            {format(new Date(order.orderDate), 'MMM dd, yyyy')}
                          </TableCell>
                          <TableCell className="text-gray-900">
                            <div className="flex flex-col">
                              <span>{order.supplier.name}</span>
                              {order.supplier.contactPerson && (
                                <span className="text-xs text-gray-500">{order.supplier.contactPerson}</span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="font-medium text-gray-900">
                            Rs. {Number(order.totalAmount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </TableCell>
                          <TableCell>
                            <Badge className={`font-medium ${getStatusStyle(order.status)}`}>
                              {order.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge className={`font-medium ${getPaymentStatusStyle(order.paymentStatus)}`}>
                              {order.paymentStatus}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-gray-500 hover:text-green-600"
                                onClick={() => router.push(`/dashboard/purchases/${order.id}`)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </Card>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total} orders
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  )
}
