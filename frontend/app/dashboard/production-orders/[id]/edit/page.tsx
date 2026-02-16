'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter, useParams } from 'next/navigation'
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
import { useUpdateProductionOrder, useProductionOrder, type UpdateProductionOrderDto } from '@/hooks/useProductionOrders'
import { usePlants, useProductionLines, type Plant, type ProductionLine } from '@/hooks/usePlants'
import { useProducts, type Product } from '@/hooks/useProducts'
import { ArrowLeft, Loader2, Save, Factory, Calendar, Package } from 'lucide-react'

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
}

export default function EditProductionOrderPage() {
  const router = useRouter()
  const params = useParams()
  const orderId = params.id as string
  const updateMutation = useUpdateProductionOrder()
  const { data: order, isLoading: orderLoading } = useProductionOrder(orderId)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<ProductionOrderFormData>({
    defaultValues: {
      priority: 'MEDIUM',
      plannedQuantity: 100,
    },
  })

  // Fetch plants and production lines
  const { data: plantsResponse } = usePlants({ limit: 100 })
  const plants = useMemo(() => {
    if (!plantsResponse) return []
    // usePlants returns { data: [...] } structure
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
    const linesArray = (productionLinesData as any)?.data || productionLinesData || []
    return Array.isArray(linesArray) ? linesArray : []
  }, [productionLinesData])

  // Fetch products
  const { data: productsResponse } = useProducts({ status: 'active', limit: 100 })
  const products = useMemo(() => {
    if (!productsResponse) return []
    // useProducts returns { data: [...] } structure
    const productsArray = (productsResponse as any)?.data || productsResponse || []
    return Array.isArray(productsArray) ? productsArray : []
  }, [productsResponse])

  // Load order data into form
  useEffect(() => {
    if (order) {
      reset({
        productId: order.productId || order.product?.id || '',
        plannedQuantity: order.plannedQuantity || 100,
        plantId: order.plantId || order.plant?.id || '',
        productionLineId: order.productionLineId || order.productionLine?.id || undefined,
        plannedStartDate: order.plannedStartDate
          ? new Date(order.plannedStartDate).toISOString().split('T')[0]
          : '',
        plannedEndDate: order.plannedEndDate
          ? new Date(order.plannedEndDate).toISOString().split('T')[0]
          : '',
        priority: (order.priority as 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT') || 'MEDIUM',
        notes: order.notes || '',
        workOrderId: order.workOrderId || undefined,
      })
    }
  }, [order, reset])

  // Set default dates if not set
  useEffect(() => {
    if (!watch('plannedStartDate')) {
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      setValue('plannedStartDate', tomorrow.toISOString().split('T')[0])
    }
    if (!watch('plannedEndDate')) {
      const nextWeek = new Date()
      nextWeek.setDate(nextWeek.getDate() + 7)
      setValue('plannedEndDate', nextWeek.toISOString().split('T')[0])
    }
  }, [setValue, watch])

  const onSubmit = async (data: ProductionOrderFormData) => {
    try {
      const orderData: UpdateProductionOrderDto = {
        productId: data.productId,
        plannedQuantity: data.plannedQuantity,
        plantId: data.plantId,
        productionLineId: data.productionLineId || undefined,
        plannedStartDate: new Date(data.plannedStartDate).toISOString(),
        plannedEndDate: new Date(data.plannedEndDate).toISOString(),
        priority: data.priority,
        notes: data.notes?.trim() || undefined,
        workOrderId: data.workOrderId || undefined,
      }

      await updateMutation.mutateAsync({ id: orderId, data: orderData })
      toast.success('Production order updated successfully')
      router.push('/dashboard/production-orders')
    } catch (error: any) {
      console.error('Error updating production order:', error)
      toast.error(error.response?.data?.message || 'Failed to update production order')
    }
  }

  const isLoading = updateMutation.isPending || orderLoading

  if (orderLoading) {
    return (
      <ProtectedRoute requiredPermission="production-orders.update">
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

  if (!order) {
    return (
      <ProtectedRoute requiredPermission="production-orders.update">
        <div className="factory-section">
          <div className="factory-page-container">
            <div className="text-center py-12">
              <p className="text-gray-600">Production order not found</p>
              <Button
                variant="outline"
                onClick={() => router.push('/dashboard/production-orders')}
                className="mt-4"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Orders
              </Button>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute requiredPermission="production-orders.update">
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
                  Edit Production Order
                </h1>
                <p className="text-gray-600 mt-1">Update production order: {order.orderNumber}</p>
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
                      <CardDescription>Update the basic details of the production order</CardDescription>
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
                      <CardDescription>Update the planned start and end dates</CardDescription>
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
                </div>

                {/* Right Column */}
                <div className="space-y-6">
                  {/* Additional Information */}
                  <Card className="bg-white border border-gray-200 shadow-sm">
                    <CardHeader>
                      <CardTitle className="text-gray-900">Additional Information</CardTitle>
                      <CardDescription>Update notes or link to work order</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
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
                      <CardDescription>Review the information before updating</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Order Number:</span>
                        <span className="font-medium text-gray-900 font-mono">{order.orderNumber}</span>
                      </div>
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
                      Updating...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Update Order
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

