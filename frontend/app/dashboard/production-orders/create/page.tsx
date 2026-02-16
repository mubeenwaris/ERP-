'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { useCreateProductionOrder, type CreateProductionOrderDto } from '@/hooks/useProductionOrders'
import { usePlants, useProductionLines, type Plant, type ProductionLine } from '@/hooks/usePlants'
import { useProducts, type Product } from '@/hooks/useProducts'
import { useWarehouses, type Warehouse } from '@/hooks/useWarehouses'
import { ArrowLeft, Loader2, Save, Factory, Calendar, Package, Plus, Trash2, Warehouse as WarehouseIcon } from 'lucide-react'

interface ProductionOrderFormData {
  workOrderId?: string
  productId: string
  plannedQuantity: number
  plantId: string
  productionLineId?: string
  plannedStartDate: string
  plannedEndDate: string
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  notes?: string
  sourceWarehouseId?: string
  materials: Array<{
    materialId: string
    requiredQuantity: number
    warehouseId?: string
  }>
}

export default function CreateProductionOrderPage() {
  const router = useRouter()
  const createMutation = useCreateProductionOrder()

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ProductionOrderFormData>({
    defaultValues: {
      priority: 'MEDIUM',
      plannedQuantity: 100,
      materials: [],
    },
  })

  // Fetch plants and production lines
  const { data: plantsResponse } = usePlants({ limit: 100 })
  const plants = useMemo(() => {
    if (!plantsResponse) return []
    // usePlants now returns { data: [...] } structure (fixed)
    const plantsArray = (plantsResponse as any)?.data || plantsResponse || []
    return Array.isArray(plantsArray) ? plantsArray : []
  }, [plantsResponse])

  const selectedPlantId = watch('plantId')
  const { data: productionLinesData } = useProductionLines(
    selectedPlantId ? { plantId: selectedPlantId, limit: 100 } : undefined
  )
  const productionLines = useMemo(() => {
    if (!productionLinesData) return []
    // useProductionLines returns { data: [...] } structure
    const linesArray = (productionLinesData as any)?.data || (productionLinesData as any)?.productionLines || []
    return Array.isArray(linesArray) ? linesArray : []
  }, [productionLinesData])

  // Fetch warehouses for source selection
  const { data: warehousesResponse } = useWarehouses({ warehouseType: 'STORAGE', limit: 100 })
  const warehouses = useMemo(() => {
    const data = (warehousesResponse as any)?.data || warehousesResponse || []
    return Array.isArray(data) ? data : []
  }, [warehousesResponse])

  // Fetch products (finished goods only - filter by category or type if needed)
  const { data: productsResponse } = useProducts({ status: 'active', limit: 100 })
  const products = useMemo(() => {
    if (!productsResponse) return []
    // useProducts returns { data: [...] } structure
    const productsArray = (productsResponse as any)?.data || productsResponse || []
    return Array.isArray(productsArray) ? productsArray : []
  }, [productsResponse])

  // Set default dates
  useEffect(() => {
    const today = new Date()
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)
    const nextWeek = new Date(today)
    nextWeek.setDate(nextWeek.getDate() + 7)

    if (!watch('plannedStartDate')) {
      setValue('plannedStartDate', tomorrow.toISOString().split('T')[0])
    }
    if (!watch('plannedEndDate')) {
      setValue('plannedEndDate', nextWeek.toISOString().split('T')[0])
    }
  }, [setValue, watch])

  const onSubmit = async (data: ProductionOrderFormData) => {
    try {
      // Get product and plant names for title/description
      const selectedProduct = products.find((p: Product) => p.id === data.productId)
      const selectedPlant = plants.find((p: Plant) => p.id === data.plantId)
      const productName = selectedProduct?.name || 'Product'
      const plantName = selectedPlant?.name || 'Plant'

      const orderData: CreateProductionOrderDto = {
        // Backend required fields
        title: `Production Order: ${productName}`,
        description: `Production order for ${productName} at ${plantName}. Quantity: ${data.plannedQuantity} units.`,
        productId: data.productId,
        quantity: data.plannedQuantity, // Map to backend's 'quantity' field
        plantId: data.plantId,
        productionLineId: data.productionLineId || undefined,
        scheduledStartDate: new Date(data.plannedStartDate).toISOString(), // Map to backend's 'scheduledStartDate'
        scheduledEndDate: new Date(data.plannedEndDate).toISOString(), // Map to backend's 'scheduledEndDate'
        priority: data.priority || 'MEDIUM',
        notes: data.notes?.trim() || undefined,
        // Frontend-only fields (for compatibility)
        plannedQuantity: data.plannedQuantity,
        plannedStartDate: new Date(data.plannedStartDate).toISOString(),
        plannedEndDate: new Date(data.plannedEndDate).toISOString(),
        workOrderId: data.workOrderId || undefined,
        materials: data.materials.length > 0 ? data.materials : undefined,
        sourceWarehouseId: data.sourceWarehouseId || undefined,
      }

      await createMutation.mutateAsync(orderData)
      toast.success('Production order created successfully')
      // Wait for refetch to complete before navigating
      setTimeout(() => {
        router.push('/dashboard/production-orders')
      }, 500)
    } catch (error: any) {
      console.error('Error creating production order:', error)
      // Provide better error messages
      if ((error as any).isNetworkError || !error?.response) {
        toast.error('Cannot connect to backend server. Please ensure the backend is running.')
      } else {
        toast.error(error.response?.data?.message || error.message || 'Failed to create production order')
      }
    }
  }

  const isLoading = createMutation.isPending

  return (
    <ProtectedRoute requiredPermission="production-orders.create">
      <div className="factory-section">
        <div className="factory-page-container">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                onClick={() => router.push('/dashboard/production-orders')}
                className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                  <Factory className="h-8 w-8 text-green-600" />
                  Create Production Order
                </h1>
                <p className="text-gray-600 mt-1">Create a new production order for manufacturing</p>
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left Column */}
                <div className="space-y-6">
                  {/* Production Order Information */}
                  <Card className="bg-white border border-gray-200 shadow-sm">
                    <CardHeader>
                      <CardTitle className="text-gray-900">Production Order Information</CardTitle>
                      <CardDescription>Enter the basic details of the production order</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <Label htmlFor="productId" className="text-gray-700 font-medium">
                          Product <span className="text-red-500">*</span>
                        </Label>
                        <Select
                          value={watch('productId') || ''}
                          onValueChange={(value) => setValue('productId', value, { shouldValidate: true })}
                        >
                          <SelectTrigger className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500">
                            <SelectValue placeholder="Select product" />
                          </SelectTrigger>
                          <SelectContent>
                            {Array.isArray(products) && products.length > 0 ? (
                              products.map((product: Product) => (
                                <SelectItem key={product.id} value={product.id}>
                                  {product.name} ({product.code || product.id})
                                </SelectItem>
                              ))
                            ) : (
                              <div className="px-2 py-1.5 text-sm text-gray-500">No products available</div>
                            )}
                          </SelectContent>
                        </Select>
                        {errors.productId && (
                          <p className="text-sm text-red-600 mt-1">{errors.productId.message}</p>
                        )}
                      </div>

                      <div>
                        <Label htmlFor="plannedQuantity" className="text-gray-700 font-medium">
                          Planned Quantity <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="plannedQuantity"
                          type="number"
                          {...register('plannedQuantity', {
                            required: 'Planned quantity is required',
                            min: { value: 1, message: 'Quantity must be at least 1' },
                            valueAsNumber: true,
                          })}
                          placeholder="100"
                          className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
                        />
                        {errors.plannedQuantity && (
                          <p className="text-sm text-red-600 mt-1">{errors.plannedQuantity.message}</p>
                        )}
                      </div>

                      <div>
                        <Label htmlFor="plantId" className="text-gray-700 font-medium">
                          Plant <span className="text-red-500">*</span>
                        </Label>
                        <Select
                          value={watch('plantId') || ''}
                          onValueChange={(value) => {
                            setValue('plantId', value, { shouldValidate: true })
                            setValue('productionLineId', undefined) // Reset production line when plant changes
                          }}
                        >
                          <SelectTrigger className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500">
                            <SelectValue placeholder="Select plant" />
                          </SelectTrigger>
                          <SelectContent>
                            {Array.isArray(plants) && plants.map((plant: Plant) => (
                              <SelectItem key={plant.id} value={plant.id}>
                                {plant.name} ({plant.code})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {errors.plantId && (
                          <p className="text-sm text-red-600 mt-1">{errors.plantId.message}</p>
                        )}
                      </div>

                      <div>
                        <Label htmlFor="productionLineId" className="text-gray-700 font-medium">
                          Production Line
                        </Label>
                        <Select
                          value={watch('productionLineId') || 'none'}
                          onValueChange={(value) => setValue('productionLineId', value === 'none' ? undefined : value, { shouldValidate: true })}
                          disabled={!selectedPlantId}
                        >
                          <SelectTrigger className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500">
                            <SelectValue placeholder="Select production line" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">No Production Line</SelectItem>
                            {Array.isArray(productionLines) && productionLines.map((line: ProductionLine) => (
                              <SelectItem key={line.id} value={line.id}>
                                {line.name} ({line.code})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor="priority" className="text-gray-700 font-medium">
                          Priority <span className="text-red-500">*</span>
                        </Label>
                        <Select
                          value={watch('priority') || 'MEDIUM'}
                          onValueChange={(value) => setValue('priority', value as 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT', { shouldValidate: true })}
                        >
                          <SelectTrigger className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500">
                            <SelectValue placeholder="Select priority" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="LOW">Low</SelectItem>
                            <SelectItem value="MEDIUM">Medium</SelectItem>
                            <SelectItem value="HIGH">High</SelectItem>
                            <SelectItem value="URGENT">Urgent</SelectItem>
                          </SelectContent>
                        </Select>
                        {errors.priority && (
                          <p className="text-sm text-red-600 mt-1">{errors.priority.message}</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Schedule */}
                  <Card className="bg-white border border-gray-200 shadow-sm">
                    <CardHeader>
                      <CardTitle className="text-gray-900 flex items-center gap-2">
                        <Calendar className="h-5 w-5 text-green-600" />
                        Schedule
                      </CardTitle>
                      <CardDescription>Set the planned start and end dates</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <Label htmlFor="plannedStartDate" className="text-gray-700 font-medium">
                          Planned Start Date <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="plannedStartDate"
                          type="date"
                          {...register('plannedStartDate', { required: 'Start date is required' })}
                          className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
                        />
                        {errors.plannedStartDate && (
                          <p className="text-sm text-red-600 mt-1">{errors.plannedStartDate.message}</p>
                        )}
                      </div>

                      <div>
                        <Label htmlFor="plannedEndDate" className="text-gray-700 font-medium">
                          Planned End Date <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="plannedEndDate"
                          type="date"
                          {...register('plannedEndDate', { required: 'End date is required' })}
                          className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
                        />
                        {errors.plannedEndDate && (
                          <p className="text-sm text-red-600 mt-1">{errors.plannedEndDate.message}</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Materials Selection */}
                  <Card className="bg-white border border-gray-200 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0">
                      <div>
                        <CardTitle className="text-gray-900">Required Materials</CardTitle>
                        <CardDescription>Select materials and quantities (overrides BOM if provided)</CardDescription>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const current = watch('materials') || []
                          setValue('materials', [...current, { materialId: '', requiredQuantity: 1 }])
                        }}
                        className="border-green-600 text-green-600 hover:bg-green-50"
                      >
                        <Plus className="h-4 w-4 mr-1" /> Add Material
                      </Button>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {(watch('materials') || []).length === 0 ? (
                        <div className="text-center py-6 border-2 border-dashed border-gray-200 rounded-lg">
                          <p className="text-sm text-gray-500 italic">No manual materials added. Will use BOM defaults.</p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {(watch('materials') || []).map((_, index) => (
                            <div key={index} className="flex gap-4 items-start p-3 bg-gray-50 rounded-lg border border-gray-200">
                              <div className="flex-1">
                                <Select
                                  value={watch(`materials.${index}.materialId`) || ''}
                                  onValueChange={(val) => setValue(`materials.${index}.materialId`, val)}
                                >
                                  <SelectTrigger className="bg-white">
                                    <SelectValue placeholder="Select Material" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {products.map((p) => (
                                      <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>

                              <div className="flex-1">
                                <Select
                                  value={watch(`materials.${index}.warehouseId`) || 'auto'}
                                  onValueChange={(val) => setValue(`materials.${index}.warehouseId`, val === 'auto' ? undefined : val)}
                                >
                                  <SelectTrigger className="bg-white">
                                    <SelectValue placeholder="Source (Auto)" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="auto">Automatic (Global/Default)</SelectItem>
                                    {warehouses.map((w: Warehouse) => (
                                      <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>

                              <div className="w-24">
                                <Input
                                  type="number"
                                  placeholder="Qty"
                                  min="1"
                                  {...register(`materials.${index}.requiredQuantity` as any, { valueAsNumber: true })}
                                  className="bg-white"
                                />
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  const current = watch('materials')
                                  setValue('materials', current.filter((__, i) => i !== index))
                                }}
                                className="text-red-500 hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Right Column */}
                <div className="space-y-6">
                  {/* Additional Information */}
                  <Card className="bg-white border border-gray-200 shadow-sm">
                    <CardHeader>
                      <CardTitle className="text-gray-900">Additional Information</CardTitle>
                      <CardDescription>Add notes or link to work order</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <Label className="text-gray-700 font-medium flex items-center gap-2">
                          <WarehouseIcon className="h-4 w-4 text-green-600" />
                          Source Warehouse (Override)
                        </Label>
                        <Select
                          value={watch('sourceWarehouseId') || 'auto'}
                          onValueChange={(val) => setValue('sourceWarehouseId', val === 'auto' ? undefined : val)}
                        >
                          <SelectTrigger className="mt-1.5 h-11">
                            <SelectValue placeholder="Automatic (Plant Storage)" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="auto">Automatic (Default Storage)</SelectItem>
                            {warehouses.map((w: Warehouse) => (
                              <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-gray-500 mt-1">Where materials will be pulled from</p>
                      </div>

                      <div>
                        <Label htmlFor="workOrderId" className="text-gray-700 font-medium">
                          Work Order (Optional)
                        </Label>
                        <Input
                          id="workOrderId"
                          {...register('workOrderId')}
                          placeholder="WO-2024-001"
                          className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
                        />
                      </div>

                      <div>
                        <Label htmlFor="notes" className="text-gray-700 font-medium">
                          Notes
                        </Label>
                        <Textarea
                          id="notes"
                          {...register('notes')}
                          placeholder="Enter any additional notes or instructions..."
                          rows={6}
                          className="mt-1.5 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
                        />
                      </div>
                    </CardContent>
                  </Card>

                  {/* Summary Card */}
                  <Card className="bg-green-50 border border-green-200 shadow-sm">
                    <CardHeader>
                      <CardTitle className="text-gray-900 flex items-center gap-2">
                        <Package className="h-5 w-5 text-green-600" />
                        Summary
                      </CardTitle>
                      <CardDescription>Review the information before creating</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Product:</span>
                        <span className="font-medium text-gray-900">
                          {watch('productId')
                            ? products.find((p: Product) => p.id === watch('productId'))?.name || 'Not selected'
                            : 'Not selected'}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Quantity:</span>
                        <span className="font-medium text-gray-900">{watch('plannedQuantity') || 0}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Plant:</span>
                        <span className="font-medium text-gray-900">
                          {watch('plantId')
                            ? plants.find((p: Plant) => p.id === watch('plantId'))?.name || 'Not selected'
                            : 'Not selected'}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Production Line:</span>
                        <span className="font-medium text-gray-900">
                          {watch('productionLineId') && watch('productionLineId') !== 'none'
                            ? productionLines.find((l: ProductionLine) => l.id === watch('productionLineId'))?.name || 'Not found'
                            : 'Not assigned'}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Priority:</span>
                        <span className="font-medium text-gray-900">{watch('priority') || 'Not set'}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Start Date:</span>
                        <span className="font-medium text-gray-900">
                          {watch('plannedStartDate')
                            ? new Date(watch('plannedStartDate')).toLocaleDateString()
                            : 'Not set'}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">End Date:</span>
                        <span className="font-medium text-gray-900">
                          {watch('plannedEndDate')
                            ? new Date(watch('plannedEndDate')).toLocaleDateString()
                            : 'Not set'}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* Form Actions */}
              <div className="flex items-center justify-end gap-4 pt-6 border-t border-gray-200">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push('/dashboard/production-orders')}
                  disabled={isLoading}
                  className="border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isLoading}
                  className="bg-green-600 hover:bg-green-700 text-white min-w-[120px]"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Create Order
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

