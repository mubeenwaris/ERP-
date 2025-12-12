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
import { useCreateMaterialRequest, type CreateMaterialRequestDto, type MaterialRequestPriority } from '@/hooks/useMaterialRequests'
import { apiClient } from '@/lib/api-client'
import { ArrowLeft, Plus, Trash2, Loader2, Save, Send, Package } from 'lucide-react'

// Dummy products for selection
const dummyProducts = [
  { id: 'prod-1', name: 'Steel Sheets', code: 'STL-001', unit: 'KG' },
  { id: 'prod-2', name: 'Aluminum Rods', code: 'ALM-002', unit: 'KG' },
  { id: 'prod-3', name: 'Plastic Pellets', code: 'PLA-003', unit: 'KG' },
  { id: 'prod-4', name: 'Copper Wire', code: 'COP-004', unit: 'M' },
  { id: 'prod-5', name: 'Rubber Gaskets', code: 'RUB-005', unit: 'UNIT' },
  { id: 'prod-6', name: 'Glass Panels', code: 'GLS-006', unit: 'UNIT' },
  { id: 'prod-7', name: 'Wood Planks', code: 'WOD-007', unit: 'M' },
  { id: 'prod-8', name: 'Paint Base', code: 'PNT-008', unit: 'L' },
  { id: 'prod-9', name: 'Screws M6', code: 'SCR-009', unit: 'UNIT' },
  { id: 'prod-10', name: 'Bolts M8', code: 'BLT-010', unit: 'UNIT' },
]

interface MaterialRequestFormData {
  plantId?: string
  warehouseId?: string
  priority: MaterialRequestPriority
  requiredDate?: string
  notes?: string
  items: Array<{
    productId: string
    quantity: number
    unit: string
    notes?: string
  }>
}

