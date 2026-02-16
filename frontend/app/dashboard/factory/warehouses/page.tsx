'use client'

import { useState, useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import {
  useWarehouses,
  type Warehouse,
  type WarehouseFilters,
} from '@/hooks/useWarehouses'
import { apiClient } from '@/lib/api-client'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { PermissionGuard } from '@/components/auth/PermissionGuard'
import {
  CreateWarehouseModal,
  DeleteWarehouseModal,
  AssignManagerModal,
  WarehouseCard,
} from '@/components/factory/warehouses'
import { Plus, Search, Warehouse as WarehouseIcon, RefreshCw, X, Loader2, Grid3x3, List, LayoutGrid } from 'lucide-react'

// Custom hook for debounced search
function useDebounce(value: string, delay: number) {
  const [debouncedValue, setDebouncedValue] = useState(value)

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

interface Location {
  id: string
  name: string
}

interface User {
  id: string
  name: string
  email: string
}

export default function WarehousesPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const queryClient = useQueryClient()
  
  // Read type from URL query parameter
  const typeFromUrl = searchParams.get('type')
  const initialType = typeFromUrl === 'STORAGE' || typeFromUrl === 'DISPATCH' ? typeFromUrl : 'all'
  
  const [search, setSearch] = useState('')
  const [warehouseTypeFilter, setWarehouseTypeFilter] = useState<string>(initialType)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [isActiveFilter, setIsActiveFilter] = useState<string>('active')
  const [currentPage, setCurrentPage] = useState(1)
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid')
  
  // Update filter when URL changes
  useEffect(() => {
    const typeFromUrl = searchParams.get('type')
    if (typeFromUrl === 'STORAGE' || typeFromUrl === 'DISPATCH') {
      setWarehouseTypeFilter(typeFromUrl)
    } else if (!typeFromUrl) {
      setWarehouseTypeFilter('all')
    }
  }, [searchParams])
  
  // Modal states
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [isAssignManagerOpen, setIsAssignManagerOpen] = useState(false)
  const [editingWarehouse, setEditingWarehouse] = useState<Warehouse | null>(null)
  const [warehouseToDelete, setWarehouseToDelete] = useState<Warehouse | null>(null)
  const [warehouseForManager, setWarehouseForManager] = useState<Warehouse | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const debouncedSearch = useDebounce(search, 300)

  // Build filters
  const filters: WarehouseFilters = {
    page: currentPage,
    limit: 20,
    search: debouncedSearch || undefined,
    warehouseType: warehouseTypeFilter !== 'all' ? (warehouseTypeFilter as 'STORAGE' | 'DISPATCH') : undefined,
    status: statusFilter !== 'all' ? (statusFilter as any) : undefined,
    isActive: isActiveFilter === 'active' ? true : isActiveFilter === 'inactive' ? false : undefined,
  }

  // Fetch warehouses
  const { data: warehousesData, isLoading } = useWarehouses(filters)
  const warehouses = warehousesData?.data || []
  const totalPages = warehousesData?.meta?.totalPages || 1

  // Fetch locations for dropdown
  const { data: locationsData } = useQuery({
    queryKey: ['locations'],
    queryFn: async () => {
      const response = await apiClient.get('/locations')
      const responseData = response.data
      // Handle wrapped response from ResponseInterceptor
      if (responseData && typeof responseData === 'object' && 'data' in responseData && !Array.isArray(responseData.data)) {
        return responseData.data
      }
      return responseData
    },
  })
  // Handle wrapped response for locations
  const locations: Location[] = Array.isArray(locationsData?.data) 
    ? locationsData.data 
    : Array.isArray(locationsData?.data?.data)
    ? locationsData.data.data
    : Array.isArray(locationsData)
    ? locationsData
    : []

  // Fetch users for manager dropdown
  const { data: usersData } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const response = await apiClient.get('/users?limit=100')
      const responseData = response.data
      // Handle wrapped response from ResponseInterceptor
      if (responseData && typeof responseData === 'object' && 'data' in responseData && !Array.isArray(responseData.data)) {
        return responseData.data
      }
      return responseData
    },
  })
  // Handle wrapped response: { success, message, data: { data: [...], meta: {...} } }
  // Or direct response: { data: [...], meta: {...} }
  const users: User[] = Array.isArray(usersData?.data) 
    ? usersData.data 
    : Array.isArray(usersData?.data?.data)
    ? usersData.data.data
    : Array.isArray(usersData)
    ? usersData
    : []

  const handleEdit = (warehouse: Warehouse) => {
    setEditingWarehouse(warehouse)
    setIsEditOpen(true)
  }

  const handleDelete = (warehouse: Warehouse) => {
    setWarehouseToDelete(warehouse)
    setIsDeleteOpen(true)
  }

  const handleAssignManager = (warehouse: Warehouse) => {
    setWarehouseForManager(warehouse)
    setIsAssignManagerOpen(true)
  }

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await queryClient.invalidateQueries({ queryKey: ['warehouses'] })
    setTimeout(() => setIsRefreshing(false), 1000)
  }

  const clearFilters = () => {
    setSearch('')
    setWarehouseTypeFilter('all')
    setStatusFilter('all')
    setIsActiveFilter('active')
    setCurrentPage(1)
  }

  const getCapacityPercentage = (warehouse: Warehouse) => {
    if (warehouse.totalCapacity === 0) return 0
    return Math.round((warehouse.usedCapacity / warehouse.totalCapacity) * 100)
  }

  const getCapacityColor = (percentage: number) => {
    if (percentage >= 95) return 'text-red-500'
    if (percentage >= 85) return 'text-orange-500'
    if (percentage >= 70) return 'text-yellow-500'
    return 'text-green-500'
  }

  if (isLoading) {
    return (
      <div className="factory-section">
        <div className="factory-page-container">
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-green-600" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <ProtectedRoute requiredPermission="warehouses.view">
      <div className="factory-section">
        <div className="factory-page-container">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                  <WarehouseIcon className="h-8 w-8 text-green-600" />
                  {warehouseTypeFilter === 'STORAGE' ? 'Storage Warehouses' : 
                   warehouseTypeFilter === 'DISPATCH' ? 'Dispatch Warehouses' : 
                   'Warehouses'}
                </h1>
                <p className="text-gray-600 mt-1">
                  {warehouseTypeFilter === 'STORAGE' ? 'Manage storage warehouses for inventory' : 
                   warehouseTypeFilter === 'DISPATCH' ? 'Manage dispatch warehouses for shipping' : 
                   'Manage storage and dispatch warehouses'}
                </p>
              </div>
              <PermissionGuard requiredPermission="warehouses.create">
                <Button 
                  onClick={() => setIsCreateOpen(true)}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Warehouse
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
                        placeholder="Search warehouses by name or code..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-10 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
                      />
                    </div>
                  </div>
                  <Select value={warehouseTypeFilter} onValueChange={setWarehouseTypeFilter}>
                    <SelectTrigger className="w-full lg:w-48 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500">
                      <SelectValue placeholder="Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="STORAGE">Storage</SelectItem>
                      <SelectItem value="DISPATCH">Dispatch</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-full lg:w-48 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="ACTIVE">Active</SelectItem>
                      <SelectItem value="INACTIVE">Inactive</SelectItem>
                      <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                      <SelectItem value="FULL">Full</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={isActiveFilter} onValueChange={setIsActiveFilter}>
                    <SelectTrigger className="w-full lg:w-48 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500">
                      <SelectValue placeholder="Active" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="active">Active Only</SelectItem>
                      <SelectItem value="inactive">Inactive Only</SelectItem>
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
                    {(search || warehouseTypeFilter !== 'all' || statusFilter !== 'all' || isActiveFilter !== 'active') && (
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

            {/* View Toggle and Results Count */}
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">
                Showing {warehouses.length} warehouse{warehouses.length !== 1 ? 's' : ''}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant={viewMode === 'grid' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('grid')}
                  className={viewMode === 'grid' 
                    ? 'bg-green-600 hover:bg-green-700 text-white' 
                    : 'border-gray-300 text-gray-700 hover:bg-gray-50'}
                >
                  <Grid3x3 className="h-4 w-4 mr-2" />
                  Grid
                </Button>
                <Button
                  variant={viewMode === 'table' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('table')}
                  className={viewMode === 'table' 
                    ? 'bg-green-600 hover:bg-green-700 text-white' 
                    : 'border-gray-300 text-gray-700 hover:bg-gray-50'}
                >
                  <List className="h-4 w-4 mr-2" />
                  Table
                </Button>
              </div>
            </div>

            {/* Warehouses Grid View */}
            {viewMode === 'grid' && warehouses.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {warehouses.map((warehouse: Warehouse) => (
                  <WarehouseCard
                    key={warehouse.id}
                    warehouse={warehouse}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    onAssignManager={handleAssignManager}
                  />
                ))}
              </div>
            )}

            {/* Warehouses Table View */}
            {viewMode === 'table' && warehouses.length > 0 && (
              <Card className="bg-white border border-gray-200 shadow-sm">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-gray-200 bg-gray-50">
                        <TableHead className="text-gray-700 font-semibold">Name</TableHead>
                        <TableHead className="text-gray-700 font-semibold">Code</TableHead>
                        <TableHead className="text-gray-700 font-semibold">Type</TableHead>
                        <TableHead className="text-gray-700 font-semibold">Location</TableHead>
                        <TableHead className="text-gray-700 font-semibold">Status</TableHead>
                        <TableHead className="text-gray-700 font-semibold">Capacity</TableHead>
                        <TableHead className="text-gray-700 font-semibold">Manager</TableHead>
                        <TableHead className="text-right text-gray-700 font-semibold">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {warehouses.map((warehouse: Warehouse) => {
                        const capacityPercentage = getCapacityPercentage(warehouse)
                        return (
                          <TableRow key={warehouse.id} className="border-gray-200 hover:bg-gray-50">
                            <TableCell className="font-medium text-gray-900">{warehouse.name}</TableCell>
                            <TableCell className="text-gray-600 font-mono text-sm">{warehouse.code}</TableCell>
                            <TableCell>
                              <Badge 
                                className="bg-green-100 text-green-700 border-green-200"
                              >
                                {warehouse.warehouseType}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-gray-600">{warehouse.location?.name || 'N/A'}</TableCell>
                            <TableCell>
                              {warehouse.status === 'ACTIVE' ? (
                                <Badge className="bg-green-100 text-green-700 border-green-200">{warehouse.status}</Badge>
                              ) : warehouse.status === 'INACTIVE' ? (
                                <Badge className="bg-gray-100 text-gray-700 border-gray-200">{warehouse.status}</Badge>
                              ) : warehouse.status === 'MAINTENANCE' ? (
                                <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200">{warehouse.status}</Badge>
                              ) : (
                                <Badge className="bg-red-100 text-red-700 border-red-200">{warehouse.status}</Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2 min-w-[150px]">
                                <div className="flex-1">
                                  <div className="flex justify-between text-xs mb-1">
                                    <span className={`font-semibold ${getCapacityColor(capacityPercentage)}`}>
                                      {capacityPercentage}%
                                    </span>
                                    <span className="text-gray-500">
                                      {warehouse.usedCapacity.toFixed(1)} / {warehouse.totalCapacity.toFixed(1)}
                                    </span>
                                  </div>
                                  <div className="w-full bg-gray-200 rounded-full h-2">
                                    <div
                                      className={`h-2 rounded-full transition-all ${
                                        capacityPercentage >= 95 ? 'bg-red-500' :
                                        capacityPercentage >= 85 ? 'bg-orange-500' :
                                        capacityPercentage >= 70 ? 'bg-yellow-500' :
                                        'bg-green-500'
                                      }`}
                                      style={{ width: `${Math.min(capacityPercentage, 100)}%` }}
                                    />
                                  </div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-gray-600">
                              {warehouse.manager?.name || (
                                <span className="text-gray-400 italic">Unassigned</span>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1">
                                <PermissionGuard requiredPermission="warehouses.view">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 hover:bg-gray-100"
                                    onClick={() => router.push(`/dashboard/factory/warehouses/${warehouse.id}`)}
                                    title="View Details"
                                  >
                                    <LayoutGrid className="h-4 w-4 text-gray-600" />
                                  </Button>
                                </PermissionGuard>
                                <PermissionGuard requiredPermission="warehouses.update">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 hover:bg-green-50"
                                    onClick={() => handleEdit(warehouse)}
                                    title="Edit Warehouse"
                                  >
                                    <span className="text-green-600 text-sm">✏️</span>
                                  </Button>
                                </PermissionGuard>
                                <PermissionGuard requiredPermission="warehouses.delete">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 hover:bg-red-50"
                                    onClick={() => handleDelete(warehouse)}
                                    title="Delete Warehouse"
                                  >
                                    <span className="text-red-600 text-sm">🗑️</span>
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
              </Card>
            )}

            {/* Empty State */}
            {warehouses.length === 0 && (
              <Card className="bg-white border border-gray-200 shadow-sm">
                <CardContent className="text-center py-16">
                  <WarehouseIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-900 font-semibold text-lg mb-2">No warehouses found</p>
                  <p className="text-sm text-gray-500 mb-6">
                    {search || warehouseTypeFilter !== 'all' || statusFilter !== 'all'
                      ? 'Try adjusting your search or filters'
                      : 'Get started by adding your first warehouse'
                    }
                  </p>
                  {(!search && warehouseTypeFilter === 'all' && statusFilter === 'all') && (
                    <PermissionGuard requiredPermission="warehouses.create">
                      <Button 
                        onClick={() => setIsCreateOpen(true)}
                        className="bg-green-600 hover:bg-green-700 text-white"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Your First Warehouse
                      </Button>
                    </PermissionGuard>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-4">
                <Button
                  variant="outline"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  Previous
                </Button>
                <span className="text-sm text-gray-600 font-medium">
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  Next
                </Button>
              </div>
            )}

            {/* Modals */}
            <CreateWarehouseModal
              isOpen={isCreateOpen}
              onClose={() => {
                setIsCreateOpen(false)
                setEditingWarehouse(null)
              }}
              warehouse={null}
              locations={locations}
              users={users}
            />

            <CreateWarehouseModal
              isOpen={isEditOpen}
              onClose={() => {
                setIsEditOpen(false)
                setEditingWarehouse(null)
              }}
              warehouse={editingWarehouse}
              locations={locations}
              users={users}
            />

            <DeleteWarehouseModal
              isOpen={isDeleteOpen}
              onClose={() => {
                setIsDeleteOpen(false)
                setWarehouseToDelete(null)
              }}
              warehouse={warehouseToDelete}
            />

            <AssignManagerModal
              isOpen={isAssignManagerOpen}
              onClose={() => {
                setIsAssignManagerOpen(false)
                setWarehouseForManager(null)
              }}
              warehouse={warehouseForManager}
              users={users}
            />
          </div>
        </div>
      </div>
    </ProtectedRoute>
  )
}
