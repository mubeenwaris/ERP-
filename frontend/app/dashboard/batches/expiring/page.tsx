'use client'

import { useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { PermissionGuard } from '@/components/auth/PermissionGuard'
import { useExpiringBatches, type Batch } from '@/hooks/useBatches'
import { BatchCard, BatchDetailsModal, EditBatchModal } from '@/components/factory/batches'
import { useWarehouses, type Warehouse } from '@/hooks/useWarehouses'
import { dummyProducts } from '@/data/dummy/factory/warehouse-stock'
import { 
  AlertTriangle, 
  Search, 
  Filter, 
  Grid3x3, 
  List, 
  Eye, 
  Edit, 
  Download,
  Calendar,
  MapPin,
  Loader2,
  RefreshCw,
  Package,
} from 'lucide-react'
import { format } from 'date-fns'
import { useDebounce } from '@/hooks/useDebounce'

export default function ExpiringBatchesPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const daysParam = searchParams.get('days')
  
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid')
  const [search, setSearch] = useState('')
  const [productFilter, setProductFilter] = useState<string>('')
  const [warehouseFilter, setWarehouseFilter] = useState<string>('')
  const [daysFilter, setDaysFilter] = useState<number>(daysParam ? Number(daysParam) : 30)
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null)
  const [isDetailsOpen, setIsDetailsOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  
  const debouncedSearch = useDebounce(search, 300)
  
  const { data: warehouses } = useWarehouses()
  const { data: batches = [], isLoading, refetch, error } = useExpiringBatches(daysFilter)
  
  // Sync daysFilter with URL parameter
  useEffect(() => {
    if (daysParam) {
      const days = Number(daysParam)
      if (!isNaN(days) && days !== daysFilter) {
        setDaysFilter(days)
      }
    }
  }, [daysParam, daysFilter])
  
  // Ensure batches is always an array
  const batchesArray = Array.isArray(batches) ? batches : []
  
  // Apply additional filters
  let filteredBatches = batchesArray
  
  if (debouncedSearch) {
    const searchLower = debouncedSearch.toLowerCase()
    filteredBatches = filteredBatches.filter(b =>
      b.batchNumber.toLowerCase().includes(searchLower) ||
      b.product?.name.toLowerCase().includes(searchLower) ||
      b.product?.sku.toLowerCase().includes(searchLower) ||
      b.warehouse?.name.toLowerCase().includes(searchLower) ||
      b.zone?.name.toLowerCase().includes(searchLower)
    )
  }
  
  if (productFilter) {
    filteredBatches = filteredBatches.filter(b => b.productId === productFilter)
  }
  
  if (warehouseFilter) {
    filteredBatches = filteredBatches.filter(b => b.warehouseId === warehouseFilter)
  }
  
  // Group by days to expiry
  const getDaysToExpiry = (expiryDate: string) => {
    const expiry = new Date(expiryDate)
    const today = new Date()
    const diffTime = expiry.getTime() - today.getTime()
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  }
  
  const groupedBatches = {
    critical: filteredBatches.filter(b => {
      const days = getDaysToExpiry(b.expiryDate)
      return days > 0 && days <= 7
    }),
    warning: filteredBatches.filter(b => {
      const days = getDaysToExpiry(b.expiryDate)
      return days > 7 && days <= 30
    }),
    normal: filteredBatches.filter(b => {
      const days = getDaysToExpiry(b.expiryDate)
      return days > 30 && days <= daysFilter
    }),
  }
  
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
    router.push('/dashboard/batches/expiring')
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
                  <AlertTriangle className="h-6 w-6 text-orange-600" />
                  Expiring Batches
                </h1>
                <p className="factory-subheading">
                  Batches expiring within {daysFilter} days
                </p>
              </div>
              <div className="flex gap-2">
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
                    Export Report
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
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                  <Select value={String(daysFilter)} onValueChange={(v) => {
                    const days = Number(v)
                    setDaysFilter(days)
                    router.push(`/dashboard/batches/expiring?days=${days}`)
                  }}>
                    <SelectTrigger>
                      <SelectValue placeholder="Days to Expiry" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="7">Expiring in 7 Days</SelectItem>
                      <SelectItem value="15">Expiring in 15 Days</SelectItem>
                      <SelectItem value="30">Expiring in 30 Days</SelectItem>
                      <SelectItem value="60">Expiring in 60 Days</SelectItem>
                      <SelectItem value="90">Expiring in 90 Days</SelectItem>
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
            
            {/* Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="factory-stat-card border-red-200">
                <CardHeader className="pb-2">
                  <CardDescription className="text-gray-600">Critical (≤7 days)</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">{groupedBatches.critical.length}</div>
                </CardContent>
              </Card>
              <Card className="factory-stat-card border-orange-200">
                <CardHeader className="pb-2">
                  <CardDescription className="text-gray-600">Warning (8-30 days)</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-orange-600">{groupedBatches.warning.length}</div>
                </CardContent>
              </Card>
              <Card className="factory-stat-card border-yellow-200">
                <CardHeader className="pb-2">
                  <CardDescription className="text-gray-600">Normal (31-{daysFilter} days)</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-yellow-600">{groupedBatches.normal.length}</div>
                </CardContent>
              </Card>
            </div>
            
            {/* Results */}
            {error ? (
              <Card className="factory-light-card border-red-200">
                <CardContent className="py-12 text-center">
                  <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-red-400" />
                  <p className="text-red-600 font-medium">Error loading expiring batches</p>
                  <p className="text-sm text-gray-500 mt-2">
                    Please try refreshing the page or contact support if the issue persists.
                  </p>
                  <Button
                    onClick={() => refetch()}
                    className="mt-4 bg-green-600 hover:bg-green-700 text-white"
                  >
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Retry
                  </Button>
                </CardContent>
              </Card>
            ) : isLoading ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-green-600" />
              </div>
            ) : filteredBatches.length === 0 ? (
              <Card className="factory-light-card">
                <CardContent className="py-12 text-center">
                  <Package className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <p className="text-gray-600 font-medium">No expiring batches found</p>
                  <p className="text-sm text-gray-500 mt-2">
                    {search || productFilter || warehouseFilter
                      ? 'Try adjusting your filters'
                      : `No batches are expiring within ${daysFilter} days`}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <>
                {/* Critical Section */}
                {groupedBatches.critical.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-red-600" />
                      <h2 className="text-lg font-semibold text-gray-900">Critical - Expiring in 7 Days or Less</h2>
                      <Badge className="bg-red-100 text-red-700 border-red-200">
                        {groupedBatches.critical.length}
                      </Badge>
                    </div>
                    {viewMode === 'grid' ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {groupedBatches.critical.map((batch) => (
                          <BatchCard
                            key={batch.id}
                            batch={batch}
                            onView={handleViewBatch}
                            onEdit={handleEditBatch}
                          />
                        ))}
                      </div>
                    ) : (
                      <Card className="factory-light-card border-red-200">
                        <CardContent className="p-0">
                          <div className="overflow-x-auto">
                            <Table>
                              <TableHeader>
                                <TableRow className="border-gray-200 bg-red-50">
                                  <TableHead className="text-gray-700 font-semibold">Batch Number</TableHead>
                                  <TableHead className="text-gray-700 font-semibold">Product</TableHead>
                                  <TableHead className="text-gray-700 font-semibold">Warehouse/Zone</TableHead>
                                  <TableHead className="text-gray-700 font-semibold">Available</TableHead>
                                  <TableHead className="text-gray-700 font-semibold">Expiry Date</TableHead>
                                  <TableHead className="text-gray-700 font-semibold">Days Left</TableHead>
                                  <TableHead className="text-gray-700 font-semibold">Actions</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {groupedBatches.critical.map((batch) => {
                                  const days = getDaysToExpiry(batch.expiryDate)
                                  return (
                                    <TableRow key={batch.id} className="border-gray-200 hover:bg-red-50">
                                      <TableCell className="font-medium text-gray-900 font-mono">
                                        {batch.batchNumber}
                                      </TableCell>
                                      <TableCell>
                                        <p className="font-medium text-gray-900">{batch.product?.name}</p>
                                      </TableCell>
                                      <TableCell>
                                        <div className="flex items-center gap-1 text-sm">
                                          <MapPin className="h-3 w-3 text-gray-400" />
                                          <span className="text-gray-600">{batch.warehouse?.name}</span>
                                        </div>
                                      </TableCell>
                                      <TableCell className="text-green-600 font-semibold">
                                        {batch.availableQuantity.toLocaleString()}
                                      </TableCell>
                                      <TableCell>
                                        <span className="text-sm text-gray-600">
                                          {format(new Date(batch.expiryDate), 'MMM dd, yyyy')}
                                        </span>
                                      </TableCell>
                                      <TableCell>
                                        <span className="text-red-600 font-semibold">{days} days</span>
                                      </TableCell>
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
                  </div>
                )}
                
                {/* Warning Section */}
                {groupedBatches.warning.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-orange-600" />
                      <h2 className="text-lg font-semibold text-gray-900">Warning - Expiring in 8-30 Days</h2>
                      <Badge className="bg-orange-100 text-orange-700 border-orange-200">
                        {groupedBatches.warning.length}
                      </Badge>
                    </div>
                    {viewMode === 'grid' ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {groupedBatches.warning.map((batch) => (
                          <BatchCard
                            key={batch.id}
                            batch={batch}
                            onView={handleViewBatch}
                            onEdit={handleEditBatch}
                          />
                        ))}
                      </div>
                    ) : (
                      <Card className="factory-light-card border-orange-200">
                        <CardContent className="p-0">
                          <div className="overflow-x-auto">
                            <Table>
                              <TableHeader>
                                <TableRow className="border-gray-200 bg-orange-50">
                                  <TableHead className="text-gray-700 font-semibold">Batch Number</TableHead>
                                  <TableHead className="text-gray-700 font-semibold">Product</TableHead>
                                  <TableHead className="text-gray-700 font-semibold">Warehouse/Zone</TableHead>
                                  <TableHead className="text-gray-700 font-semibold">Available</TableHead>
                                  <TableHead className="text-gray-700 font-semibold">Expiry Date</TableHead>
                                  <TableHead className="text-gray-700 font-semibold">Days Left</TableHead>
                                  <TableHead className="text-gray-700 font-semibold">Actions</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {groupedBatches.warning.map((batch) => {
                                  const days = getDaysToExpiry(batch.expiryDate)
                                  return (
                                    <TableRow key={batch.id} className="border-gray-200 hover:bg-orange-50">
                                      <TableCell className="font-medium text-gray-900 font-mono">
                                        {batch.batchNumber}
                                      </TableCell>
                                      <TableCell>
                                        <p className="font-medium text-gray-900">{batch.product?.name}</p>
                                      </TableCell>
                                      <TableCell>
                                        <div className="flex items-center gap-1 text-sm">
                                          <MapPin className="h-3 w-3 text-gray-400" />
                                          <span className="text-gray-600">{batch.warehouse?.name}</span>
                                        </div>
                                      </TableCell>
                                      <TableCell className="text-green-600 font-semibold">
                                        {batch.availableQuantity.toLocaleString()}
                                      </TableCell>
                                      <TableCell>
                                        <span className="text-sm text-gray-600">
                                          {format(new Date(batch.expiryDate), 'MMM dd, yyyy')}
                                        </span>
                                      </TableCell>
                                      <TableCell>
                                        <span className="text-orange-600 font-semibold">{days} days</span>
                                      </TableCell>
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
                  </div>
                )}
                
                {/* Normal Section */}
                {groupedBatches.normal.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-5 w-5 text-yellow-600" />
                      <h2 className="text-lg font-semibold text-gray-900">Normal - Expiring in 31-{daysFilter} Days</h2>
                      <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200">
                        {groupedBatches.normal.length}
                      </Badge>
                    </div>
                    {viewMode === 'grid' ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {groupedBatches.normal.map((batch) => (
                          <BatchCard
                            key={batch.id}
                            batch={batch}
                            onView={handleViewBatch}
                            onEdit={handleEditBatch}
                          />
                        ))}
                      </div>
                    ) : (
                      <Card className="factory-light-card border-yellow-200">
                        <CardContent className="p-0">
                          <div className="overflow-x-auto">
                            <Table>
                              <TableHeader>
                                <TableRow className="border-gray-200 bg-yellow-50">
                                  <TableHead className="text-gray-700 font-semibold">Batch Number</TableHead>
                                  <TableHead className="text-gray-700 font-semibold">Product</TableHead>
                                  <TableHead className="text-gray-700 font-semibold">Warehouse/Zone</TableHead>
                                  <TableHead className="text-gray-700 font-semibold">Available</TableHead>
                                  <TableHead className="text-gray-700 font-semibold">Expiry Date</TableHead>
                                  <TableHead className="text-gray-700 font-semibold">Days Left</TableHead>
                                  <TableHead className="text-gray-700 font-semibold">Actions</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {groupedBatches.normal.map((batch) => {
                                  const days = getDaysToExpiry(batch.expiryDate)
                                  return (
                                    <TableRow key={batch.id} className="border-gray-200 hover:bg-yellow-50">
                                      <TableCell className="font-medium text-gray-900 font-mono">
                                        {batch.batchNumber}
                                      </TableCell>
                                      <TableCell>
                                        <p className="font-medium text-gray-900">{batch.product?.name}</p>
                                      </TableCell>
                                      <TableCell>
                                        <div className="flex items-center gap-1 text-sm">
                                          <MapPin className="h-3 w-3 text-gray-400" />
                                          <span className="text-gray-600">{batch.warehouse?.name}</span>
                                        </div>
                                      </TableCell>
                                      <TableCell className="text-green-600 font-semibold">
                                        {batch.availableQuantity.toLocaleString()}
                                      </TableCell>
                                      <TableCell>
                                        <span className="text-sm text-gray-600">
                                          {format(new Date(batch.expiryDate), 'MMM dd, yyyy')}
                                        </span>
                                      </TableCell>
                                      <TableCell>
                                        <span className="text-yellow-600 font-semibold">{days} days</span>
                                      </TableCell>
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
    </ProtectedRoute>
  )
}