export default function CreateMaterialRequestPage() {
  const router = useRouter()
  const createMutation = useCreateMaterialRequest()

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm<MaterialRequestFormData>({
    defaultValues: {
      priority: 'MEDIUM',
      items: [],
    },
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  })

  // Use dummy data for warehouses and plants
  const { data: warehousesData } = useQuery({
    queryKey: ['warehouses'],
    queryFn: async () => {
      const USE_DUMMY_DATA = true
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 100))
        const { dummyWarehouses } = await import('@/data/dummy/factory/warehouses')
        return dummyWarehouses.map(w => ({ id: w.id, name: w.name, code: w.code }))
      }
      const response = await apiClient.get('/warehouses')
      return response.data?.data || response.data || []
    },
  })
  const warehouses = warehousesData || []

  const { data: plantsData } = useQuery({
    queryKey: ['plants'],
    queryFn: async () => {
      const USE_DUMMY_DATA = true
      if (USE_DUMMY_DATA) {
        await new Promise(resolve => setTimeout(resolve, 100))
        const { getDummyPlants } = await import('@/data/dummy/factory/plants')
        const result = getDummyPlants({ limit: 100 })
        return result.data.map(p => ({ id: p.id, name: p.name, code: p.code }))
      }
      const response = await apiClient.get('/plants')
      return response.data?.data || response.data || []
    },
  })
  const plants = plantsData || []

  const locationType = watch('plantId') ? 'plant' : 'warehouse'

  const onSubmit = async (data: MaterialRequestFormData) => {
    if (data.items.length === 0) {
      toast.error('Please add at least one item to the request')
      return
    }

    try {
      const requestData: CreateMaterialRequestDto = {
        plantId: data.plantId || undefined,
        warehouseId: data.warehouseId || undefined,
        priority: data.priority,
        requiredDate: data.requiredDate || undefined,
        notes: data.notes || undefined,
        items: data.items,
      }

      await createMutation.mutateAsync(requestData)
      toast.success('Material request created successfully')
      router.push('/dashboard/factory/material-requests')
    } catch (error: any) {
      console.error('Error creating material request:', error)
      toast.error(error.response?.data?.message || 'Failed to create material request')
    }
  }

  const addItem = () => {
    append({
      productId: '',
      quantity: 0,
      unit: 'UNIT',
      notes: '',
    })
  }

  const totalItems = fields.length
  const totalQuantity = fields.reduce((sum, field, index) => {
    const quantity = watch(`items.${index}.quantity`) || 0
    return sum + quantity
  }, 0)

  return (
    <ProtectedRoute requiredPermission="material-requests.create">
      <div className="factory-section">
        <div className="factory-page-container">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                onClick={() => router.push('/dashboard/factory/material-requests')}
                className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Create Material Request</h1>
                <p className="text-gray-600 mt-1">Request materials for production or operations</p>
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* Request Information */}
              <Card className="factory-light-card">
                <CardHeader>
                  <CardTitle className="text-gray-900">Request Information</CardTitle>
                  <CardDescription className="text-gray-600">
                    Basic information about the material request
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="locationType" className="text-gray-700">Location Type</Label>
                      <Select
                        value={locationType}
                        onValueChange={(value) => {
                          if (value === 'plant') {
                            setValue('warehouseId', undefined)
                          } else {
                            setValue('plantId', undefined)
                          }
                        }}
                      >
                        <SelectTrigger className="mt-1 border-gray-300">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="plant">Plant</SelectItem>
                          <SelectItem value="warehouse">Warehouse</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {locationType === 'plant' ? (
                      <div>
                        <Label htmlFor="plantId" className="text-gray-700">Plant *</Label>
                        <Select
                          value={watch('plantId') || ''}
                          onValueChange={(value) => setValue('plantId', value)}
                        >
                          <SelectTrigger className="mt-1 border-gray-300">
                            <SelectValue placeholder="Select plant" />
                          </SelectTrigger>
                          <SelectContent>
                            {plants.map((plant: any) => (
                              <SelectItem key={plant.id} value={plant.id}>
                                {plant.name} ({plant.code})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {errors.plantId && (
                          <p className="text-sm text-red-600 mt-1">Plant is required</p>
                        )}
                      </div>
                    ) : (
                      <div>
                        <Label htmlFor="warehouseId" className="text-gray-700">Warehouse *</Label>
                        <Select
                          value={watch('warehouseId') || ''}
                          onValueChange={(value) => setValue('warehouseId', value)}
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
                        {errors.warehouseId && (
                          <p className="text-sm text-red-600 mt-1">Warehouse is required</p>
                        )}
                      </div>
                    )}

                    <div>
                      <Label htmlFor="priority" className="text-gray-700">Priority *</Label>
                      <Select
                        value={watch('priority')}
                        onValueChange={(value) => setValue('priority', value as MaterialRequestPriority)}
                      >
                        <SelectTrigger className="mt-1 border-gray-300">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="LOW">Low</SelectItem>
                          <SelectItem value="MEDIUM">Medium</SelectItem>
                          <SelectItem value="HIGH">High</SelectItem>
                          <SelectItem value="URGENT">Urgent</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="requiredDate" className="text-gray-700">Required Date</Label>
                      <Input
                        id="requiredDate"
                        type="date"
                        {...register('requiredDate')}
                        className="mt-1 border-gray-300"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="notes" className="text-gray-700">Notes</Label>
                    <Textarea
                      id="notes"
                      {...register('notes')}
                      placeholder="Additional notes or requirements..."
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
                      <CardTitle className="text-gray-900">Request Items</CardTitle>
                      <CardDescription className="text-gray-600">
                        Add products and quantities needed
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
                                    const product = dummyProducts.find(p => p.id === value)
                                    if (product) {
                                      setValue(`items.${index}.unit`, product.unit)
                                    }
                                  }}
                                >
                                  <SelectTrigger className="border-gray-300">
                                    <SelectValue placeholder="Select product" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {dummyProducts.map((product) => (
                                      <SelectItem key={product.id} value={product.id}>
                                        {product.name} ({product.code})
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
                                  {...register(`items.${index}.quantity`, {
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
                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <p className="text-sm text-gray-600">Total Items</p>
                          <p className="text-2xl font-bold text-gray-900">{totalItems}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Total Quantity</p>
                          <p className="text-2xl font-bold text-gray-900">{totalQuantity.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Estimated Value</p>
                          <p className="text-2xl font-bold text-green-600">-</p>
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
                  onClick={() => router.push('/dashboard/factory/material-requests')}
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
                      <Send className="h-4 w-4 mr-2" />
                      Submit Request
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

