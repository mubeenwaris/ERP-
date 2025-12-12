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
  useMaterialTransfer,
  useReceiveMaterialTransfer,
  useCompleteMaterialTransfer,
  type MaterialTransferStatus,
} from '@/hooks/useMaterialTransfers'
import { toast } from 'react-hot-toast'
import { ArrowLeft, Loader2, Package, CheckCircle, MapPin, Calendar, User, ArrowLeftRight } from 'lucide-react'
import { format } from 'date-fns'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function MaterialTransferDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const transferId = params.id as string

  const { data: transfer, isLoading } = useMaterialTransfer(transferId)
  const receiveMutation = useReceiveMaterialTransfer()
  const completeMutation = useCompleteMaterialTransfer()

  const [showReceiveDialog, setShowReceiveDialog] = useState(false)
  const [receivedQuantities, setReceivedQuantities] = useState<Record<string, number>>({})

  const getStatusBadge = (status: MaterialTransferStatus) => {
    const badges: Record<MaterialTransferStatus, { label: string; className: string }> = {
      PENDING: { label: 'Pending', className: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
      IN_TRANSIT: { label: 'In Transit', className: 'bg-blue-100 text-blue-700 border-blue-200' },
      RECEIVED: { label: 'Received', className: 'bg-green-100 text-green-700 border-green-200' },
      COMPLETED: { label: 'Completed', className: 'bg-gray-100 text-gray-700 border-gray-200' },
      CANCELLED: { label: 'Cancelled', className: 'bg-red-100 text-red-700 border-red-200' },
    }
    const badge = badges[status] || badges.PENDING
    return <Badge className={badge.className}>{badge.label}</Badge>
  }

  const handleReceive = async () => {
    if (!transfer) return

    const items = transfer.items.map((item: any) => ({
      itemId: item.id,
      receivedQuantity: receivedQuantities[item.id] || item.quantity,
      notes: '',
    }))

    try {
      await receiveMutation.mutateAsync({ id: transferId, data: { items } })
      toast.success('Transfer received successfully')
      setShowReceiveDialog(false)
      setReceivedQuantities({})
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to receive transfer')
    }
  }

  const handleComplete = async () => {
    try {
      await completeMutation.mutateAsync(transferId)
      toast.success('Transfer completed successfully')
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to complete transfer')
    }
  }

  if (isLoading) {
    return (
      <ProtectedRoute requiredPermission="material-transfers.view">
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

  if (!transfer) {
    return (
      <ProtectedRoute requiredPermission="material-transfers.view">
        <div className="factory-section">
          <div className="factory-page-container">
            <div className="text-center py-12">
              <Package className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-900 font-medium">Material transfer not found</p>
              <Button
                onClick={() => router.push('/dashboard/factory/material-transfers')}
                className="mt-4 bg-green-600 hover:bg-green-700 text-white"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Transfers
              </Button>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute requiredPermission="material-transfers.view">
      <div className="factory-section">
        <div className="factory-page-container">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button
                  variant="ghost"
                  onClick={() => router.push('/dashboard/factory/material-transfers')}
                  className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back
                </Button>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">{transfer.transferNumber}</h1>
                  <p className="text-gray-600 mt-1">
                    {transfer.fromWarehouse.name} → {transfer.toWarehouse.name}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                {transfer.status === 'IN_TRANSIT' && (
                  <PermissionGuard requiredPermission="material-transfers.receive">
                    <Button
                      onClick={() => {
                        // Initialize received quantities with original quantities
                        const initialQuantities: Record<string, number> = {}
                        transfer.items.forEach((item: any) => {
                          initialQuantities[item.id] = item.quantity
                        })
                        setReceivedQuantities(initialQuantities)
                        setShowReceiveDialog(true)
                      }}
                      disabled={receiveMutation.isPending}
                      className="bg-green-600 hover:bg-green-700 text-white"
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Receive Transfer
                    </Button>
                  </PermissionGuard>
                )}
                {transfer.status === 'RECEIVED' && (
                  <PermissionGuard requiredPermission="material-transfers.complete">
                    <Button
                      onClick={handleComplete}
                      disabled={completeMutation.isPending}
                      className="bg-green-600 hover:bg-green-700 text-white"
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Complete Transfer
                    </Button>
                  </PermissionGuard>
                )}
              </div>
            </div>

            {/* Status Card */}
            <Card className="factory-stat-card border-green-200">
              <CardHeader className="pb-2">
                <CardDescription className="text-gray-600">Status</CardDescription>
              </CardHeader>
              <CardContent>
                {getStatusBadge(transfer.status)}
              </CardContent>
            </Card>

            {/* Main Content */}
            <Tabs defaultValue="overview" className="space-y-4">
              <TabsList className="bg-white border border-gray-200">
                <TabsTrigger 
                  value="overview"
                  className="data-[state=active]:bg-green-50 data-[state=active]:text-green-700"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="items"
                  className="data-[state=active]:bg-green-50 data-[state=active]:text-green-700"
                >
                  Items ({transfer.itemsCount})
                </TabsTrigger>
              </TabsList>

              {/* Overview Tab */}
              <TabsContent value="overview" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Transfer Information */}
                  <Card className="factory-light-card">
                    <CardHeader>
                      <CardTitle className="text-gray-900">Transfer Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Transfer Number</p>
                        <p className="text-gray-900 font-mono font-semibold">{transfer.transferNumber}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1 flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          From Location
                        </p>
                        <p className="text-gray-900 font-medium">{transfer.fromWarehouse.name}</p>
                        {transfer.fromZone && (
                          <p className="text-gray-600 text-sm">Zone: {transfer.fromZone.name}</p>
                        )}
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1 flex items-center gap-2">
                          <ArrowLeftRight className="h-4 w-4" />
                          To Location
                        </p>
                        <p className="text-gray-900 font-medium">{transfer.toWarehouse.name}</p>
                        {transfer.toZone && (
                          <p className="text-gray-600 text-sm">Zone: {transfer.toZone.name}</p>
                        )}
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1 flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          Transfer Date
                        </p>
                        <p className="text-gray-900">{format(new Date(transfer.transferDate), 'MMM dd, yyyy HH:mm')}</p>
                      </div>
                      {transfer.expectedDeliveryDate && (
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Expected Delivery</p>
                          <p className="text-gray-900">{format(new Date(transfer.expectedDeliveryDate), 'MMM dd, yyyy')}</p>
                        </div>
                      )}
                      {transfer.receivedDate && (
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Received Date</p>
                          <p className="text-gray-900">{format(new Date(transfer.receivedDate), 'MMM dd, yyyy HH:mm')}</p>
                        </div>
                      )}
                      {transfer.notes && (
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Notes</p>
                          <p className="text-gray-900 text-sm">{transfer.notes}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Created By */}
                  <Card className="factory-light-card">
                    <CardHeader>
                      <CardTitle className="text-gray-900">Created By</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <p className="text-sm text-gray-600 mb-1 flex items-center gap-2">
                          <User className="h-4 w-4" />
                          Created By
                        </p>
                        <p className="text-gray-900 font-medium">{transfer.createdBy.name}</p>
                        <p className="text-gray-600 text-sm">{transfer.createdBy.email}</p>
                        <p className="text-gray-600 text-sm mt-1">
                          {format(new Date(transfer.createdAt), 'MMM dd, yyyy HH:mm')}
                        </p>
                      </div>
                      {transfer.receivedBy && (
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Received By</p>
                          <p className="text-gray-900 font-medium">{transfer.receivedBy.name}</p>
                          <p className="text-gray-600 text-sm">{transfer.receivedBy.email}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Items Tab */}
              <TabsContent value="items" className="space-y-4">
                <Card className="factory-light-card">
                  <CardHeader>
                    <CardTitle className="text-gray-900">Transfer Items</CardTitle>
                    <CardDescription className="text-gray-600">
                      {transfer.itemsCount} item{transfer.itemsCount !== 1 ? 's' : ''} • Total: {transfer.totalQuantity.toLocaleString()}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="border-gray-200 bg-gray-50">
                            <TableHead className="text-gray-700 font-semibold">Product</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Batch</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Quantity</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Received Qty</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Unit</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Notes</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {transfer.items.map((item: any) => (
                            <TableRow key={item.id} className="border-gray-200 hover:bg-gray-50">
                              <TableCell className="font-medium text-gray-900">
                                {item.product.name}
                              </TableCell>
                              <TableCell className="text-gray-600 font-mono text-sm">
                                {item.batch?.batchNumber || '-'}
                              </TableCell>
                              <TableCell className="text-gray-900 font-semibold">
                                {item.quantity.toLocaleString()}
                              </TableCell>
                              <TableCell className="text-gray-900 font-semibold">
                                {item.receivedQuantity !== undefined ? (
                                  <span className={item.receivedQuantity === item.quantity ? 'text-green-600' : 'text-orange-600'}>
                                    {item.receivedQuantity.toLocaleString()}
                                  </span>
                                ) : (
                                  <span className="text-gray-400">-</span>
                                )}
                              </TableCell>
                              <TableCell className="text-gray-600">
                                {item.unit}
                              </TableCell>
                              <TableCell className="text-gray-600 text-sm">
                                {item.notes || '-'}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            {/* Receive Dialog */}
            <Dialog open={showReceiveDialog} onOpenChange={setShowReceiveDialog}>
              <DialogContent className="bg-white max-w-2xl">
                <DialogHeader>
                  <DialogTitle className="text-gray-900">Receive Transfer</DialogTitle>
                  <DialogDescription className="text-gray-600">
                    Verify and update received quantities for each item
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto">
                  {transfer.items.map((item: any) => (
                    <div key={item.id} className="space-y-2 p-4 border border-gray-200 rounded-lg">
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-medium text-gray-900">{item.product.name}</p>
                          <p className="text-sm text-gray-600">Expected: {item.quantity.toLocaleString()} {item.unit}</p>
                        </div>
                      </div>
                      <div>
                        <Label htmlFor={`received-${item.id}`} className="text-gray-700">Received Quantity *</Label>
                        <Input
                          id={`received-${item.id}`}
                          type="number"
                          min="0"
                          step="0.01"
                          value={receivedQuantities[item.id] || item.quantity}
                          onChange={(e) => setReceivedQuantities({
                            ...receivedQuantities,
                            [item.id]: parseFloat(e.target.value) || 0,
                          })}
                          className="mt-1 border-gray-300"
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowReceiveDialog(false)
                      setReceivedQuantities({})
                    }}
                    className="border-gray-300"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleReceive}
                    disabled={receiveMutation.isPending}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    {receiveMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Receiving...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Confirm Receive
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  )
}

