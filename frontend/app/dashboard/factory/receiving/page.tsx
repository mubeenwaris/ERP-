'use client'

import { useState, useEffect } from 'react'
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
  useMaterialReceivings,
  type MaterialReceiving,
  type ReceivingStatus,
} from '@/hooks/useMaterialReceiving'
import { PackageCheck, Plus, Search, RefreshCw, X, Loader2, Eye, Calendar, User, Building2 } from 'lucide-react'
import { format } from 'date-fns'
import { useDebounce } from '@/hooks/useDebounce'

export default function MaterialReceivingPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const queryClient = useQueryClient()
  
  // Read status from URL query parameter
  const statusParam = searchParams.get('status')
  
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>(statusParam || 'all')
  const [currentPage, setCurrentPage] = useState(1)
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Sync URL params with state
  useEffect(() => {
    const statusFromUrl = searchParams.get('status')
    if (statusFromUrl && statusFromUrl !== statusFilter) {
      setStatusFilter(statusFromUrl)
    }
  }, [searchParams])

  const debouncedSearch = useDebounce(search, 300)

  // Build filters
  // Map frontend status to backend status
  const getBackendStatus = (status: string): ReceivingStatus | undefined => {
    if (status === 'all') return undefined
    if (status === 'RECEIVED') return 'INSPECTING' as ReceivingStatus // Map RECEIVED to INSPECTING
    if (status === 'QUALITY_CHECK') return 'INSPECTING' as ReceivingStatus // Map QUALITY_CHECK to INSPECTING (backend doesn't have QUALITY_CHECK)
    // Backend statuses: PENDING, INSPECTING, APPROVED, REJECTED, QUARANTINE, COMPLETED
    return status as ReceivingStatus
  }

  const filters = {
    page: currentPage,
    limit: 20,
    search: debouncedSearch || undefined,
    status: getBackendStatus(statusFilter),
  }

  // Fetch material receiving records
  const { data: receivingData, isLoading } = useMaterialReceivings(filters)
  const receivingRecordsRaw = Array.isArray(receivingData) ? receivingData : (receivingData?.data || [])
  
  // Map backend status to frontend status for display
  const receivingRecords = receivingRecordsRaw.map((record: any) => ({
    ...record,
    status: record.status === 'INSPECTING' ? 'RECEIVED' : record.status,
  }))
  
  const totalPages = receivingData?.meta?.totalPages || 1

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await queryClient.invalidateQueries({ queryKey: ['material-receivings'] })
    setTimeout(() => setIsRefreshing(false), 1000)
  }

  const clearFilters = () => {
    setSearch('')
    setStatusFilter('all')
    setCurrentPage(1)
    // Clear URL parameters
    router.push('/dashboard/factory/receiving')
  }

  const getStatusBadge = (status: ReceivingStatus) => {
    // Map backend INSPECTING to frontend RECEIVED for display
    const displayStatus = status === 'INSPECTING' ? 'RECEIVED' : status
    const badges: Record<string, { label: string; className: string }> = {
      PENDING: { label: 'Pending', className: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
      RECEIVED: { label: 'Received', className: 'bg-blue-100 text-blue-700 border-blue-200' },
      INSPECTING: { label: 'Received', className: 'bg-blue-100 text-blue-700 border-blue-200' },
      QUALITY_CHECK: { label: 'Quality Check', className: 'bg-purple-100 text-purple-700 border-purple-200' },
      APPROVED: { label: 'Approved', className: 'bg-green-100 text-green-700 border-green-200' },
      REJECTED: { label: 'Rejected', className: 'bg-red-100 text-red-700 border-red-200' },
    }
    const badge = badges[displayStatus] || badges.PENDING
    return <Badge className={badge.className}>{badge.label}</Badge>
  }

  if (isLoading) {
    return (
      <ProtectedRoute requiredPermission="material-receiving.view">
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
    <ProtectedRoute requiredPermission="material-receiving.view">
      <div className="factory-section">
        <div className="factory-page-container">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                  <PackageCheck className="h-8 w-8 text-green-600" />
                  Material Receiving
                </h1>
                <p className="text-gray-600 mt-1">Manage incoming material receiving records</p>
              </div>
              <PermissionGuard requiredPermission="material-receiving.create">
                <Button 
                  onClick={() => router.push('/dashboard/factory/receiving/create')}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create Receiving
                </Button>
              </PermissionGuard>
            </div>

            {/* Filters and Search */}
            <Card className="bg-white border border-gray-200 shadow-sm">
              <CardContent className="pt-6">
                <div className="flex flex-col lg:flex-row gap-4">
                  <div className="flex-1">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                      <Input
                        placeholder="Search by receiving number, supplier, or warehouse..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-10 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Select 
                      value={statusFilter} 
                      onValueChange={(value) => {
                        setStatusFilter(value)
                        // Update URL parameter when filter changes
                        const params = new URLSearchParams(searchParams.toString())
                        if (value === 'all') {
                          params.delete('status')
                        } else {
                          params.set('status', value)
                        }
                        router.push(`/dashboard/factory/receiving?${params.toString()}`)
                      }}
                    >
                      <SelectTrigger className="w-[150px] h-11 border-gray-300">
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="PENDING">Pending</SelectItem>
                        <SelectItem value="RECEIVED">Received</SelectItem>
                        <SelectItem value="APPROVED">Approved</SelectItem>
                        <SelectItem value="REJECTED">Rejected</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      variant="outline"
                      onClick={handleRefresh}
                      disabled={isRefreshing}
                      className="h-11 border-gray-300 text-gray-700 hover:bg-gray-50"
                    >
                      <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                      Refresh
                    </Button>
                    {(search || statusFilter !== 'all') && (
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

            {/* Results Count */}
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">
                Showing {receivingRecords.length} record{receivingRecords.length !== 1 ? 's' : ''}
                {receivingData?.meta?.total && ` of ${receivingData.meta.total}`}
              </p>
            </div>

            {/* Receiving Records Table */}
            {receivingRecords.length > 0 ? (
              <Card className="bg-white border border-gray-200 shadow-sm">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-gray-200 bg-gray-50">
                        <TableHead className="text-gray-700 font-semibold">Receiving Number</TableHead>
                        <TableHead className="text-gray-700 font-semibold">Supplier</TableHead>
                        <TableHead className="text-gray-700 font-semibold">Warehouse</TableHead>
                        <TableHead className="text-gray-700 font-semibold">Items</TableHead>
                        <TableHead className="text-gray-700 font-semibold">Total Qty</TableHead>
                        <TableHead className="text-gray-700 font-semibold">Received Date</TableHead>
                        <TableHead className="text-gray-700 font-semibold">Received By</TableHead>
                        <TableHead className="text-gray-700 font-semibold">Status</TableHead>
                        <TableHead className="text-right text-gray-700 font-semibold">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {receivingRecords.map((record: MaterialReceiving) => {
                        // Calculate itemsCount and totalQuantity from items array if not provided
                        const itemsCount = record.itemsCount ?? (record.items?.length || 0)
                        const totalQuantity = record.totalQuantity ?? 
                          (record.items?.reduce((sum: number, item: any) => sum + (Number(item.receivedQuantity) || 0), 0) || 0)
                        
                        return (
                          <TableRow key={record.id} className="border-gray-200 hover:bg-gray-50">
                          <TableCell className="font-medium text-gray-900 font-mono text-sm">
                            {record.receivingNumber}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Building2 className="h-4 w-4 text-gray-400" />
                              <span className="text-gray-900">{record.supplier?.name || 'N/A'}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-gray-900">
                            {record.warehouse?.name || 'N/A'}
                            {record.zone && (
                              <p className="text-gray-500 text-xs">Zone: {record.zone.name}</p>
                            )}
                          </TableCell>
                          <TableCell className="text-gray-900 font-semibold">
                            {itemsCount} item{itemsCount !== 1 ? 's' : ''}
                          </TableCell>
                          <TableCell className="text-gray-900 font-semibold">
                            {totalQuantity.toLocaleString()}
                          </TableCell>
                          <TableCell className="text-gray-600">
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-gray-400" />
                              {record.receivedDate ? format(new Date(record.receivedDate), 'MMM dd, yyyy') : 'N/A'}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-gray-400" />
                              <span className="text-gray-900">{record.receivedBy?.name || 'N/A'}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(record.status)}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <PermissionGuard requiredPermission="material-receiving.view">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0 hover:bg-gray-100"
                                  onClick={() => router.push(`/dashboard/factory/receiving/${record.id}`)}
                                  title="View Details"
                                >
                                  <Eye className="h-4 w-4 text-gray-600" />
                                </Button>
                              </PermissionGuard>
                            </div>
                          </TableCell>
                          </TableRow>
                        )
                      })}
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
                        className="border-gray-300"
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        className="border-gray-300"
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            ) : (
              <Card className="bg-white border border-gray-200 shadow-sm">
                <CardContent className="text-center py-16">
                  <PackageCheck className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                  <p className="text-gray-900 font-semibold text-lg mb-2">No receiving records found</p>
                  <p className="text-gray-600 mb-6">
                    {search || statusFilter !== 'all'
                      ? 'Try adjusting your filters to see more results'
                      : 'Get started by creating your first receiving record'}
                  </p>
                  {(!search && statusFilter === 'all') && (
                    <PermissionGuard requiredPermission="material-receiving.create">
                      <Button
                        onClick={() => router.push('/dashboard/factory/receiving/create')}
                        className="bg-green-600 hover:bg-green-700 text-white"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Create Receiving
                      </Button>
                    </PermissionGuard>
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

