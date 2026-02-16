'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { PermissionGuard } from '@/components/auth/PermissionGuard'
import {
  useProductionOrders,
  useDeleteProductionOrder,
  type ProductionOrder,
  type ProductionOrderStatus,
} from '@/hooks/useProductionOrders'
import { usePlants, type Plant } from '@/hooks/usePlants'
import { Factory, Plus, Search, RefreshCw, Loader2, Eye, Calendar, MapPin, Package, TrendingUp, Edit, Trash2 } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { format } from 'date-fns'
import { useDebounce } from '@/hooks/useDebounce'
import Link from 'next/link'

export default function ProductionOrdersPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const queryClient = useQueryClient()
  const deleteMutation = useDeleteProductionOrder()

  // Read status from URL query parameter
  const statusParam = searchParams.get('status')

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>(() => {
    if (!statusParam) return 'all'
    // Map backend status to frontend status
    const statusMap: Record<string, string> = {
      'PENDING': 'DRAFT',
      'PLANNED': 'PLANNED',
      'IN_PROGRESS': 'IN_PROGRESS',
      'COMPLETED': 'COMPLETED',
      'CANCELLED': 'CANCELLED',
      'ON_HOLD': 'PLANNED',
      'DRAFT': 'DRAFT', // Handle frontend status directly
    }
    return statusMap[statusParam] || statusParam || 'all'
  })
  const [plantFilter, setPlantFilter] = useState<string>('all')
  const [priorityFilter, setPriorityFilter] = useState<string>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Sync URL params with state
  useEffect(() => {
    const statusFromUrl = searchParams.get('status')
    if (statusFromUrl) {
      // Map backend status to frontend status
      const statusMap: Record<string, string> = {
        'PENDING': 'DRAFT',
        'PLANNED': 'PLANNED',
        'IN_PROGRESS': 'IN_PROGRESS',
        'COMPLETED': 'COMPLETED',
        'CANCELLED': 'CANCELLED',
        'ON_HOLD': 'PLANNED',
        'DRAFT': 'DRAFT', // Handle frontend status directly
      }
      const mappedStatus = statusMap[statusFromUrl] || statusFromUrl
      if (mappedStatus !== statusFilter) {
        setStatusFilter(mappedStatus)
      }
    } else if (statusFilter !== 'all') {
      setStatusFilter('all')
    }
  }, [searchParams, statusFilter])

  const debouncedSearch = useDebounce(search, 300)

  // Build filters
  const filters = {
    page: currentPage,
    limit: 20,
    search: debouncedSearch || undefined,
    status: statusFilter !== 'all' ? (statusFilter as ProductionOrderStatus) : undefined,
    plantId: plantFilter !== 'all' ? plantFilter : undefined,
    priority: priorityFilter !== 'all' ? (priorityFilter as 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT') : undefined,
  }

  // Fetch data
  const { data: ordersData, isLoading } = useProductionOrders(filters)
  const { data: plantsResponse } = usePlants({ limit: 100 })

  const orders = useMemo(() => {
    if (!ordersData) return []
    // useProductionOrders returns { data: [...], meta: {...} }
    const ordersArray = ordersData?.data || []
    return Array.isArray(ordersArray) ? ordersArray : []
  }, [ordersData])

  const totalPages = useMemo(() => {
    if (!ordersData) return 1
    // useProductionOrders returns { data: [...], meta: { total, totalPages, page, limit } }
    const meta = ordersData?.meta
    if (meta?.totalPages !== undefined) return meta.totalPages
    // Calculate from total and limit if available
    if (meta?.total && meta?.limit) {
      return Math.ceil(meta.total / meta.limit)
    }
    return 1
  }, [ordersData])

  const plants = useMemo(() => {
    if (!plantsResponse) return []
    // Deep probe for data array
    const rawData = (plantsResponse as any).data ?? plantsResponse
    if (!Array.isArray(rawData) && typeof rawData === 'object' && rawData !== null) {
      const arrayKey = Object.keys(rawData).find(key => Array.isArray((rawData as any)[key]))
      if (arrayKey) return (rawData as any)[arrayKey]
    }
    return Array.isArray(rawData) ? rawData : []
  }, [plantsResponse])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await queryClient.invalidateQueries({ queryKey: ['production-orders'] })
    setTimeout(() => setIsRefreshing(false), 1000)
  }

  const clearFilters = () => {
    setSearch('')
    setStatusFilter('all')
    setPlantFilter('all')
    setPriorityFilter('all')
    setCurrentPage(1)
    router.push('/dashboard/production-orders')
  }

  const handleDelete = async (order: ProductionOrder) => {
    if (!confirm(`Are you sure you want to delete production order "${order.orderNumber}"?`)) {
      return
    }

    try {
      if (order.id) {
        await deleteMutation.mutateAsync(order.id)
        toast.success('Production order deleted successfully')
        await queryClient.refetchQueries({ queryKey: ['production-orders'] })
      }
    } catch (error: any) {
      console.error('Error deleting production order:', error)
      toast.error(error?.response?.data?.message || 'Failed to delete production order')
    }
  }

  const getStatusBadge = (status: ProductionOrderStatus) => {
    const badges: Record<ProductionOrderStatus, { label: string; className: string }> = {
      DRAFT: { label: 'Draft', className: 'bg-gray-100 text-gray-700 border-gray-200' },
      PLANNED: { label: 'Planned', className: 'bg-blue-100 text-blue-700 border-blue-200' },
      APPROVED: { label: 'Approved', className: 'bg-green-100 text-green-700 border-green-200' },
      IN_PROGRESS: { label: 'In Progress', className: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
      COMPLETED: { label: 'Completed', className: 'bg-green-100 text-green-700 border-green-200' },
      CANCELLED: { label: 'Cancelled', className: 'bg-red-100 text-red-700 border-red-200' },
      all: { label: 'All', className: 'bg-gray-100 text-gray-700 border-gray-200' },
    }
    const badge = badges[status] || badges.DRAFT
    return <Badge className={badge.className}>{badge.label}</Badge>
  }

  // Map frontend status filter to handle URL params correctly
  const getStatusFromUrl = (statusParam: string | null): string => {
    if (!statusParam) return 'all'
    // Backend statuses come from URL, map them to frontend
    const statusMap: Record<string, string> = {
      'PENDING': 'DRAFT',
      'PLANNED': 'PLANNED',
      'IN_PROGRESS': 'IN_PROGRESS',
      'COMPLETED': 'COMPLETED',
      'CANCELLED': 'CANCELLED',
      'ON_HOLD': 'PLANNED',
      // Also handle frontend statuses directly
      'DRAFT': 'DRAFT',
    }
    return statusMap[statusParam] || statusParam || 'all'
  }

  const getPriorityBadge = (priority?: string) => {
    if (!priority) return null
    const badges: Record<string, { label: string; className: string }> = {
      LOW: { label: 'Low', className: 'bg-gray-100 text-gray-700 border-gray-200' },
      MEDIUM: { label: 'Medium', className: 'bg-blue-100 text-blue-700 border-blue-200' },
      HIGH: { label: 'High', className: 'bg-orange-100 text-orange-700 border-orange-200' },
      URGENT: { label: 'Urgent', className: 'bg-red-100 text-red-700 border-red-200' },
    }
    const badge = badges[priority] || badges.MEDIUM
    return <Badge className={badge.className}>{badge.label}</Badge>
  }

  return (
    <ProtectedRoute requiredPermission="production-orders.view">
      <div className="factory-section">
        <div className="factory-page-container">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="factory-heading flex items-center gap-2">
                  <Factory className="h-6 w-6 text-green-600" />
                  Production Orders
                </h1>
                <p className="factory-subheading">
                  Manage and track production orders
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                  className="factory-button-secondary"
                >
                  <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
                <PermissionGuard requiredPermission="production-orders.create">
                  <Button
                    onClick={() => router.push('/dashboard/production-orders/create')}
                    className="factory-button-primary"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Create Order
                  </Button>
                </PermissionGuard>
              </div>
            </div>

            {/* Filters */}
            <Card className="factory-light-card">
              <CardContent className="pt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="lg:col-span-2">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input
                        placeholder="Search by order number, product, plant..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>

                  <Select value={statusFilter} onValueChange={(v) => {
                    setStatusFilter(v)
                    setCurrentPage(1)
                    if (v === 'all') {
                      router.push('/dashboard/production-orders')
                    } else {
                      // Map frontend status to backend status for URL
                      const statusMap: Record<string, string> = {
                        'DRAFT': 'PENDING',
                        'PLANNED': 'PLANNED',
                        'IN_PROGRESS': 'IN_PROGRESS',
                        'COMPLETED': 'COMPLETED',
                        'CANCELLED': 'CANCELLED',
                      }
                      const backendStatus = statusMap[v] || v
                      router.push(`/dashboard/production-orders?status=${backendStatus}`)
                    }
                  }}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="DRAFT">Draft</SelectItem>
                      <SelectItem value="PLANNED">Planned</SelectItem>
                      <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                      <SelectItem value="COMPLETED">Completed</SelectItem>
                      <SelectItem value="CANCELLED">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={plantFilter} onValueChange={(v) => {
                    setPlantFilter(v)
                    setCurrentPage(1)
                  }}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Plants" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Plants</SelectItem>
                      {Array.isArray(plants) && plants.map((plant: Plant) => (
                        <SelectItem key={plant.id} value={plant.id}>
                          {plant.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                  <Select value={priorityFilter} onValueChange={(v) => {
                    setPriorityFilter(v)
                    setCurrentPage(1)
                  }}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Priorities" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Priorities</SelectItem>
                      <SelectItem value="LOW">Low</SelectItem>
                      <SelectItem value="MEDIUM">Medium</SelectItem>
                      <SelectItem value="HIGH">High</SelectItem>
                      <SelectItem value="URGENT">Urgent</SelectItem>
                    </SelectContent>
                  </Select>

                  <Button
                    variant="outline"
                    onClick={clearFilters}
                    className="factory-button-secondary"
                  >
                    Clear Filters
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Production Orders Table */}
            {isLoading ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-green-600" />
              </div>
            ) : orders.length === 0 ? (
              <Card className="factory-light-card">
                <CardContent className="py-12 text-center">
                  <Factory className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <p className="text-gray-600 font-medium">No production orders found</p>
                  <p className="text-sm text-gray-500 mt-2">
                    {search || statusFilter !== 'all' || plantFilter !== 'all'
                      ? 'Try adjusting your filters'
                      : 'Create your first production order to get started'}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <Card className="factory-light-card">
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-gray-200 bg-gray-50">
                          <TableHead className="text-gray-700 font-semibold">Order Number</TableHead>
                          <TableHead className="text-gray-700 font-semibold">Product</TableHead>
                          <TableHead className="text-gray-700 font-semibold">Quantity</TableHead>
                          <TableHead className="text-gray-700 font-semibold">Progress</TableHead>
                          <TableHead className="text-gray-700 font-semibold">Plant/Line</TableHead>
                          <TableHead className="text-gray-700 font-semibold">Dates</TableHead>
                          <TableHead className="text-gray-700 font-semibold">Status</TableHead>
                          <TableHead className="text-gray-700 font-semibold">Priority</TableHead>
                          <TableHead className="text-gray-700 font-semibold">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {Array.isArray(orders) && orders.map((order: ProductionOrder) => (
                          <TableRow key={order.id} className="border-gray-200 hover:bg-gray-50">
                            <TableCell className="font-medium text-gray-900 font-mono">
                              {order.orderNumber}
                            </TableCell>
                            <TableCell>
                              <div>
                                <p className="font-medium text-gray-900">{order.product?.name || 'Unknown'}</p>
                                <p className="text-sm text-gray-500">{order.product?.sku || ''}</p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div>
                                <p className="text-gray-900 font-medium">
                                  {(order.completedQuantity ?? 0).toLocaleString()} / {(order.plannedQuantity ?? 0).toLocaleString()}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {(order.progress?.percentage ?? 0)}% complete
                                </p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <div className="flex-1 bg-gray-200 rounded-full h-2">
                                  <div
                                    className="bg-green-600 h-2 rounded-full"
                                    style={{ width: `${order.progress?.percentage ?? 0}%` }}
                                  />
                                </div>
                                <span className="text-sm text-gray-600 w-12 text-right">
                                  {order.progress?.percentage ?? 0}%
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1 text-sm">
                                <MapPin className="h-3 w-3 text-gray-400" />
                                <div>
                                  <p className="text-gray-900">{order.plant?.name || 'Unknown'}</p>
                                  {order.productionLine && (
                                    <p className="text-xs text-gray-500">{order.productionLine.name}</p>
                                  )}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="text-sm">
                                {order.startDate ? (
                                  <>
                                    <p className="text-gray-600">
                                      <Calendar className="inline h-3 w-3 mr-1" />
                                      {format(new Date(order.startDate), 'MMM dd, yyyy')}
                                    </p>
                                    {order.endDate && (
                                      <p className="text-xs text-gray-500">
                                        End: {format(new Date(order.endDate), 'MMM dd')}
                                      </p>
                                    )}
                                  </>
                                ) : (
                                  <p className="text-gray-500">
                                    Planned: {order.plannedStartDate ? format(new Date(order.plannedStartDate), 'MMM dd') : 'Not set'}
                                  </p>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              {getStatusBadge(order.status)}
                            </TableCell>
                            <TableCell>
                              {getPriorityBadge(order.priority)}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Link href={`/dashboard/factory/production-orders/${order.id}`}>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-gray-600 hover:text-gray-900"
                                    title="View Details"
                                  >
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                </Link>
                                {order.status === 'DRAFT' || order.status === 'PLANNED' ? (
                                  <Link href={`/dashboard/production-orders/${order.id}/edit`}>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="text-blue-600 hover:text-blue-900"
                                      title="Edit"
                                    >
                                      <Edit className="h-4 w-4" />
                                    </Button>
                                  </Link>
                                ) : null}
                                {order.status === 'DRAFT' || order.status === 'PLANNED' ? (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-red-600 hover:text-red-900"
                                    onClick={() => handleDelete(order)}
                                    disabled={deleteMutation.isPending}
                                    title="Delete"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                ) : null}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200">
                      <p className="text-sm text-gray-600">
                        Page {currentPage} of {totalPages}
                      </p>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                          disabled={currentPage === 1}
                          className="factory-button-secondary"
                        >
                          Previous
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                          disabled={currentPage === totalPages}
                          className="factory-button-secondary"
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  )
}

