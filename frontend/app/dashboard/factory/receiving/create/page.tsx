'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm, useFieldArray } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { useCreateMaterialReceiving, type CreateMaterialReceivingDto } from '@/hooks/useMaterialReceiving'
import { useProducts, Product } from '@/hooks/useProducts'
import { apiClient } from '@/lib/api-client'
import { ArrowLeft, Plus, Trash2, Loader2, Package } from 'lucide-react'

interface MaterialReceivingFormData {
  supplierId: string
  purchaseOrderId?: string
  receivedDate: string
  warehouseId: string
  zoneId?: string
  notes?: string
  items: Array<{
    productId: string
    receivedQuantity: number
    unit: string
    batchNumber?: string
    manufacturingDate?: string
    expiryDate?: string
    qualityStatus?: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'INSPECTED'
    notes?: string
  }>
}

export default function CreateMaterialReceivingPage() {
  const router = useRouter()
  const createMutation = useCreateMaterialReceiving()

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm<MaterialReceivingFormData>({
    defaultValues: {
      receivedDate: new Date().toISOString().split('T')[0],
      items: [],
    },
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  })

  // Fetch suppliers
  const { data: suppliersData } = useQuery({
    queryKey: ['suppliers'],
    queryFn: async () => {
      const USE_DUMMY_DATA = process.env.NEXT_PUBLIC_USE_DUMMY_DATA === 'true'
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 100))
        // Return dummy suppliers
        return [
          { id: 'sup-1', name: 'ABC Suppliers', code: 'SUP-001' },
          { id: 'sup-2', name: 'XYZ Materials', code: 'SUP-002' },
          { id: 'sup-3', name: 'Global Supply Co', code: 'SUP-003' },
        ]
      }
      const { data: response } = await apiClient.get('/suppliers')
      // Backend ResponseInterceptor wraps: { success: true, data: { data: [...], meta: {...} }, message: "..." }
      // Extract the actual data from the wrapped response
      const responseData = response?.data || response
      // Ensure we return an array
      if (Array.isArray(responseData)) {
        return responseData
      }
      // If it's an object with a data property, extract it
      if (responseData?.data && Array.isArray(responseData.data)) {
        return responseData.data
      }
      return []
    },
  })
  // Ensure suppliers is always an array
  const suppliers = Array.isArray(suppliersData) ? suppliersData : []

  // Fetch warehouses
  const { data: warehousesData } = useQuery({
    queryKey: ['warehouses'],
    queryFn: async () => {
      const USE_DUMMY_DATA = process.env.NEXT_PUBLIC_USE_DUMMY_DATA === 'true'
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 100))
        const { dummyWarehouses } = await import('@/data/dummy/factory/warehouses')
        return dummyWarehouses.map(w => ({ id: w.id, name: w.name, code: w.code }))
      }
      const { data: response } = await apiClient.get('/warehouses')
      // Backend ResponseInterceptor wraps: { success: true, data: { data: [...], meta: {...} }, message: "..." }
      // Extract the actual data from the wrapped response
      const responseData = response?.data || response
      // Ensure we return an array
      if (Array.isArray(responseData)) {
        return responseData
      }
      // If it's an object with a data property, extract it
      if (responseData?.data && Array.isArray(responseData.data)) {
        return responseData.data
      }
      return []
    },
  })
  // Ensure warehouses is always an array
  const warehouses = Array.isArray(warehousesData) ? warehousesData : []

  const warehouseId = watch('warehouseId')

  // Fetch zones for selected warehouse
  const { data: zonesData } = useQuery({
    queryKey: ['warehouse-zones', warehouseId],
    queryFn: async () => {
      if (!warehouseId) return []
      const USE_DUMMY_DATA = process.env.NEXT_PUBLIC_USE_DUMMY_DATA === 'true'
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 100))
        const { getAllDummyZones } = await import('@/data/dummy/factory/warehouses')
        const allZones = getAllDummyZones()
        return allZones.filter(z => z.warehouseId === warehouseId).map(z => ({ id: z.id, name: z.name, code: z.code }))
      }
      const { data: response } = await apiClient.get(`/warehouses/${warehouseId}/zones`)
      // Backend ResponseInterceptor wraps: { success: true, data: { data: [...], meta: {...} }, message: "..." }
      // Extract the actual data from the wrapped response
      const responseData = response?.data || response
      // Ensure we return an array
      if (Array.isArray(responseData)) {
        return responseData
      }
      // If it's an object with a data property, extract it
      if (responseData?.data && Array.isArray(responseData.data)) {
        return responseData.data
      }
      return []
    },
    enabled: !!warehouseId,
  })
  // Ensure zones is always an array
  const zones = Array.isArray(zonesData) ? zonesData : []

  // Fetch products
  const { data: productsData } = useProducts({ limit: 100 })
  // Ensure products is always an array - handle paginated response
  const products = Array.isArray(productsData)
    ? productsData
    : (productsData?.data || []) as Product[]

  const onSubmit = async (data: MaterialReceivingFormData) => {
    if (data.items.length === 0) {
      toast.error('Please add at least one item to the receiving')
      return
    }

    try {
      const receivingData: CreateMaterialReceivingDto = {
        supplierId: data.supplierId,
        purchaseOrderId: data.purchaseOrderId || undefined,
        receivedDate: new Date(data.receivedDate).toISOString(),
        warehouseId: data.warehouseId,
        zoneId: data.zoneId || undefined,
        notes: data.notes || undefined,
        items: data.items.map(item => ({
          productId: item.productId,
          quantity: item.receivedQuantity,
          unit: item.unit,
          batchNumber: item.batchNumber,
          manufacturingDate: item.manufacturingDate,
          expiryDate: item.expiryDate,
          notes: item.notes,
        })),
      }

      await createMutation.mutateAsync(receivingData)
      toast.success('Material receiving created successfully')
      router.push('/dashboard/factory/receiving')
    } catch (error: any) {
      console.error('Error creating material receiving:', error)
      toast.error(error.response?.data?.message || 'Failed to create material receiving')
    }
  }

  const addItem = () => {
    append({
      productId: '',
      receivedQuantity: 0,
      unit: 'UNIT',
      qualityStatus: 'PENDING',
      notes: '',
    })
  }

  const totalItems = fields.length
  const totalQuantity = fields.reduce((sum, field, index) => {
    const quantity = watch(`items.${index}.receivedQuantity`) || 0
    return sum + quantity
  }, 0)

  return (
    <ProtectedRoute requiredPermission="material-receiving.create">
      <div className="factory-section">
        <div className="factory-page-container">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                onClick={() => router.push('/dashboard/factory/receiving')}
                className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Create Material Receiving</h1>
                <p className="text-gray-600 mt-1">Record incoming materials from suppliers</p>
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* Receiving Information */}
              <Card className="factory-light-card">
                <CardHeader>
                  <CardTitle className="text-gray-900">Receiving Information</CardTitle>
                  <CardDescription className="text-gray-600">
                    Supplier and warehouse information
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="supplierId" className="text-gray-700">Supplier *</Label>
                      <Select
                        value={watch('supplierId') || ''}
                        onValueChange={(value) => setValue('supplierId', value)}
                      >
                        <SelectTrigger className="mt-1 border-gray-300">
                          <SelectValue placeholder="Select supplier" />
                        </SelectTrigger>
                        <SelectContent>
                          {suppliers.map((supplier: any) => (
                            <SelectItem key={supplier.id} value={supplier.id}>
                              {supplier.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="purchaseOrderId" className="text-gray-700">Purchase Order (Optional)</Label>
                      <Input
                        id="purchaseOrderId"
                        {...register('purchaseOrderId')}
                        placeholder="PO-XXXXX"
                        className="mt-1 border-gray-300"
                      />
                    </div>

                    <div>
                      <Label htmlFor="receivedDate" className="text-gray-700">Received Date *</Label>
                      <Input
                        id="receivedDate"
                        type="date"
                        {...register('receivedDate', { required: 'Received date is required' })}
                        className="mt-1 border-gray-300"
                      />
                    </div>

                    <div>
                      <Label htmlFor="warehouseId" className="text-gray-700">Warehouse *</Label>
                      <Select
                        value={watch('warehouseId') || ''}
                        onValueChange={(value) => {
                          setValue('warehouseId', value)
                          setValue('zoneId', undefined)
                        }}
                      >
                        <SelectTrigger className="mt-1 border-gray-300">
                          <SelectValue placeholder="Select warehouse" />
                        </SelectTrigger>
                        <SelectContent>
                          {warehouses.map((warehouse: any) => (
                            <SelectItem key={warehouse.id} value={warehouse.id}>
                              {warehouse.name} ({warehouse.code})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="zoneId" className="text-gray-700">Zone (Optional)</Label>
                      <Select
                        value={watch('zoneId') || ''}
                        onValueChange={(value) => setValue('zoneId', value)}
                        disabled={!warehouseId || zones.length === 0}
                      >
                        <SelectTrigger className="mt-1 border-gray-300">
                          <SelectValue placeholder={zones.length === 0 ? 'No zones available' : 'Select zone'} />
                        </SelectTrigger>
                        <SelectContent>
                          {zones.map((zone: any) => (
                            <SelectItem key={zone.id} value={zone.id}>
                              {zone.name} ({zone.code})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="notes" className="text-gray-700">Notes</Label>
                    <Textarea
                      id="notes"
                      {...register('notes')}
                      placeholder="Additional notes or observations..."
                      className="mt-1 border-gray-300"
                      rows={3}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Items Section */}
              <Card className="factory-light-card">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-gray-900">Received Items</CardTitle>
                      <CardDescription className="text-gray-600">
                        Add products and quantities received
                      </CardDescription>
                    </div>
                    <Button
                      type="button"
                      onClick={addItem}
                      variant="outline"
                      className="border-green-600 text-green-600 hover:bg-green-50"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Item
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {fields.length === 0 ? (
                    <div className="text-center py-12">
                      <Package className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                      <p className="text-gray-600 font-medium">No items added</p>
                      <p className="text-sm text-gray-500 mt-2">Click "Add Item" to start adding products</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="border-gray-200 bg-gray-50">
                            <TableHead className="text-gray-700 font-semibold">Product</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Quantity</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Unit</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Batch Number</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Mfg Date</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Expiry Date</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Quality Status</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Notes</TableHead>
                            <TableHead className="text-right text-gray-700 font-semibold">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {fields.map((field, index) => (
                            <TableRow key={field.id} className="border-gray-200">
                              <TableCell>
                                <Select
                                  value={watch(`items.${index}.productId`) || ''}
                                  onValueChange={(value) => {
                                    setValue(`items.${index}.productId`, value)
                                    const product = products.find((p: Product) => p.id === value)
                                    if (product) {
                                      // Use symbol if available, otherwise fallback to uom or 'UNIT'
                                      const unit = product.symbol || product.uom || 'UNIT'
                                      setValue(`items.${index}.unit`, unit)
                                    }
                                  }}
                                >
                                  <SelectTrigger className="border-gray-300">
                                    <SelectValue placeholder="Select product" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {products.map((product: Product) => (
                                      <SelectItem key={product.id} value={product.id}>
                                        {product.name} ({product.code || product.sku || 'N/A'})
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </TableCell>
                              <TableCell>
                                <Input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  {...register(`items.${index}.receivedQuantity`, {
                                    required: 'Quantity is required',
                                    min: { value: 0.01, message: 'Quantity must be greater than 0' },
                                  })}
                                  className="border-gray-300"
                                />
                              </TableCell>
                              <TableCell>
                                <Input
                                  {...register(`items.${index}.unit`)}
                                  className="border-gray-300"
                                  readOnly
                                />
                              </TableCell>
                              <TableCell>
                                <Input
                                  {...register(`items.${index}.batchNumber`)}
                                  placeholder="Auto or manual"
                                  className="border-gray-300"
                                />
                              </TableCell>
                              <TableCell>
                                <Input
                                  type="date"
                                  {...register(`items.${index}.manufacturingDate`)}
                                  className="border-gray-300"
                                />
                              </TableCell>
                              <TableCell>
                                <Input
                                  type="date"
                                  {...register(`items.${index}.expiryDate`)}
                                  className="border-gray-300"
                                />
                              </TableCell>
                              <TableCell>
                                <Select
                                  value={watch(`items.${index}.qualityStatus`) || 'PENDING'}
                                  onValueChange={(value) => setValue(`items.${index}.qualityStatus`, value as any)}
                                >
                                  <SelectTrigger className="border-gray-300">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="PENDING">Pending</SelectItem>
                                    <SelectItem value="ACCEPTED">Accepted</SelectItem>
                                    <SelectItem value="REJECTED">Rejected</SelectItem>
                                    <SelectItem value="INSPECTED">Inspected</SelectItem>
                                  </SelectContent>
                                </Select>
                              </TableCell>
                              <TableCell>
                                <Input
                                  {...register(`items.${index}.notes`)}
                                  placeholder="Item notes..."
                                  className="border-gray-300"
                                />
                              </TableCell>
                              <TableCell className="text-right">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => remove(index)}
                                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}

                  {/* Summary */}
                  {fields.length > 0 && (
                    <div className="mt-6 pt-6 border-t border-gray-200">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-gray-600">Total Items</p>
                          <p className="text-2xl font-bold text-gray-900">{totalItems}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Total Quantity</p>
                          <p className="text-2xl font-bold text-gray-900">{totalQuantity.toLocaleString()}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Actions */}
              <div className="flex justify-end gap-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push('/dashboard/factory/receiving')}
                  className="border-gray-300"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createMutation.isPending || fields.length === 0}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  {createMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Package className="h-4 w-4 mr-2" />
                      Create Receiving
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  )
}

