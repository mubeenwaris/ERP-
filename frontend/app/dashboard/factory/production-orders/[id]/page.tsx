'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { PermissionGuard } from '@/components/auth/PermissionGuard'
import {
  useProductionOrder,
  useStartProduction,
  useCompleteProduction,
  useCancelProduction,
  useUpdateProductionOrder,
  type ProductionOrder,
  type UpdateProductionOrderDto,
} from '@/hooks/useProductionOrders'
import type { MaterialIssue, FinishedGoodsBatch } from '@/data/dummy/factory/production-orders'
import { ArrowLeft, Factory, Package, TrendingUp, MapPin, Calendar, User, CheckCircle, XCircle, Loader2, Play, CheckSquare } from 'lucide-react'
import { format } from 'date-fns'
import { userResolver } from '@/lib/user-resolver'

export default function ProductionOrderDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const orderId = params.id as string

  const { data: order, isLoading } = useProductionOrder(orderId)
  const startProductionMutation = useStartProduction()
  const completeProductionMutation = useCompleteProduction()
  const cancelProductionMutation = useCancelProduction()
  const updateOrderMutation = useUpdateProductionOrder()

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { label: string; className: string }> = {
      DRAFT: { label: 'Draft', className: 'bg-gray-100 text-gray-700 border-gray-200' },
      APPROVED: { label: 'Approved', className: 'bg-green-100 text-green-700 border-green-200' },
      PLANNED: { label: 'Planned', className: 'bg-blue-100 text-blue-700 border-blue-200' },
      IN_PROGRESS: { label: 'In Progress', className: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
      COMPLETED: { label: 'Completed', className: 'bg-green-100 text-green-700 border-green-200' },
      CANCELLED: { label: 'Cancelled', className: 'bg-red-100 text-red-700 border-red-200' },
    }
    const badge = badges[status] || badges.DRAFT
    return <Badge className={badge.className}>{badge.label}</Badge>
  }

  const getPriorityBadge = (priority: string) => {
    const badges: Record<string, { label: string; className: string }> = {
      LOW: { label: 'Low', className: 'bg-gray-100 text-gray-700 border-gray-200' },
      MEDIUM: { label: 'Medium', className: 'bg-blue-100 text-blue-700 border-blue-200' },
      HIGH: { label: 'High', className: 'bg-orange-100 text-orange-700 border-orange-200' },
      URGENT: { label: 'Urgent', className: 'bg-red-100 text-red-700 border-red-200' },
    }
    const badge = badges[priority] || badges.MEDIUM
    return <Badge className={badge.className}>{badge.label}</Badge>
  }

  const handlePlanOrder = async () => {
    if (!order) return
    try {
      const payload: UpdateProductionOrderDto = { status: 'PLANNED' }
      await updateOrderMutation.mutateAsync({ id: order.id, data: payload })
    } catch (error) {
      console.error('Error planning production order:', error)
    }
  }

  const handleApproveOrder = async () => {
    if (!order) return
    try {
      const payload: UpdateProductionOrderDto = { status: 'APPROVED' }
      await updateOrderMutation.mutateAsync({ id: order.id, data: payload })
    } catch (error) {
      console.error('Error approving production order:', error)
    }
  }

  const handleStartProduction = async () => {
    if (!order) return
    try {
      await startProductionMutation.mutateAsync(order.id)
    } catch (error) {
      console.error('Error starting production:', error)
    }
  }

  const handleCompleteProduction = async () => {
    if (!order) return
    try {
      await completeProductionMutation.mutateAsync({
        id: order.id,
        completedQuantity: order.completedQuantity || order.plannedQuantity,
      })
    } catch (error) {
      console.error('Error completing production:', error)
    }
  }

  const handleCancelProduction = async () => {
    if (!order) return
    try {
      await cancelProductionMutation.mutateAsync(order.id)
    } catch (error) {
      console.error('Error cancelling production order:', error)
    }
  }

  if (isLoading) {
    return (
      <ProtectedRoute requiredPermission="production-orders.view">
        <div className="factory-section">
          <div className="factory-page-container">
            <div className="flex items-center justify-center h-64">
              <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
            </div>
          </div>
        </div>
      </ProtectedRoute>
    )
  }

  if (!order) {
    return (
      <ProtectedRoute requiredPermission="production-orders.view">
        <div className="factory-section">
          <div className="factory-page-container">
            <div className="text-center py-12">
              <Factory className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-900 font-medium">Production order not found</p>
              <Button
                onClick={() => router.push('/dashboard/production-orders')}
                className="mt-4 bg-green-600 hover:bg-green-700 text-white"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Production Orders
              </Button>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute requiredPermission="production-orders.view">
      <div className="factory-section">
        <div className="factory-page-container">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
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
                    {order.orderNumber}
                  </h1>
                  <p className="text-gray-600 mt-1">{order.product?.name || 'Unknown Product'}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {getStatusBadge(order.status)}
                {getPriorityBadge(order.priority)}
                {order.status === 'DRAFT' && (
                  <PermissionGuard requiredPermission="production-orders.update">
                    <Button
                      onClick={handleApproveOrder}
                      disabled={updateOrderMutation.isPending}
                      className="bg-green-600 hover:bg-green-700 text-white"
                    >
                      <CheckCircle className="mr-2 h-4 w-4" />
                      Approve Order
                    </Button>
                  </PermissionGuard>
                )}
                {order.status === 'APPROVED' && (
                  <PermissionGuard requiredPermission="production-orders.update">
                    <Button
                      onClick={handlePlanOrder}
                      disabled={updateOrderMutation.isPending}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <Play className="mr-2 h-4 w-4" />
                      Plan Order
                    </Button>
                  </PermissionGuard>
                )}
                {order.status === 'PLANNED' && (
                  <PermissionGuard requiredPermission="production-orders.update">
                    <Button
                      onClick={handleStartProduction}
                      disabled={startProductionMutation.isPending}
                      className="bg-green-600 hover:bg-green-700 text-white"
                    >
                      <Play className="mr-2 h-4 w-4" />
                      Start Production
                    </Button>
                  </PermissionGuard>
                )}
                {order.status === 'IN_PROGRESS' && (
                  <PermissionGuard requiredPermission="production-orders.update">
                    <Button
                      onClick={handleCompleteProduction}
                      disabled={completeProductionMutation.isPending}
                      className="bg-green-600 hover:bg-green-700 text-white"
                    >
                      <CheckSquare className="mr-2 h-4 w-4" />
                      Complete Production
                    </Button>
                  </PermissionGuard>
                )}
                {(order.status === 'DRAFT' ||
                  order.status === 'APPROVED' ||
                  order.status === 'PLANNED' ||
                  order.status === 'IN_PROGRESS') && (
                    <PermissionGuard requiredPermission="production-orders.update">
                      <Button
                        variant="outline"
                        onClick={handleCancelProduction}
                        disabled={cancelProductionMutation.isPending}
                        className="border-red-600 text-red-600 hover:bg-red-50"
                      >
                        <XCircle className="mr-2 h-4 w-4" />
                        Cancel Order
                      </Button>
                    </PermissionGuard>
                  )}
              </div>
            </div>

            {/* Progress Card */}
            <Card className="bg-white border border-gray-200">
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Production Progress</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">
                        {order.progress.percentage}%
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Completed / Planned</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">
                        {order.completedQuantity.toLocaleString()} / {order.plannedQuantity.toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div
                      className="bg-green-600 h-4 rounded-full transition-all"
                      style={{ width: `${order.progress?.percentage ?? 0}%` }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Tabs */}
            <Tabs defaultValue="overview" className="space-y-6">
              <TabsList className="bg-white border border-gray-200">
                <TabsTrigger
                  value="overview"
                  className="data-[state=active]:bg-green-50 data-[state=active]:text-green-700 data-[state=active]:border-green-200"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger
                  value="materials"
                  className="data-[state=active]:bg-green-50 data-[state=active]:text-green-700 data-[state=active]:border-green-200"
                >
                  Materials
                </TabsTrigger>
                <TabsTrigger
                  value="production"
                  className="data-[state=active]:bg-green-50 data-[state=active]:text-green-700 data-[state=active]:border-green-200"
                >
                  Production
                </TabsTrigger>
                <TabsTrigger
                  value="finished-goods"
                  className="data-[state=active]:bg-green-50 data-[state=active]:text-green-700 data-[state=active]:border-green-200"
                >
                  Finished Goods
                </TabsTrigger>
                <TabsTrigger
                  value="history"
                  className="data-[state=active]:bg-green-50 data-[state=active]:text-green-700 data-[state=active]:border-green-200"
                >
                  History
                </TabsTrigger>
              </TabsList>

              {/* Overview Tab */}
              <TabsContent value="overview" className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Basic Information */}
                  <Card className="bg-white border border-gray-200">
                    <CardHeader>
                      <CardTitle className="text-gray-900">Basic Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <p className="text-sm text-gray-600">Order Number</p>
                        <p className="text-gray-900 font-medium font-mono">{order.orderNumber}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Product</p>
                        <p className="text-gray-900 font-medium">{order.product?.name || 'Unknown'}</p>
                        <p className="text-sm text-gray-500">{order.product?.sku || ''}</p>
                      </div>
                      {order.workOrder && (
                        <div>
                          <p className="text-sm text-gray-600">Work Order</p>
                          <p className="text-gray-900 font-medium">{order.workOrder.orderNumber}</p>
                        </div>
                      )}
                      <div>
                        <p className="text-sm text-gray-600">Planned Quantity</p>
                        <p className="text-gray-900 font-medium">{order.plannedQuantity.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Completed Quantity</p>
                        <p className="text-gray-900 font-medium">{order.completedQuantity.toLocaleString()}</p>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Plant & Schedule */}
                  <Card className="bg-white border border-gray-200">
                    <CardHeader>
                      <CardTitle className="text-gray-900">Plant & Schedule</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <MapPin className="h-4 w-4 text-gray-500" />
                          <p className="text-sm text-gray-600">Plant</p>
                        </div>
                        <p className="text-gray-900 font-medium">{order.plant?.name || 'Unknown'}</p>
                        <p className="text-sm text-gray-500">{order.plant?.code || ''}</p>
                      </div>
                      {order.productionLine && (
                        <div>
                          <p className="text-sm text-gray-600">Production Line</p>
                          <p className="text-gray-900 font-medium">{order.productionLine.name}</p>
                          <p className="text-sm text-gray-500">{order.productionLine.code}</p>
                        </div>
                      )}
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Calendar className="h-4 w-4 text-gray-500" />
                          <p className="text-sm text-gray-600">Planned Start</p>
                        </div>
                        <p className="text-gray-900">{order.plannedStartDate ? format(new Date(order.plannedStartDate), 'PPp') : 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Planned End</p>
                        <p className="text-gray-900">{order.plannedEndDate ? format(new Date(order.plannedEndDate), 'PPp') : 'N/A'}</p>
                      </div>
                      {order.startDate && (
                        <div>
                          <p className="text-sm text-gray-600">Actual Start</p>
                          <p className="text-gray-900">{order.startDate ? format(new Date(order.startDate), 'PPp') : 'N/A'}</p>
                        </div>
                      )}
                      {order.endDate && (
                        <div>
                          <p className="text-sm text-gray-600">Actual End</p>
                          <p className="text-gray-900">{order.endDate ? format(new Date(order.endDate), 'PPp') : 'N/A'}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {order.notes && (
                  <Card className="bg-white border border-gray-200">
                    <CardHeader>
                      <CardTitle className="text-gray-900">Notes</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-gray-700">{order.notes}</p>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              {/* Materials Tab */}
              <TabsContent value="materials" className="space-y-6">
                <Card className="bg-white border border-gray-200">
                  <CardHeader>
                    <CardTitle className="text-gray-900">Material Issues</CardTitle>
                    <CardDescription>Materials issued for this production order</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {order.materialIssues.length > 0 ? (
                      <Table>
                        <TableHeader>
                          <TableRow className="border-gray-200 bg-gray-50">
                            <TableHead className="text-gray-700 font-semibold">Material</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Batch</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Required</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Issued</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Warehouse</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {order.materialIssues.map((issue: MaterialIssue) => (
                            <TableRow key={issue.id} className="border-gray-200 hover:bg-gray-50">
                              <TableCell className="font-medium text-gray-900">
                                {issue.material.name}
                                <p className="text-sm text-gray-500">{(issue.material as any).code || issue.material.sku}</p>
                              </TableCell>
                              <TableCell className="text-gray-600 font-mono">
                                {issue.batch?.batchNumber || '-'}
                              </TableCell>
                              <TableCell className="text-gray-600">
                                {issue.requiredQuantity.toLocaleString()} {issue.material.unit}
                              </TableCell>
                              <TableCell className="text-gray-600">
                                {issue.issuedQuantity.toLocaleString()} {issue.material.unit}
                              </TableCell>
                              <TableCell className="text-gray-600">
                                {issue.warehouse?.name || '-'}
                              </TableCell>
                              <TableCell>
                                {issue.issuedQuantity > 0 ? (
                                  <Badge className="bg-green-100 text-green-700 border-green-200">
                                    Issued
                                  </Badge>
                                ) : (
                                  <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200">
                                    Pending
                                  </Badge>
                                )}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    ) : (
                      <div className="text-center py-8">
                        <p className="text-gray-600">No material issues found</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Production Tab */}
              <TabsContent value="production" className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card className="bg-white border border-gray-200">
                    <CardHeader className="pb-2">
                      <CardDescription className="text-gray-600">Quality Checks</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-gray-900">{order.progress.qualityChecks}</div>
                    </CardContent>
                  </Card>
                  <Card className="bg-white border border-gray-200">
                    <CardHeader className="pb-2">
                      <CardDescription className="text-gray-600">Waste Records</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-gray-900">{order.progress.wasteRecords}</div>
                    </CardContent>
                  </Card>
                  <Card className="bg-white border border-gray-200">
                    <CardHeader className="pb-2">
                      <CardDescription className="text-gray-600">Waste Quantity</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-gray-900">{order.progress.wasteQuantity.toLocaleString()}</div>
                    </CardContent>
                  </Card>
                </div>
                <Card className="bg-white border border-gray-200">
                  <CardHeader>
                    <CardTitle className="text-gray-900">Production Progress</CardTitle>
                    <CardDescription>Last updated: {order.progress.lastUpdated ? format(new Date(order.progress.lastUpdated), 'PPp') : 'N/A'}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">Progress</span>
                        <span className="text-gray-900 font-medium">{order.progress.percentage}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-4">
                        <div
                          className="bg-green-600 h-4 rounded-full"
                          style={{ width: `${order.progress.percentage}%` }}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Finished Goods Tab */}
              <TabsContent value="finished-goods" className="space-y-6">
                <Card className="bg-white border border-gray-200">
                  <CardHeader>
                    <CardTitle className="text-gray-900">Finished Goods Batches</CardTitle>
                    <CardDescription>Batches created from this production order</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {(order.finishedGoodsBatches?.length ?? 0) > 0 ? (
                      <Table>
                        <TableHeader>
                          <TableRow className="border-gray-200 bg-gray-50">
                            <TableHead className="text-gray-700 font-semibold">Batch Number</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Quantity</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Warehouse</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Created At</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {order.finishedGoodsBatches?.map((batch: FinishedGoodsBatch) => (
                            <TableRow key={batch.id} className="border-gray-200 hover:bg-gray-50">
                              <TableCell className="font-medium text-gray-900 font-mono">
                                {batch.batchNumber}
                              </TableCell>
                              <TableCell className="text-gray-600">
                                {batch.quantity.toLocaleString()}
                              </TableCell>
                              <TableCell className="text-gray-600">
                                {batch.warehouse?.name || '-'}
                              </TableCell>
                              <TableCell className="text-gray-600">
                                {batch.createdAt ? format(new Date(batch.createdAt), 'PPp') : 'N/A'}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    ) : (
                      <div className="text-center py-8">
                        <p className="text-gray-600">No finished goods batches created yet</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* History Tab */}
              <TabsContent value="history" className="space-y-6">
                <Card className="bg-white border border-gray-200">
                  <CardHeader>
                    <CardTitle className="text-gray-900">Order History</CardTitle>
                    <CardDescription>Status changes and activity log</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-start gap-4 pb-4 border-b border-gray-200">
                        <div className="flex-shrink-0">
                          <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          </div>
                        </div>
                        <div className="flex-1">
                          <p className="text-gray-900 font-medium">Order Created</p>
                          <p className="text-sm text-gray-600">
                            Created by {userResolver.getUserName(order.createdById || '')} on {order.createdAt ? format(new Date(order.createdAt), 'PPp') : 'N/A'}
                          </p>
                        </div>
                      </div>
                      {order.startDate && (
                        <div className="flex items-start gap-4 pb-4 border-b border-gray-200">
                          <div className="flex-shrink-0">
                            <div className="w-8 h-8 rounded-full bg-yellow-100 flex items-center justify-center">
                              <Play className="h-4 w-4 text-yellow-600" />
                            </div>
                          </div>
                          <div className="flex-1">
                            <p className="text-gray-900 font-medium">Production Started</p>
                            <p className="text-sm text-gray-600">
                              Started on {order.startDate ? format(new Date(order.startDate), 'PPp') : 'N/A'}
                            </p>
                          </div>
                        </div>
                      )}
                      {order.endDate && (
                        <div className="flex items-start gap-4">
                          <div className="flex-shrink-0">
                            <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                              <CheckSquare className="h-4 w-4 text-green-600" />
                            </div>
                          </div>
                          <div className="flex-1">
                            <p className="text-gray-900 font-medium">Production Completed</p>
                            <p className="text-sm text-gray-600">
                              Completed on {order.endDate ? format(new Date(order.endDate), 'PPp') : 'N/A'}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  )
}

