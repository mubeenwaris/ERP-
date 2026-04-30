'use client'

import { useRouter, useParams } from 'next/navigation'
import { usePurchase, useDeletePurchase } from '@/hooks/usePurchases'
import { apiClient } from '@/lib/api-client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import {
  ArrowLeft,
  Edit,
  Trash2,
  Package,
  Download,
  DollarSign,
  Truck,
  Loader2,
  CheckCircle,
  Printer
} from 'lucide-react'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { format } from 'date-fns'
import { toast } from 'react-hot-toast'
import { useState } from 'react'
import Link from 'next/link'
import { userResolver } from '@/lib/user-resolver'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import ReceiveOrderModal from '../components/receive-order-modal'

export default function PurchaseOrderDetailPage() {
  const router = useRouter()
  const params = useParams()
  const id = params?.id as string
  const { data: purchaseOrder, isLoading, error } = usePurchase(id)
  const deleteMutation = useDeletePurchase()
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [showReceiveModal, setShowReceiveModal] = useState(false)

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'PENDING': return 'bg-yellow-100 text-yellow-700 border-yellow-200'
      case 'RECEIVED': return 'bg-green-100 text-green-700 border-green-200'
      case 'PARTIAL': return 'bg-blue-100 text-blue-700 border-blue-200'
      case 'CANCELLED': return 'bg-red-100 text-red-700 border-red-200'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const getPaymentStatusStyle = (status: string) => {
    switch (status) {
      case 'PENDING': return 'bg-gray-100 text-gray-700 border-gray-200'
      case 'PARTIAL': return 'bg-yellow-100 text-yellow-700 border-yellow-200'
      case 'PAID': return 'bg-green-100 text-green-700 border-green-200'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(id)
      toast.success('Purchase order deleted successfully')
      router.push('/dashboard/purchases')
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to delete purchase order')
    }
  }


  const handlePrintPDF = async () => {
    try {
      const response = await apiClient.get(`/purchases/${id}/pdf`, {
        responseType: 'blob',
      })
      const blob = new Blob([response.data], { type: 'application/pdf' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `purchase-order-${purchaseOrder.orderNumber}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      toast.error('Failed to generate PDF')
    }
  }

  if (isLoading) {
    return (
      <ProtectedRoute>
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

  if (error || !purchaseOrder) {
    return (
      <ProtectedRoute>
        <div className="factory-section">
          <div className="factory-page-container">
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <p className="text-red-500 mb-4">Purchase order not found</p>
                <Button onClick={() => router.push('/dashboard/purchases')}>
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Purchases
                </Button>
              </div>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    )
  }

  const canEdit = purchaseOrder.status === 'PENDING' || purchaseOrder.status === 'PARTIAL'
  const canReceive = purchaseOrder.status === 'PENDING' || purchaseOrder.status === 'PARTIAL'
  const canDelete = purchaseOrder.status === 'PENDING' || purchaseOrder.status === 'CANCELLED'

  return (
    <ProtectedRoute>
      <div className="factory-section">
        <div className="factory-page-container">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="flex items-center gap-4">
                <Button
                  variant="ghost"
                  onClick={() => router.push('/dashboard/purchases')}
                  className="text-gray-600 hover:text-gray-900"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back
                </Button>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                    <Package className="h-8 w-8 text-green-600" />
                    {purchaseOrder.orderNumber}
                  </h1>
                  <p className="text-gray-600 mt-1">
                    Purchase Order Details
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={handlePrintPDF}
                  className="border-gray-300"
                >
                  <Printer className="h-4 w-4 mr-2" />
                  Print PDF
                </Button>
                {canEdit && (
                  <Link href={`/dashboard/purchases/${id}/edit`}>
                    <Button variant="outline" className="border-gray-300">
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                  </Link>
                )}
                {canReceive && (
                  <Button
                    variant="outline"
                    onClick={() => setShowReceiveModal(true)}
                    className="border-green-300 text-green-700 hover:bg-green-50"
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Mark Received
                  </Button>
                )}
                {canDelete && (
                  <Button
                    variant="outline"
                    onClick={() => setShowDeleteDialog(true)}
                    className="border-red-300 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </Button>
                )}
              </div>
            </div>

            {/* Order Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="bg-white border border-gray-200 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">Order Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Order Number</p>
                      <p className="font-medium text-gray-900">{purchaseOrder.orderNumber}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Order Date</p>
                      <p className="font-medium text-gray-900">
                        {format(new Date(purchaseOrder.orderDate), 'MMM dd, yyyy')}
                      </p>
                    </div>
                    {purchaseOrder.expectedDate && (
                      <div>
                        <p className="text-sm text-gray-500">Expected Date</p>
                        <p className="font-medium text-gray-900">
                          {format(new Date(purchaseOrder.expectedDate), 'MMM dd, yyyy')}
                        </p>
                      </div>
                    )}
                    <div>
                      <p className="text-sm text-gray-500">Status</p>
                      <Badge className={`font-medium ${getStatusStyle(purchaseOrder.status)}`}>
                        {purchaseOrder.status}
                      </Badge>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Payment Status</p>
                      <Badge className={`font-medium ${getPaymentStatusStyle(purchaseOrder.paymentStatus)}`}>
                        {purchaseOrder.paymentStatus}
                      </Badge>
                    </div>
                    {purchaseOrder.referenceNo && (
                      <div>
                        <p className="text-sm text-gray-500">Reference Number</p>
                        <p className="font-medium text-gray-900">{purchaseOrder.referenceNo}</p>
                      </div>
                    )}
                  </div>
                  {purchaseOrder.remarks && (
                    <div>
                      <p className="text-sm text-gray-500">Remarks</p>
                      <p className="text-gray-900">{purchaseOrder.remarks}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="bg-white border border-gray-200 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Truck className="h-5 w-5 text-green-600" />
                    Supplier Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-sm text-gray-500">Supplier Name</p>
                    <Link href={`/dashboard/suppliers/${purchaseOrder.supplier.id}`}>
                      <p className="font-medium text-gray-900 hover:text-green-600 cursor-pointer">
                        {purchaseOrder.supplier.name}
                      </p>
                    </Link>
                  </div>
                  {purchaseOrder.supplier.contactPerson && (
                    <div>
                      <p className="text-sm text-gray-500">Contact Person</p>
                      <p className="font-medium text-gray-900">{purchaseOrder.supplier.contactPerson}</p>
                    </div>
                  )}
                  {purchaseOrder.supplier.email && (
                    <div>
                      <p className="text-sm text-gray-500">Email</p>
                      <p className="font-medium text-gray-900">{purchaseOrder.supplier.email}</p>
                    </div>
                  )}
                  {purchaseOrder.supplier.phone && (
                    <div>
                      <p className="text-sm text-gray-500">Phone</p>
                      <p className="font-medium text-gray-900">{purchaseOrder.supplier.phone}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Items Table */}
            <Card className="bg-white border border-gray-200 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Package className="h-5 w-5 text-green-600" />
                  Order Items
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50 border-gray-200">
                      <TableHead className="font-semibold text-gray-700">Product</TableHead>
                      <TableHead className="font-semibold text-gray-700">SKU</TableHead>
                      <TableHead className="font-semibold text-gray-700">Quantity</TableHead>
                      <TableHead className="font-semibold text-gray-700">Cost Price</TableHead>
                      <TableHead className="font-semibold text-gray-700">Retail Price</TableHead>
                      <TableHead className="font-semibold text-gray-700 text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {purchaseOrder.items.map((item: any) => (
                      <TableRow key={item.id} className="border-gray-100">
                        <TableCell className="font-medium text-gray-900">
                          {item.product.name}
                        </TableCell>
                        <TableCell className="text-gray-600">{item.product.sku}</TableCell>
                        <TableCell className="text-gray-600">
                          {item.quantity} {item.product.uom?.symbol || ''}
                        </TableCell>
                        <TableCell className="text-gray-600">
                          Rs. {Number(item.costPrice).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </TableCell>
                        <TableCell className="text-gray-600">
                          Rs. {Number(item.retailPrice).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </TableCell>
                        <TableCell className="font-medium text-gray-900 text-right">
                          Rs. {Number(item.totalPrice).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <div className="mt-4 flex justify-end">
                  <div className="w-64 space-y-2">
                    <div className="flex justify-between text-gray-600">
                      <span>Subtotal:</span>
                      <span>Rs. {Number(purchaseOrder.totalAmount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                    </div>
                    {purchaseOrder.amountPaid > 0 && (
                      <div className="flex justify-between text-gray-600">
                        <span>Amount Paid:</span>
                        <span>Rs. {Number(purchaseOrder.amountPaid).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-lg text-gray-900 pt-2 border-t">
                      <span>Total:</span>
                      <span>Rs. {Number(purchaseOrder.totalAmount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                    </div>
                    {purchaseOrder.amountPaid > 0 && (
                      <div className="flex justify-between text-gray-600">
                        <span>Balance:</span>
                        <span className={Number(purchaseOrder.totalAmount) - Number(purchaseOrder.amountPaid) > 0 ? 'text-red-600' : 'text-green-600'}>
                          Rs. {(Number(purchaseOrder.totalAmount) - Number(purchaseOrder.amountPaid)).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Created By */}
            <Card className="bg-white border border-gray-200 shadow-sm">
              <CardContent className="pt-6">
                <div className="text-sm text-gray-500">
                  Created by {userResolver.getUserName(purchaseOrder.createdById || '')} on {format(new Date(purchaseOrder.createdAt), 'MMM dd, yyyy hh:mm a')}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Purchase Order</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this purchase order? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Receive Order Modal with Warehouse/Zone Selection */}
      {purchaseOrder && (
        <ReceiveOrderModal
          isOpen={showReceiveModal}
          onClose={() => setShowReceiveModal(false)}
          purchaseOrder={{
            id: purchaseOrder.id,
            orderNumber: purchaseOrder.orderNumber,
            expectedDate: purchaseOrder.expectedDate,
            status: purchaseOrder.status,
            supplier: purchaseOrder.supplier,
          }}
        />
      )}
    </ProtectedRoute>
  )
}

