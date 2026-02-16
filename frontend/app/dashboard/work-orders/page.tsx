'use client'

import { useState, useEffect, useMemo } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { useWorkOrders, type WorkOrderFilters, type WorkOrder } from '@/hooks/useWorkOrders'
import { usePlants, type Plant } from '@/hooks/usePlants'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { Search, RefreshCw, X, Loader2, ClipboardList, Factory, Calendar, Plus, AlertCircle, Clock, CheckCircle, Ban } from 'lucide-react'
import { useDebounce } from '@/hooks/useDebounce'
import { format } from 'date-fns'
import Link from 'next/link'

export default function WorkOrdersPage() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const queryClient = useQueryClient()

    // Read initial filters from URL
    const statusParam = searchParams.get('status')
    const initialStatus = statusParam ? statusParam.toUpperCase() : 'all'

    const [search, setSearch] = useState('')
    const [plantFilter, setPlantFilter] = useState<string>('all')
    const [statusFilter, setStatusFilter] = useState<string>(initialStatus)
    const [priorityFilter, setPriorityFilter] = useState<string>('all')
    const [currentPage, setCurrentPage] = useState(1)
    const [isRefreshing, setIsRefreshing] = useState(false)

    // Sync status filter with URL parameter
    useEffect(() => {
        const urlStatus = searchParams.get('status')
        if (urlStatus && urlStatus !== statusFilter) {
            setStatusFilter(urlStatus)
        } else if (!urlStatus && statusFilter !== 'all') {
            setStatusFilter('all')
        }
        setCurrentPage(1)
    }, [searchParams])

    const debouncedSearch = useDebounce(search, 300)

    // Fetch plants for filter
    const { data: plantsResponse } = usePlants({ limit: 100 })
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

    // Build filters
    const filters: WorkOrderFilters = {
        page: currentPage,
        limit: 20,
        search: debouncedSearch || undefined,
        plantId: plantFilter !== 'all' ? plantFilter : undefined,
        status: statusFilter !== 'ALL' && statusFilter !== 'all' ? (statusFilter as any) : undefined,
        priority: priorityFilter !== 'all' && priorityFilter !== 'ALL' ? (priorityFilter as any) : undefined,
    }

    // Fetch work orders
    const { data: ordersResponse, isLoading } = useWorkOrders(filters)
    const workOrders = useMemo(() => {
        if (!ordersResponse) return []
        // Deep probe for data array
        const rawData = (ordersResponse as any).data ?? ordersResponse
        if (!Array.isArray(rawData) && typeof rawData === 'object' && rawData !== null) {
            const arrayKey = Object.keys(rawData).find(key => Array.isArray((rawData as any)[key]))
            if (arrayKey) return (rawData as any)[arrayKey]
        }
        return Array.isArray(rawData) ? rawData : []
    }, [ordersResponse])

    const totalPages = useMemo(() => {
        if (!ordersResponse || Array.isArray(ordersResponse)) return 1
        return (ordersResponse as any).meta?.totalPages || 1
    }, [ordersResponse])

    const handleRefresh = async () => {
        setIsRefreshing(true)
        await queryClient.invalidateQueries({ queryKey: ['work-orders'] })
        setTimeout(() => setIsRefreshing(false), 1000)
    }

    const clearFilters = () => {
        setSearch('')
        setPlantFilter('all')
        setStatusFilter('all')
        setPriorityFilter('all')
        setCurrentPage(1)
        router.push('/dashboard/work-orders')
    }

    const handleStatusChange = (status: string) => {
        setStatusFilter(status)
        setCurrentPage(1)
        if (status === 'all') {
            router.push('/dashboard/work-orders')
        } else {
            router.push(`/dashboard/work-orders?status=${status}`)
        }
    }

    const getStatusBadge = (status: string) => {
        const styles: Record<string, { className: string; icon: any; label: string }> = {
            DRAFT: { className: 'bg-gray-100 text-gray-700 border-gray-200', icon: Clock, label: 'Draft' },
            SCHEDULED: { className: 'bg-blue-100 text-blue-700 border-blue-200', icon: Calendar, label: 'Scheduled' },
            IN_PROGRESS: { className: 'bg-yellow-100 text-yellow-700 border-yellow-200', icon: RefreshCw, label: 'In Progress' },
            COMPLETED: { className: 'bg-green-100 text-green-700 border-green-200', icon: CheckCircle, label: 'Completed' },
            CANCELLED: { className: 'bg-red-100 text-red-700 border-red-200', icon: Ban, label: 'Canceled' },
        }
        const style = styles[status] || styles.DRAFT
        const Icon = style.icon

        return (
            <Badge className={`flex items-center gap-1 w-fit font-medium ${style.className}`}>
                <Icon className="h-3 w-3" />
                {style.label}
            </Badge>
        )
    }

    const getPriorityBadge = (priority: string) => {
        const colors: Record<string, string> = {
            LOW: 'bg-gray-50 text-gray-600 border-gray-200',
            MEDIUM: 'bg-blue-50 text-blue-600 border-blue-200',
            HIGH: 'bg-orange-50 text-orange-600 border-orange-200',
            URGENT: 'bg-red-50 text-red-600 border-red-200',
        }
        return (
            <Badge variant="outline" className={colors[priority] || colors.LOW}>
                {priority}
            </Badge>
        )
    }

    if (isLoading) {
        return (
            <ProtectedRoute requiredPermission="work-orders.view">
                <div className="factory-section">
                    <div className="factory-page-container">
                        <div className="flex items-center justify-center h-64">
                            <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                        </div>
                    </div>
                </div>
            </ProtectedRoute>
        )
    }

    return (
        <ProtectedRoute requiredPermission="work-orders.view">
            <div className="factory-section">
                <div className="factory-page-container">
                    <div className="space-y-6">
                        {/* Header */}
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                                    <ClipboardList className="h-8 w-8 text-green-600" />
                                    Work Orders
                                </h1>
                                <p className="text-gray-600 mt-1">
                                    Manage maintenance and repair tasks
                                </p>
                            </div>
                            <Link href="/dashboard/work-orders/create">
                                <Button className="bg-green-600 hover:bg-green-700 text-white shadow-sm">
                                    <Plus className="h-4 w-4 mr-2" />
                                    Create Work Order
                                </Button>
                            </Link>
                        </div>

                        {/* Filters */}
                        <Card className="bg-white border border-gray-200 shadow-sm">
                            <CardContent className="pt-6">
                                <div className="flex flex-col lg:flex-row gap-4">
                                    <div className="flex-1">
                                        <div className="relative">
                                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                                            <Input
                                                placeholder="Search order #, title, plant..."
                                                value={search}
                                                onChange={(e) => setSearch(e.target.value)}
                                                className="pl-10 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
                                            />
                                        </div>
                                    </div>
                                    <Select value={plantFilter} onValueChange={setPlantFilter}>
                                        <SelectTrigger className="w-full lg:w-40 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500">
                                            <SelectValue placeholder="Plant" />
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
                                    <Select value={statusFilter} onValueChange={handleStatusChange}>
                                        <SelectTrigger className="w-full lg:w-40 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500">
                                            <SelectValue placeholder="Status" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Status</SelectItem>
                                            <SelectItem value="DRAFT">Draft</SelectItem>
                                            <SelectItem value="SCHEDULED">Scheduled</SelectItem>
                                            <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                                            <SelectItem value="COMPLETED">Completed</SelectItem>
                                            <SelectItem value="CANCELLED">Cancelled</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                                        <SelectTrigger className="w-full lg:w-40 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500">
                                            <SelectValue placeholder="Priority" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Priorities</SelectItem>
                                            <SelectItem value="LOW">Low</SelectItem>
                                            <SelectItem value="MEDIUM">Medium</SelectItem>
                                            <SelectItem value="HIGH">High</SelectItem>
                                            <SelectItem value="URGENT">Urgent</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <div className="flex gap-2">
                                        <Button
                                            variant="outline"
                                            onClick={handleRefresh}
                                            disabled={isRefreshing}
                                            className="h-11 border-gray-300 text-gray-700 hover:bg-gray-50"
                                        >
                                            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                                            Refresh
                                        </Button>
                                        {(search || plantFilter !== 'all' || statusFilter !== 'all' || priorityFilter !== 'all') && (
                                            <Button
                                                variant="outline"
                                                onClick={clearFilters}
                                                className="h-11 border-gray-300 text-gray-700 hover:bg-gray-50"
                                            >
                                                <X className="h-4 w-4 mr-2" />
                                                Clear
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Results */}
                        <Card className="bg-white border border-gray-200 shadow-sm">
                            <CardHeader>
                                <CardTitle className="text-gray-900 capitalize">
                                    {statusFilter === 'all'
                                        ? 'All Work Orders'
                                        : `${statusFilter.toLowerCase().replace('_', ' ')} Work Orders`.replace('cancelled', 'canceled')}
                                </CardTitle>
                                <CardDescription>
                                    Showing {workOrders.length} order{workOrders.length !== 1 ? 's' : ''}
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {workOrders.length > 0 ? (
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="border-gray-200 bg-gray-50">
                                                <TableHead className="text-gray-700 font-semibold">Order #</TableHead>
                                                <TableHead className="text-gray-700 font-semibold">Title</TableHead>
                                                <TableHead className="text-gray-700 font-semibold">Location</TableHead>
                                                <TableHead className="text-gray-700 font-semibold">Assigned To</TableHead>
                                                <TableHead className="text-gray-700 font-semibold">Status</TableHead>
                                                <TableHead className="text-gray-700 font-semibold">Priority</TableHead>
                                                <TableHead className="text-gray-700 font-semibold">Due Date</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {Array.isArray(workOrders) && workOrders.map((wo: WorkOrder) => (
                                                <TableRow
                                                    key={wo.id}
                                                    className="border-gray-200 hover:bg-gray-50 cursor-pointer"
                                                    onClick={() => router.push(`/dashboard/work-orders/${wo.id}`)}
                                                >
                                                    <TableCell className="font-mono font-medium text-gray-900">{wo.orderNumber}</TableCell>
                                                    <TableCell className="font-medium text-gray-900">
                                                        {wo.title}
                                                        {wo.machine && <div className="text-xs text-gray-500 mt-0.5">Machine: {wo.machine.name}</div>}
                                                    </TableCell>
                                                    <TableCell className="text-gray-600">
                                                        <div className="flex items-center gap-1">
                                                            <Factory className="h-3 w-3 text-gray-400" />
                                                            {wo.plant?.name}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-gray-600">
                                                        {wo.assignedToName || '-'}
                                                    </TableCell>
                                                    <TableCell>
                                                        {getStatusBadge(wo.status)}
                                                    </TableCell>
                                                    <TableCell>
                                                        {getPriorityBadge(wo.priority)}
                                                    </TableCell>
                                                    <TableCell className="text-gray-600">
                                                        {wo.dueDate ? (
                                                            <div className="flex items-center gap-2">
                                                                <Calendar className="h-4 w-4 text-gray-400" />
                                                                {format(new Date(wo.dueDate), 'MMM dd')}
                                                            </div>
                                                        ) : (
                                                            '-'
                                                        )}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                ) : (
                                    <div className="text-center py-12">
                                        <ClipboardList className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                                        <p className="text-gray-600 font-medium">No work orders found</p>
                                        <p className="text-sm text-gray-500 mt-2">
                                            {search || plantFilter !== 'all' || statusFilter !== 'all'
                                                ? 'Try adjusting your filters'
                                                : 'Create a new work order to get started'}
                                        </p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="flex items-center justify-between">
                                <p className="text-sm text-gray-600">
                                    Page {currentPage} of {totalPages}
                                </p>
                                <div className="flex gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                        disabled={currentPage === 1}
                                        className="border-gray-300 text-gray-700 hover:bg-gray-50"
                                    >
                                        Previous
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                        disabled={currentPage === totalPages}
                                        className="border-gray-300 text-gray-700 hover:bg-gray-50"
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
