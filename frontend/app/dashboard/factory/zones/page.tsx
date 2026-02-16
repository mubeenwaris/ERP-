'use client'

import { useState, useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { useWarehouses } from '@/hooks/useWarehouses'
import { apiClient } from '@/lib/api-client'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { PermissionGuard } from '@/components/auth/PermissionGuard'
import { Search, MapPin, RefreshCw, X, Loader2, Grid3x3, List, Eye, Warehouse, Plus, Edit, Trash2 } from 'lucide-react'
import { ZoneCard, CreateZoneModal, DeleteZoneModal } from '@/components/factory/zones'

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

interface Zone {
  id: string
  name: string
  code: string
  zoneType: 'RAW_MATERIALS' | 'PACKAGING' | 'FINISHED_GOODS' | 'QUARANTINE' | 'REJECTED' | 'TEMPORARY'
  description?: string
  totalCapacity: number
  usedCapacity: number
  availableCapacity: number
  isActive: boolean
  temperature?: number
  humidity?: number
  notes?: string
  warehouse?: {
    id: string
    name: string
    code: string
  }
  _count?: {
    stockBalances: number
  }
}

export default function ZonesPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [zoneTypeFilter, setZoneTypeFilter] = useState<string>('all')
  const [warehouseFilter, setWarehouseFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table')
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [allZones, setAllZones] = useState<Zone[]>([])
  const [isLoadingZones, setIsLoadingZones] = useState(false)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [editingZone, setEditingZone] = useState<Zone | null>(null)
  const [zoneToDelete, setZoneToDelete] = useState<Zone | null>(null)
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>('')

  const debouncedSearch = useDebounce(search, 300)

  // Fetch all warehouses
  const { data: warehousesData, isLoading: warehousesLoading } = useWarehouses({ limit: 1000 })
  const warehouses = warehousesData?.data || []

  // #region agent log
  useEffect(() => {
    if (typeof window !== 'undefined' && warehouses.length > 0) {
      fetch('http://127.0.0.1:7242/ingest/56a9e1c9-01c1-40be-a4cd-798dd9e71b5f',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'zones/page.tsx:81',message:'Warehouses loaded for zones page',data:{warehousesCount:warehouses.length,warehouses:warehouses.map((w:any)=>({id:w.id,name:w.name})),warehousesDataKeys:warehousesData?Object.keys(warehousesData):null},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'V'})}).catch(()=>{});
    }
  }, [warehouses, warehousesData]);
  // #endregion

  // Fetch all zones from all warehouses
  useEffect(() => {
    const fetchAllZones = async () => {
      setIsLoadingZones(true)
      try {
        // Check if we should use dummy data
        const USE_DUMMY_DATA = process.env.NEXT_PUBLIC_USE_DUMMY_DATA === 'true' // This should match the flag in useWarehouses.ts
        
        // #region agent log
        if (typeof window !== 'undefined') {
          fetch('http://127.0.0.1:7242/ingest/56a9e1c9-01c1-40be-a4cd-798dd9e71b5f',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'zones/page.tsx:90',message:'Starting zones fetch',data:{USE_DUMMY_DATA,warehousesCount:warehouses.length,warehouseIds:warehouses.map((w:any)=>w.id)},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'W'})}).catch(()=>{});
        }
        // #endregion
        
        if (USE_DUMMY_DATA) {
          // Use dummy data - get all zones at once
          await new Promise(resolve => setTimeout(resolve, 200)) // Simulate delay
          
          const { getAllDummyZones } = await import('@/data/dummy/factory/warehouses')
          const { getDummyDataStore } = await import('@/hooks/useWarehouses')
          
          // Get current state from dummyDataStore (includes dynamically created/modified zones)
          const store = getDummyDataStore()
          // #region agent log
          if (typeof window !== 'undefined') {
            fetch('http://127.0.0.1:7242/ingest/56a9e1c9-01c1-40be-a4cd-798dd9e71b5f',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'zones/page.tsx:100',message:'Dummy store retrieved',data:{storeZonesSize:store.zones.size,storeZonesKeys:Array.from(store.zones.keys()),warehousesCount:warehouses.length},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'X'})}).catch(()=>{});
          }
          // #endregion
          
          // Pass current warehouses list and zones map to include all zones
          const allZonesData = getAllDummyZones(warehouses, store.zones)
          
          // #region agent log
          if (typeof window !== 'undefined') {
            fetch('http://127.0.0.1:7242/ingest/56a9e1c9-01c1-40be-a4cd-798dd9e71b5f',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'zones/page.tsx:105',message:'Dummy zones retrieved',data:{allZonesDataCount:allZonesData.length,allZonesData:allZonesData.map((z:any)=>({id:z.id,name:z.name,warehouseId:z.warehouse?.id}))},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'Y'})}).catch(()=>{});
          }
          // #endregion
          
          setAllZones(allZonesData)
        } else {
          // Use API calls
          const zonesPromises = warehouses.map(async (warehouse: any) => {
            try {
              const response = await apiClient.get(`/warehouses/${warehouse.id}/zones`)
              // #region agent log
              if (typeof window !== 'undefined') {
                fetch('http://127.0.0.1:7242/ingest/56a9e1c9-01c1-40be-a4cd-798dd9e71b5f',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'zones/page.tsx:112',message:'API zones response for warehouse',data:{warehouseId:warehouse.id,responseData:response.data,responseDataType:typeof response.data,isArray:Array.isArray(response.data),hasData:'data' in (response.data||{}),responseDataKeys:response.data?Object.keys(response.data):null},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'Z'})}).catch(()=>{});
              }
              // #endregion
              
              // Handle wrapped response
              let zones = []
              if (Array.isArray(response.data)) {
                zones = response.data
              } else if (response.data?.data && Array.isArray(response.data.data)) {
                zones = response.data.data
              } else if (response.data?.data?.data && Array.isArray(response.data.data.data)) {
                zones = response.data.data.data
              }
              
              const zonesWithWarehouse = zones.map((zone: any) => ({
                ...zone,
                warehouse: {
                  id: warehouse.id,
                  name: warehouse.name,
                  code: warehouse.code,
                },
              }))
              
              // #region agent log
              if (typeof window !== 'undefined') {
                fetch('http://127.0.0.1:7242/ingest/56a9e1c9-01c1-40be-a4cd-798dd9e71b5f',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'zones/page.tsx:130',message:'Zones processed for warehouse',data:{warehouseId:warehouse.id,zonesCount:zonesWithWarehouse.length,zones:zonesWithWarehouse.map((z:any)=>({id:z.id,name:z.name}))},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'AA'})}).catch(()=>{});
              }
              // #endregion
              
              return zonesWithWarehouse
            } catch (error) {
              // #region agent log
              if (typeof window !== 'undefined') {
                fetch('http://127.0.0.1:7242/ingest/56a9e1c9-01c1-40be-a4cd-798dd9e71b5f',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'zones/page.tsx:137',message:'Error fetching zones for warehouse',data:{warehouseId:warehouse.id,error:error instanceof Error?error.message:String(error)},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'AB'})}).catch(()=>{});
              }
              // #endregion
              return []
            }
          })
          const zonesArrays = await Promise.all(zonesPromises)
          const flatZones = zonesArrays.flat()
          
          // #region agent log
          if (typeof window !== 'undefined') {
            fetch('http://127.0.0.1:7242/ingest/56a9e1c9-01c1-40be-a4cd-798dd9e71b5f',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'zones/page.tsx:145',message:'All API zones collected',data:{flatZonesCount:flatZones.length,flatZones:flatZones.map((z:any)=>({id:z.id,name:z.name,warehouseId:z.warehouse?.id}))},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'AC'})}).catch(()=>{});
          }
          // #endregion
          
          setAllZones(flatZones)
        }
      } catch (error) {
        console.error('Error fetching zones:', error)
        // #region agent log
        if (typeof window !== 'undefined') {
          fetch('http://127.0.0.1:7242/ingest/56a9e1c9-01c1-40be-a4cd-798dd9e71b5f',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'zones/page.tsx:152',message:'Error in fetchAllZones',data:{error:error instanceof Error?error.message:String(error)},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'AD'})}).catch(()=>{});
        }
        // #endregion
      } finally {
        setIsLoadingZones(false)
      }
    }

    if (warehouses.length > 0) {
      fetchAllZones()
    }
  }, [warehouses])

  // #region agent log
  useEffect(() => {
    if (typeof window !== 'undefined') {
      fetch('http://127.0.0.1:7242/ingest/56a9e1c9-01c1-40be-a4cd-798dd9e71b5f',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'zones/page.tsx:195',message:'allZones state updated',data:{allZonesCount:allZones.length,allZones:allZones.map((z:any)=>({id:z.id,name:z.name,warehouseId:z.warehouse?.id})),isLoadingZones},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'AE'})}).catch(()=>{});
    }
  }, [allZones, isLoadingZones]);
  // #endregion

  // Filter zones
  const filteredZones = allZones.filter((zone) => {
    const matchesSearch = !debouncedSearch || 
      zone.name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      zone.code.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      zone.warehouse?.name.toLowerCase().includes(debouncedSearch.toLowerCase())

    const matchesType = zoneTypeFilter === 'all' || zone.zoneType === zoneTypeFilter
    const matchesWarehouse = warehouseFilter === 'all' || zone.warehouse?.id === warehouseFilter
    const matchesStatus = statusFilter === 'all' || 
      (statusFilter === 'active' && zone.isActive) ||
      (statusFilter === 'inactive' && !zone.isActive)

    return matchesSearch && matchesType && matchesWarehouse && matchesStatus
  })

  // #region agent log
  useEffect(() => {
    if (typeof window !== 'undefined') {
      fetch('http://127.0.0.1:7242/ingest/56a9e1c9-01c1-40be-a4cd-798dd9e71b5f',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'zones/page.tsx:200',message:'Filtered zones calculated',data:{filteredZonesCount:filteredZones.length,allZonesCount:allZones.length,search:debouncedSearch,zoneTypeFilter,warehouseFilter,statusFilter,filteredZones:filteredZones.map((z:any)=>({id:z.id,name:z.name}))},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'AF'})}).catch(()=>{});
    }
  }, [filteredZones, allZones, debouncedSearch, zoneTypeFilter, warehouseFilter, statusFilter]);
  // #endregion

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await queryClient.invalidateQueries({ queryKey: ['warehouses'] })
    // Trigger zones refetch by updating warehouses dependency
    // The useEffect will automatically refetch zones when warehouses change
    await queryClient.refetchQueries({ queryKey: ['warehouses'] })
    setTimeout(() => setIsRefreshing(false), 1000)
  }

  const clearFilters = () => {
    setSearch('')
    setZoneTypeFilter('all')
    setWarehouseFilter('all')
    setStatusFilter('all')
  }

  const getZoneTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      RAW_MATERIALS: 'bg-green-100 text-green-700 border-green-200',
      PACKAGING: 'bg-blue-100 text-blue-700 border-blue-200',
      FINISHED_GOODS: 'bg-purple-100 text-purple-700 border-purple-200',
      QUARANTINE: 'bg-yellow-100 text-yellow-700 border-yellow-200',
      REJECTED: 'bg-red-100 text-red-700 border-red-200',
      TEMPORARY: 'bg-gray-100 text-gray-700 border-gray-200',
    }
    return colors[type] || 'bg-gray-100 text-gray-700 border-gray-200'
  }

  const getCapacityPercentage = (zone: Zone) => {
    if (zone.totalCapacity === 0) return 0
    return Math.round((zone.usedCapacity / zone.totalCapacity) * 100)
  }

  const getCapacityColor = (percentage: number) => {
    if (percentage >= 95) return 'bg-red-500'
    if (percentage >= 85) return 'bg-orange-500'
    if (percentage >= 70) return 'bg-yellow-500'
    return 'bg-green-500'
  }

  const isLoading = warehousesLoading || isLoadingZones

  if (isLoading) {
    return (
      <ProtectedRoute requiredPermission="warehouses.view">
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
    <ProtectedRoute requiredPermission="warehouses.view">
      <div className="factory-section">
        <div className="factory-page-container">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                  <MapPin className="h-8 w-8 text-green-600" />
                  Zones Management
                </h1>
                <p className="text-gray-600 mt-1">Manage all zones across all warehouses</p>
              </div>
              <PermissionGuard requiredPermission="warehouses.update">
                <Button
                  onClick={() => {
                    if (warehouses.length === 1) {
                      setSelectedWarehouseId(warehouses[0].id)
                      setIsCreateOpen(true)
                    } else if (warehouses.length > 1) {
                      // If multiple warehouses, use the first one for now
                      // User can see which warehouse in the modal
                      setSelectedWarehouseId(warehouses[0].id)
                      setIsCreateOpen(true)
                    }
                  }}
                  className="bg-green-600 hover:bg-green-700 text-white"
                  disabled={warehouses.length === 0}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create Zone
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
                        placeholder="Search zones by name, code, or warehouse..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-10 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
                      />
                    </div>
                  </div>
                  <Select value={zoneTypeFilter} onValueChange={setZoneTypeFilter}>
                    <SelectTrigger className="w-full lg:w-48 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500">
                      <SelectValue placeholder="Zone Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="RAW_MATERIALS">Raw Materials</SelectItem>
                      <SelectItem value="PACKAGING">Packaging</SelectItem>
                      <SelectItem value="FINISHED_GOODS">Finished Goods</SelectItem>
                      <SelectItem value="QUARANTINE">Quarantine</SelectItem>
                      <SelectItem value="REJECTED">Rejected</SelectItem>
                      <SelectItem value="TEMPORARY">Temporary</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={warehouseFilter} onValueChange={setWarehouseFilter}>
                    <SelectTrigger className="w-full lg:w-48 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500">
                      <SelectValue placeholder="Warehouse" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Warehouses</SelectItem>
                      {warehouses.map((warehouse: any) => (
                        <SelectItem key={warehouse.id} value={warehouse.id}>
                          {warehouse.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-full lg:w-48 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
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
                    {(search || zoneTypeFilter !== 'all' || warehouseFilter !== 'all' || statusFilter !== 'all') && (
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
                Showing {filteredZones.length} zone{filteredZones.length !== 1 ? 's' : ''}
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

            {/* Zones Grid View */}
            {viewMode === 'grid' && filteredZones.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredZones.map((zone) => (
                  <ZoneCard
                    key={zone.id}
                    zone={zone as any}
                    warehouseName={zone.warehouse?.name}
                    onEdit={() => {
                      setEditingZone(zone)
                      setSelectedWarehouseId(zone.warehouse?.id || '')
                      setIsEditOpen(true)
                    }}
                    onDelete={() => {
                      setZoneToDelete(zone)
                      setSelectedWarehouseId(zone.warehouse?.id || '')
                      setIsDeleteOpen(true)
                    }}
                  />
                ))}
              </div>
            )}

            {/* Zones Table View */}
            {viewMode === 'table' && filteredZones.length > 0 && (
              <Card className="bg-white border border-gray-200 shadow-sm">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-gray-200 bg-gray-50">
                        <TableHead className="text-gray-700 font-semibold">Zone Name</TableHead>
                        <TableHead className="text-gray-700 font-semibold">Code</TableHead>
                        <TableHead className="text-gray-700 font-semibold">Type</TableHead>
                        <TableHead className="text-gray-700 font-semibold">Warehouse</TableHead>
                        <TableHead className="text-gray-700 font-semibold">Capacity</TableHead>
                        <TableHead className="text-gray-700 font-semibold">Status</TableHead>
                        <TableHead className="text-gray-700 font-semibold">Products</TableHead>
                        <TableHead className="text-right text-gray-700 font-semibold">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredZones.map((zone) => {
                        const capacityPercentage = getCapacityPercentage(zone)
                        return (
                          <TableRow key={zone.id} className="border-gray-200 hover:bg-gray-50">
                            <TableCell className="font-medium text-gray-900">{zone.name}</TableCell>
                            <TableCell className="text-gray-600 font-mono text-sm">{zone.code}</TableCell>
                            <TableCell>
                              <Badge className={getZoneTypeColor(zone.zoneType)}>
                                {zone.zoneType.replace('_', ' ')}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Warehouse className="h-4 w-4 text-gray-400" />
                                <span className="text-gray-600">{zone.warehouse?.name || 'N/A'}</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2 min-w-[150px]">
                                <div className="flex-1">
                                  <div className="flex justify-between text-xs mb-1">
                                    <span className={`font-semibold ${getCapacityColor(capacityPercentage).replace('bg-', 'text-')}`}>
                                      {capacityPercentage}%
                                    </span>
                                    <span className="text-gray-500">
                                      {zone.usedCapacity.toFixed(1)} / {zone.totalCapacity.toFixed(1)}
                                    </span>
                                  </div>
                                  <div className="w-full bg-gray-200 rounded-full h-2">
                                    <div
                                      className={`h-2 rounded-full transition-all ${getCapacityColor(capacityPercentage)}`}
                                      style={{ width: `${Math.min(capacityPercentage, 100)}%` }}
                                    />
                                  </div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              {zone.isActive ? (
                                <Badge className="bg-green-100 text-green-700 border-green-200">Active</Badge>
                              ) : (
                                <Badge className="bg-gray-100 text-gray-700 border-gray-200">Inactive</Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-gray-600">
                              {zone._count?.stockBalances || 0}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0 hover:bg-green-50"
                                  onClick={() => router.push(`/dashboard/factory/warehouses/${zone.warehouse?.id}/zones`)}
                                  title="View Zone Details"
                                >
                                  <Eye className="h-4 w-4 text-gray-600" />
                                </Button>
                                <PermissionGuard requiredPermission="warehouses.update">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 hover:bg-gray-50"
                                    onClick={() => {
                                      setEditingZone(zone)
                                      setSelectedWarehouseId(zone.warehouse?.id || '')
                                      setIsEditOpen(true)
                                    }}
                                    title="Edit Zone"
                                  >
                                    <Edit className="h-4 w-4 text-gray-600" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 hover:bg-red-50"
                                    onClick={() => {
                                      setZoneToDelete(zone)
                                      setSelectedWarehouseId(zone.warehouse?.id || '')
                                      setIsDeleteOpen(true)
                                    }}
                                    title="Delete Zone"
                                  >
                                    <Trash2 className="h-4 w-4 text-red-600" />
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
            {filteredZones.length === 0 && (
              <Card className="bg-white border border-gray-200 shadow-sm">
                <CardContent className="text-center py-16">
                  <MapPin className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-900 font-semibold text-lg mb-2">No zones found</p>
                  <p className="text-sm text-gray-500 mb-6">
                    {search || zoneTypeFilter !== 'all' || warehouseFilter !== 'all' || statusFilter !== 'all'
                      ? 'Try adjusting your search or filters'
                      : 'Zones will appear here once they are created in warehouses'
                    }
                  </p>
                  {(!search && zoneTypeFilter === 'all' && warehouseFilter === 'all' && statusFilter === 'all') && (
                    <div className="flex gap-2 justify-center">
                      <Button 
                        onClick={() => router.push('/dashboard/factory/warehouses')}
                        variant="outline"
                        className="border-gray-300 text-gray-700 hover:bg-gray-50"
                      >
                        <Warehouse className="h-4 w-4 mr-2" />
                        Go to Warehouses
                      </Button>
                      <PermissionGuard requiredPermission="warehouses.update">
                        <Button 
                          onClick={() => {
                            if (warehouses.length > 0) {
                              setSelectedWarehouseId(warehouses[0].id)
                              setIsCreateOpen(true)
                            }
                          }}
                          className="bg-green-600 hover:bg-green-700 text-white"
                          disabled={warehouses.length === 0}
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Create Zone
                        </Button>
                      </PermissionGuard>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Modals */}
            {selectedWarehouseId && (
              <>
                <CreateZoneModal
                  isOpen={isCreateOpen}
                  onClose={() => {
                    setIsCreateOpen(false)
                    setSelectedWarehouseId('')
                    handleRefresh()
                  }}
                  warehouseId={selectedWarehouseId}
                />
                <CreateZoneModal
                  isOpen={isEditOpen}
                  onClose={() => {
                    setIsEditOpen(false)
                    setEditingZone(null)
                    setSelectedWarehouseId('')
                    handleRefresh()
                  }}
                  warehouseId={selectedWarehouseId}
                  zone={editingZone as any}
                />
                <DeleteZoneModal
                  isOpen={isDeleteOpen}
                  onClose={() => {
                    setIsDeleteOpen(false)
                    setZoneToDelete(null)
                    setSelectedWarehouseId('')
                    handleRefresh()
                  }}
                  warehouseId={selectedWarehouseId}
                  zone={zoneToDelete as any}
                />
              </>
            )}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  )
}

