'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ArrowLeft, Package, Calendar, User, MapPin, Warehouse, FileText, DollarSign } from 'lucide-react'
import { format } from 'date-fns'
import { apiClient } from '@/lib/api-client'
import { useSalesOrder } from '@/hooks/useSalesOrders'
import Link from 'next/link'
import { AddPaymentDialog } from '@/components/sales/AddPaymentDialog'

export default function SalesOrderDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const saleId = params?.id as string

  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false)

  const { data: sale, isLoading, error } = useSalesOrder(saleId)

  // Fetch stock ledger entries for this sale to get batch information
  const { data: stockLedgerData } = useQuery({
    queryKey: ['stock-ledger', 'sale', saleId],
    queryFn: async () => {
      if (!saleId) return null
      try {
        const { data: response } = await apiClient.get(`/stock-ledger?referenceType=SALE&referenceId=${saleId}`)
        const responseData = response?.data || response
        return Array.isArray(responseData?.data) ? responseData.data : (Array.isArray(responseData) ? responseData : [])
      } catch (error) {
        console.error('Error fetching stock ledger:', error)
        return []
      }
    },
    enabled: !!saleId,
    retry: 1,
  })

  const stockLedgerEntries = stockLedgerData || []

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { label: string; className: string }> = {
      DRAFT: { label: 'Draft', className: 'bg-gray-100 text-gray-700 border-gray-200' },
      COMPLETED: { label: 'Completed', className: 'bg-green-100 text-green-700 border-green-200' },
      PARTIAL: { label: 'Partial', className: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
      CREDIT: { label: 'Credit', className: 'bg-blue-100 text-blue-700 border-blue-200' },
      CANCELLED: { label: 'Cancelled', className: 'bg-red-100 text-red-700 border-red-200' },
      REFUNDED: { label: 'Refunded', className: 'bg-orange-100 text-orange-700 border-orange-200' },
    }
    const statusInfo = statusMap[status] || statusMap.DRAFT
    return <Badge className={statusInfo.className}>{statusInfo.label}</Badge>
  }

  const getPaymentBadge = (status: string) => {
    const paymentMap: Record<string, { label: string; className: string }> = {
      PENDING: { label: 'Pending', className: 'bg-gray-100 text-gray-700 border-gray-200' },
      PARTIAL: { label: 'Partial', className: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
      PAID: { label: 'Paid', className: 'bg-green-100 text-green-700 border-green-200' },
      REFUNDED: { label: 'Refunded', className: 'bg-orange-100 text-orange-700 border-orange-200' },
      CANCELLED: { label: 'Cancelled', className: 'bg-red-100 text-red-700 border-red-200' },
    }
    const paymentInfo = paymentMap[status] || paymentMap.PENDING
    return <Badge className={paymentInfo.className}>{paymentInfo.label}</Badge>
  }

  if (isLoading) {
    return (
      <div className="factory-section">
        <div className="factory-page-container">
          <div className="flex items-center justify-center h-64">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-green-600 border-t-transparent"></div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !sale) {
    return (
      <div className="factory-section">
        <div className="factory-page-container">
          <div className="text-center py-12">
            <p className="text-red-600">Error loading sales order</p>
            <Button onClick={() => router.back()} className="mt-4">
              Go Back
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // Group stock ledger entries by product to show batch information
  const productBatches = new Map<string, any[]>()
  stockLedgerEntries.forEach((entry: any) => {
    if (entry.productId && entry.batch) {
      if (!productBatches.has(entry.productId)) {
        productBatches.set(entry.productId, [])
      }
      productBatches.get(entry.productId)?.push(entry)
    }
  })

  return (
    <div className="factory-section">
      <div className="factory-page-container">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                onClick={() => router.back()}
                className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                  <FileText className="h-8 w-8 text-green-600" />
                  Sales Order: {sale.saleNumber || sale.orderNumber || sale.id}
                </h1>
                <p className="text-gray-600 mt-1">
                  {sale.customer?.name ? `Customer: ${sale.customer.name}` : 'Sales Order Details'}
                </p>
              </div>
            </div>
            <div className="flex gap-2 items-center">
              {sale.paymentStatus !== 'PAID' && (
                <Button
                  onClick={() => setIsPaymentDialogOpen(true)}
                  className="bg-green-600 hover:bg-green-700 text-white shadow-sm h-9"
                >
                  <DollarSign className="h-4 w-4 mr-2" />
                  Add Payment
                </Button>
              )}
              {getStatusBadge(sale.status || 'DRAFT')}
              {getPaymentBadge(sale.paymentStatus || 'PENDING')}
            </div>
          </div>

          {/* Order Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="bg-white border-gray-200 shadow-sm">
              <CardHeader>
                <CardTitle className="text-gray-900">Order Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Order Date</p>
                    <p className="font-medium text-gray-900">
                      {sale.saleDate || sale.orderDate
                        ? format(new Date(sale.saleDate || sale.orderDate), 'MMM dd, yyyy')
                        : 'N/A'}
                    </p>
                  </div>
                </div>
                {sale.customer && (
                  <div className="flex items-center gap-3">
                    <User className="h-5 w-5 text-gray-400" />
                    <div>
                      <p className="text-sm text-gray-500">Customer</p>
                      <p className="font-medium text-gray-900">{sale.customer.name}</p>
                      {sale.customer.email && (
                        <p className="text-xs text-gray-500">{sale.customer.email}</p>
                      )}
                    </div>
                  </div>
                )}
                {sale.broker && (
                  <div className="flex items-center gap-3">
                    <User className="h-5 w-5 text-blue-400" />
                    <div>
                      <p className="text-sm text-gray-500">Broker (Sales Rep)</p>
                      <p className="font-medium text-gray-900">{sale.broker.name}</p>
                      <p className="text-xs text-gray-500">Code: {sale.broker.brokerCode}</p>
                    </div>
                  </div>
                )}
                {sale.location && (
                  <div className="flex items-center gap-3">
                    <MapPin className="h-5 w-5 text-gray-400" />
                    <div>
                      <p className="text-sm text-gray-500">Location</p>
                      <p className="font-medium text-gray-900">{sale.location.name}</p>
                    </div>
                  </div>
                )}
                {stockLedgerEntries.length > 0 && stockLedgerEntries[0]?.warehouse && (
                  <div className="flex items-center gap-3">
                    <Warehouse className="h-5 w-5 text-gray-400" />
                    <div>
                      <p className="text-sm text-gray-500">Warehouse</p>
                      <p className="font-medium text-gray-900">
                        {stockLedgerEntries[0].warehouse.name}
                      </p>
                      <Link
                        href={`/dashboard/factory/warehouses/${stockLedgerEntries[0].warehouse.id}`}
                        className="text-xs text-green-600 hover:text-green-700"
                      >
                        View Warehouse →
                      </Link>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="bg-white border-gray-200 shadow-sm">
              <CardHeader>
                <CardTitle className="text-gray-900">Financial Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-medium text-gray-900">
                    ${Number(sale.subtotal || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                {sale.discountAmount > 0 && (
                  <div className="flex justify-between text-red-600">
                    <span>Discount</span>
                    <span>-${Number(sale.discountAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                {sale.taxAmount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Tax ({sale.taxRate || 0}%)</span>
                    <span className="font-medium text-gray-900">
                      ${Number(sale.taxAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}
                <div className="border-t pt-2 flex justify-between">
                  <span className="font-semibold text-gray-900">Total Amount</span>
                  <span className="font-bold text-lg text-gray-900">
                    ${Number(sale.totalAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Amount Paid</span>
                  <span className="font-medium text-green-600">
                    ${Number(sale.amountPaid || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                {Number(sale.totalAmount || 0) - Number(sale.amountPaid || 0) > 0 && (
                  <div className="flex justify-between text-orange-600">
                    <span>Balance</span>
                    <span className="font-medium">
                      ${(Number(sale.totalAmount || 0) - Number(sale.amountPaid || 0)).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Order Items */}
          <Card className="bg-white border-gray-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-gray-900">Order Items</CardTitle>
              <CardDescription>Products and services included in this order</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50 border-gray-200">
                    <TableHead className="font-semibold text-gray-700">Product</TableHead>
                    <TableHead className="font-semibold text-gray-700">SKU</TableHead>
                    <TableHead className="font-semibold text-gray-700">Quantity</TableHead>
                    <TableHead className="font-semibold text-gray-700">Unit Price</TableHead>
                    <TableHead className="font-semibold text-gray-700">Total</TableHead>
                    <TableHead className="font-semibold text-gray-700">Batches</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(sale.saleItems || sale.items || []).map((item: any, index: number) => {
                    const itemBatches = productBatches.get(item.productId || item.product?.id) || []
                    const batchesByQuantity = itemBatches.reduce((acc: any, entry: any) => {
                      const batchId = entry.batch?.id
                      if (batchId) {
                        if (!acc[batchId]) {
                          acc[batchId] = {
                            batchNumber: entry.batch?.batchNumber,
                            expiryDate: entry.batch?.expiryDate,
                            quantity: 0,
                          }
                        }
                        acc[batchId].quantity += Math.abs(entry.quantity || 0)
                      }
                      return acc
                    }, {} as Record<string, any>)

                    return (
                      <TableRow key={item.id || index} className="border-gray-100">
                        <TableCell className="font-medium text-gray-900">
                          {item.itemName || item.product?.name || 'Unknown Product'}
                        </TableCell>
                        <TableCell className="text-gray-600">
                          {item.sku || item.product?.sku || 'N/A'}
                        </TableCell>
                        <TableCell className="text-gray-900">
                          {Number(item.quantity || 0).toLocaleString()}
                        </TableCell>
                        <TableCell className="text-gray-900">
                          ${Number(item.unitPrice || item.sellingPrice || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </TableCell>
                        <TableCell className="font-medium text-gray-900">
                          ${Number(item.lineTotal || item.totalPrice || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </TableCell>
                        <TableCell>
                          {Object.keys(batchesByQuantity).length > 0 ? (
                            <div className="space-y-1">
                              {Object.values(batchesByQuantity).map((batch: any, idx: number) => (
                                <div key={idx} className="text-xs">
                                  <Badge variant="outline" className="text-xs mr-1">
                                    {batch.batchNumber}
                                  </Badge>
                                  <span className="text-gray-600">
                                    Qty: {batch.quantity.toLocaleString()}
                                  </span>
                                  {batch.expiryDate && (
                                    <span className="text-gray-500 ml-2">
                                      Exp: {format(new Date(batch.expiryDate), 'MMM dd, yyyy')}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400">No batch info</span>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Stock Transactions */}
          {stockLedgerEntries.length > 0 && (
            <Card className="bg-white border-gray-200 shadow-sm">
              <CardHeader>
                <CardTitle className="text-gray-900 flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  Stock Transactions
                </CardTitle>
                <CardDescription>Stock movements associated with this sale</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50 border-gray-200">
                      <TableHead className="font-semibold text-gray-700">Product</TableHead>
                      <TableHead className="font-semibold text-gray-700">Batch</TableHead>
                      <TableHead className="font-semibold text-gray-700">Warehouse</TableHead>
                      <TableHead className="font-semibold text-gray-700">Quantity</TableHead>
                      <TableHead className="font-semibold text-gray-700">Type</TableHead>
                      <TableHead className="font-semibold text-gray-700">Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stockLedgerEntries.map((entry: any, index: number) => (
                      <TableRow key={entry.id || index} className="border-gray-100">
                        <TableCell className="font-medium text-gray-900">
                          {entry.product?.name || 'Unknown Product'}
                        </TableCell>
                        <TableCell>
                          {entry.batch ? (
                            <div>
                              <Badge variant="outline" className="text-xs">
                                {entry.batch.batchNumber}
                              </Badge>
                              {entry.batch.expiryDate && (
                                <p className="text-xs text-gray-500 mt-1">
                                  Exp: {format(new Date(entry.batch.expiryDate), 'MMM dd, yyyy')}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400">No batch</span>
                          )}
                        </TableCell>
                        <TableCell className="text-gray-600">
                          {entry.warehouse?.name || 'N/A'}
                        </TableCell>
                        <TableCell className={entry.quantity < 0 ? 'text-red-600' : 'text-green-600'}>
                          {entry.quantity > 0 ? '+' : ''}{Number(entry.quantity || 0).toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-xs">
                            {entry.transactionType || 'OUT'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-gray-600 text-sm">
                          {entry.createdAt
                            ? format(new Date(entry.createdAt), 'MMM dd, yyyy HH:mm')
                            : 'N/A'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          {/* Notes */}
          {sale.notes && (
            <Card className="bg-white border-gray-200 shadow-sm">
              <CardHeader>
                <CardTitle className="text-gray-900">Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 whitespace-pre-wrap">{sale.notes}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
      <AddPaymentDialog
        isOpen={isPaymentDialogOpen}
        onClose={() => setIsPaymentDialogOpen(false)}
        sale={sale}
      />
    </div>
  )
}

