'use client'

import { useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { PermissionGuard } from '@/components/auth/PermissionGuard'
import { useBatches, type BatchFilters, type Batch } from '@/hooks/useBatches'
import { BatchCard, BatchDetailsModal, EditBatchModal, CreateBatchModal } from '@/components/factory/batches'
import { useWarehouses, type Warehouse } from '@/hooks/useWarehouses'
import { dummyProducts } from '@/data/dummy/factory/warehouse-stock'
import { 
  Package, 
  Search, 
  Filter, 
  Grid3x3, 
  List, 
  Eye, 
  Edit, 
  Download,
  AlertTriangle,
  Calendar,
  MapPin,
  Loader2,
  RefreshCw,
  Plus,
} from 'lucide-react'
import { format } from 'date-fns'
import { useDebounce } from '@/hooks/useDebounce'

export default function BatchesPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const statusParam = searchParams.get('status')
  
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid')
  const [search, setSearch] = useState('')
  const [productFilter, setProductFilter] = useState<string>('')
  const [warehouseFilter, setWarehouseFilter] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState<string>(statusParam || '')
  const [expiringDaysFilter, setExpiringDaysFilter] = useState<string>('')
  const [sortBy, setSortBy] = useState<'expiryDate' | 'batchNumber' | 'product' | 'manufacturingDate'>('expiryDate')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')
  const [page, setPage] = useState(1)
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null)
  const [isDetailsOpen, setIsDetailsOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  
  // Sync URL params with state
  useEffect(() => {
    const statusFromUrl = searchParams.get('status')
    if (statusFromUrl !== statusFilter) {
      setStatusFilter(statusFromUrl || '')
    }
  }, [searchParams, statusFilter])
  
  const debouncedSearch = useDebounce(search, 300)
  
  const { data: warehouses } = useWarehouses()
  
  const filters: BatchFilters = {
    search: debouncedSearch || undefined,
    productId: productFilter && productFilter !== 'all' ? productFilter : undefined,
    warehouseId: warehouseFilter && warehouseFilter !== 'all' ? warehouseFilter : undefined,
    status: statusFilter && statusFilter !== 'all' ? (statusFilter as any) : undefined,
    expiringDays: expiringDaysFilter && expiringDaysFilter !== 'all' ? Number(expiringDaysFilter) : undefined,
    sortBy,
    sortOrder,
    page,
    limit: 20,
  }
  
  const { data, isLoading, error, refetch } = useBatches(filters)
  
  const batches = data?.data || []
  const meta = data?.meta || { total: 0, page: 1, limit: 20, totalPages: 1 }
  
  // Debug logging
  useEffect(() => {
    if (error) {
      console.error('Error loading batches:', error)
    }
  }, [error])
  
  // Debug logging
  useEffect(() => {
    if (error) {
      console.error('Error loading batches:', error)
    }
  }, [error])
  
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return <Badge className="bg-green-100 text-green-700 border-green-200">{status}</Badge>
      case 'EXPIRED':
        return <Badge className="bg-red-100 text-red-700 border-red-200">{status}</Badge>
      case 'QUARANTINE':
        return <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200">{status}</Badge>
      case 'CONSUMED':
        return <Badge className="bg-gray-100 text-gray-700 border-gray-200">{status}</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }
  
  const getDaysToExpiry = (expiryDate: string) => {
    const expiry = new Date(expiryDate)
    const today = new Date()
    const diffTime = expiry.getTime() - today.getTime()
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  }
  
  const getExpiryColor = (days: number) => {
    if (days < 0) return 'text-red-600'
    if (days <= 7) return 'text-red-600'
    if (days <= 30) return 'text-orange-600'
    if (days <= 60) return 'text-yellow-600'
    return 'text-green-600'
  }
  
  const handleClearFilters = () => {
    setSearch('')
    setProductFilter('')
    setWarehouseFilter('')
    setStatusFilter('')
    setExpiringDaysFilter('')
    setPage(1)
    router.push('/dashboard/batches')
  }
  
  const handleViewBatch = (batch: Batch) => {
    setSelectedBatch(batch)
    setIsDetailsOpen(true)
  }
  
  const handleEditBatch = (batch: Batch) => {
    setSelectedBatch(batch)
    setIsEditOpen(true)
  }
  
  return (
    <ProtectedRoute requiredPermission="batches.view">
      <div className="factory-section">
        <div className="factory-page-container">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="factory-heading flex items-center gap-2">
                  <Package className="h-6 w-6 text-green-600" />
                  Batches
                </h1>
                <p className="factory-subheading">
                  Manage and track all product batches
                </p>
              </div>
              <div className="flex gap-2">
                <PermissionGuard requiredPermission="stock.create">
                  <Button
                    onClick={() => setIsCreateOpen(true)}
                    className="factory-button-primary"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Create Batch
                  </Button>
                </PermissionGuard>
                <Button
                  variant="outline"
                  onClick={() => refetch()}
                  className="factory-button-secondary"
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Refresh
                </Button>
                <PermissionGuard requiredPermission="batches.export">
                  <Button
                    variant="outline"
                    className="factory-button-secondary"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Export
                  </Button>
                </PermissionGuard>
              </div>
            </div>
            
            {/* Filters */}
            <Card className="factory-light-card">
              <CardHeader>
                <CardTitle className="text-gray-900 flex items-center gap-2">
                  <Filter className="h-4 w-4" />
                  Filters
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                  <div className="lg:col-span-2">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input
                        placeholder="Search batches, products..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                  
                  <Select value={productFilter || 'all'} onValueChange={(v) => setProductFilter(v === 'all' ? '' : v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Products" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Products</SelectItem>
                      {dummyProducts.map((product) => (
                        <SelectItem key={product.id} value={product.id}>
                          {product.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  <Select value={warehouseFilter || 'all'} onValueChange={(v) => setWarehouseFilter(v === 'all' ? '' : v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Warehouses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Warehouses</SelectItem>
                      {warehouses?.data?.map((warehouse: Warehouse) => (
                        <SelectItem key={warehouse.id} value={warehouse.id}>
                          {warehouse.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  <Select value={statusFilter || 'all'} onValueChange={(v) => setStatusFilter(v === 'all' ? '' : v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="ACTIVE">Active</SelectItem>
                      <SelectItem value="EXPIRED">Expired</SelectItem>
                      <SelectItem value="QUARANTINE">Quarantine</SelectItem>
                      <SelectItem value="CONSUMED">Consumed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                  <Select value={expiringDaysFilter || 'all'} onValueChange={(v) => setExpiringDaysFilter(v === 'all' ? '' : v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Expiring Soon" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Batches</SelectItem>
                      <SelectItem value="7">Expiring in 7 Days</SelectItem>
                      <SelectItem value="30">Expiring in 30 Days</SelectItem>
                      <SelectItem value="60">Expiring in 60 Days</SelectItem>
                      <SelectItem value="90">Expiring in 90 Days</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  <Select value={sortBy} onValueChange={(v: any) => setSortBy(v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sort By" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="expiryDate">Expiry Date (FIFO)</SelectItem>
                      <SelectItem value="batchNumber">Batch Number</SelectItem>
                      <SelectItem value="product">Product</SelectItem>
                      <SelectItem value="manufacturingDate">Manufacturing Date</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={handleClearFilters}
                      className="factory-button-secondary flex-1"
                    >
                      Clear Filters
                    </Button>
                    <div className="flex border border-gray-300 rounded-lg overflow-hidden">
                      <Button
                        variant={viewMode === 'grid' ? 'default' : 'ghost'}
                        size="sm"
                        onClick={() => setViewMode('grid')}
                        className={viewMode === 'grid' ? 'bg-green-600 hover:bg-green-700' : ''}
                      >
                        <Grid3x3 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant={viewMode === 'table' ? 'default' : 'ghost'}
                        size="sm"
                        onClick={() => setViewMode('table')}
                        className={viewMode === 'table' ? 'bg-green-600 hover:bg-green-700' : ''}
                      >
                        <List className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            {/* Results */}
            {error ? (
              <Card className="factory-light-card">
                <CardContent className="py-12 text-center">
                  <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-red-400" />
                  <p className="text-red-600 font-medium">Error loading batches</p>
                  <p className="text-sm text-gray-500 mt-2">{error instanceof Error ? error.message : 'An error occurred'}</p>
                  <Button onClick={() => refetch()} className="mt-4 factory-button-primary">
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Retry
                  </Button>
                </CardContent>
              </Card>
            ) : isLoading ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-green-600" />
              </div>
            ) : batches.length === 0 ? (
              <Card className="factory-light-card">
                <CardContent className="py-12 text-center">
                  <Package className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <p className="text-gray-600 font-medium">No batches found</p>
                  <p className="text-sm text-gray-500 mt-2">
                    {search || productFilter || warehouseFilter || statusFilter
                      ? 'Try adjusting your filters'
                      : 'Batches will appear here once created'}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <>
                {/* Summary */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <Card className="factory-stat-card border-green-200">
                    <CardHeader className="pb-2">
                      <CardDescription className="text-gray-600">Total Batches</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-gray-900">{meta.total}</div>
                    </CardContent>
                  </Card>
                  <Card className="factory-stat-card border-green-200">
                    <CardHeader className="pb-2">
                      <CardDescription className="text-gray-600">Active</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-green-600">
                        {batches.filter((b: Batch) => b.status === 'ACTIVE').length}
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="factory-stat-card border-red-200">
                    <CardHeader className="pb-2">
                      <CardDescription className="text-gray-600">Expired</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-red-600">
                        {batches.filter((b: Batch) => b.status === 'EXPIRED').length}
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="factory-stat-card border-yellow-200">
                    <CardHeader className="pb-2">
                      <CardDescription className="text-gray-600">Expiring Soon</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-orange-600">
                        {batches.filter((b: Batch) => {
                          const days = getDaysToExpiry(b.expiryDate)
                          return days > 0 && days <= 30
                        }).length}
                      </div>
                    </CardContent>
                  </Card>
                </div>
                
                {/* Grid View */}
                {viewMode === 'grid' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {batches.map((batch: Batch) => (
                      <BatchCard
                        key={batch.id}
                        batch={batch}
                        onView={handleViewBatch}
                        onEdit={handleEditBatch}
                      />
                    ))}
                  </div>
                )}
                
                {/* Table View */}
                {viewMode === 'table' && (
                  <Card className="factory-light-card">
                    <CardContent className="p-0">
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow className="border-gray-200 bg-gray-50">
                              <TableHead className="text-gray-700 font-semibold">Batch Number</TableHead>
                              <TableHead className="text-gray-700 font-semibold">Product</TableHead>
                              <TableHead className="text-gray-700 font-semibold">Warehouse/Zone</TableHead>
                              <TableHead className="text-gray-700 font-semibold">Quantity</TableHead>
                              <TableHead className="text-gray-700 font-semibold">Available</TableHead>
                              <TableHead className="text-gray-700 font-semibold">Expiry Date</TableHead>
                              <TableHead className="text-gray-700 font-semibold">Days to Expiry</TableHead>
                              <TableHead className="text-gray-700 font-semibold">Status</TableHead>
                              <TableHead className="text-gray-700 font-semibold">Actions</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {batches.map((batch: Batch) => {
                              const daysToExpiry = getDaysToExpiry(batch.expiryDate)
                              return (
                                <TableRow key={batch.id} className="border-gray-200 hover:bg-gray-50">
                                  <TableCell className="font-medium text-gray-900 font-mono">
                                    {batch.batchNumber}
                                  </TableCell>
                                  <TableCell>
                                    <div>
                                      <p className="font-medium text-gray-900">{batch.product?.name}</p>
                                      <p className="text-xs text-gray-500">{batch.product?.sku}</p>
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <div className="flex items-center gap-1 text-sm">
                                      <MapPin className="h-3 w-3 text-gray-400" />
                                      <span className="text-gray-600">{batch.warehouse?.name}</span>
                                      {batch.zone && (
                                        <span className="text-gray-500">• {batch.zone.name}</span>
                                      )}
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-gray-600">
                                    {batch.totalQuantity.toLocaleString()}
                                  </TableCell>
                                  <TableCell className="text-green-600 font-semibold">
                                    {batch.availableQuantity.toLocaleString()}
                                  </TableCell>
                                  <TableCell>
                                    <div className="flex items-center gap-1 text-sm">
                                      <Calendar className="h-3 w-3 text-gray-400" />
                                      <span className="text-gray-600">
                                        {format(new Date(batch.expiryDate), 'MMM dd, yyyy')}
                                      </span>
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <span className={getExpiryColor(daysToExpiry)}>
                                      {daysToExpiry < 0 ? `Expired ${Math.abs(daysToExpiry)}d ago` : `${daysToExpiry} days`}
                                    </span>
                                  </TableCell>
                                  <TableCell>{getStatusBadge(batch.status)}</TableCell>
                                  <TableCell>
                                    <div className="flex items-center gap-2">
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleViewBatch(batch)}
                                        className="text-gray-600 hover:text-gray-900"
                                      >
                                        <Eye className="h-4 w-4" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleEditBatch(batch)}
                                        className="text-gray-600 hover:text-gray-900"
                                      >
                                        <Edit className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  </TableCell>
                                </TableRow>
                              )
                            })}
                          </TableBody>
                        </Table>
                      </div>
                    </CardContent>
                  </Card>
                )}
                
                {/* Pagination */}
                {meta.totalPages > 1 && (
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-600">
                      Showing {(page - 1) * meta.limit + 1} to {Math.min(page * meta.limit, meta.total)} of {meta.total} batches
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="factory-button-secondary"
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(p => Math.min(meta.totalPages, p + 1))}
                        disabled={page === meta.totalPages}
                        className="factory-button-secondary"
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
      
      {/* Modals */}
      <BatchDetailsModal
        isOpen={isDetailsOpen}
        onClose={() => {
          setIsDetailsOpen(false)
          setSelectedBatch(null)
        }}
        batch={selectedBatch}
        onEdit={handleEditBatch}
      />
      
      <EditBatchModal
        isOpen={isEditOpen}
        onClose={() => {
          setIsEditOpen(false)
          setSelectedBatch(null)
        }}
        batch={selectedBatch}
      />
      
      <CreateBatchModal
        isOpen={isCreateOpen}
        onClose={() => {
          setIsCreateOpen(false)
          refetch()
        }}
      />
    </ProtectedRoute>
  )
}

