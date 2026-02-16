'use client'

import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CheckCircle, Eye, Download, Loader2 } from 'lucide-react'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { usePurchases, PurchaseOrder } from '@/hooks/usePurchases'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { apiClient } from '@/lib/api-client'
import { toast } from 'react-hot-toast'

export default function CompletedPurchaseOrdersPage() {
    const router = useRouter()
    const { data, isLoading, error } = usePurchases({
        status: 'RECEIVED',
    })

    // Ensure completedOrders is always an array, even if API returns unexpected structure
    const completedOrders = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : [])
    const total = data?.meta?.total || (Array.isArray(data?.data) ? data.data.length : 0)

    const getPaymentStatusStyle = (status: string) => {
        switch (status) {
            case 'PENDING': return 'bg-gray-100 text-gray-700 border-gray-200'
            case 'PARTIAL': return 'bg-yellow-100 text-yellow-700 border-yellow-200'
            case 'PAID': return 'bg-green-100 text-green-700 border-green-200'
            default: return 'bg-gray-100 text-gray-700'
        }
    }

    const handlePrintPDF = async (orderId: string, orderNumber: string) => {
        try {
            const response = await apiClient.get(`/purchases/${orderId}/pdf`, {
                responseType: 'blob',
            })
            const blob = new Blob([response.data], { type: 'application/pdf' })
            const url = window.URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = `purchase-order-${orderNumber}.pdf`
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            window.URL.revokeObjectURL(url)
            toast.success('PDF downloaded successfully')
        } catch (error: any) {
            toast.error(error?.response?.data?.message || 'Failed to generate PDF')
        }
    }

    if (error) {
        return (
            <ProtectedRoute>
                <div className="factory-section">
                    <div className="factory-page-container">
                        <div className="flex items-center justify-center h-64">
                            <div className="text-center">
                                <p className="text-red-500 mb-4">Error loading completed orders</p>
                                <Button onClick={() => window.location.reload()}>Retry</Button>
                            </div>
                        </div>
                    </div>
                </div>
            </ProtectedRoute>
        )
    }

    return (
        <ProtectedRoute>
            <div className="factory-section">
                <div className="factory-page-container">
                    <div className="space-y-6">
                        {/* Header */}
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                                    <CheckCircle className="h-8 w-8 text-green-600" />
                                    Completed Purchase Orders
                                </h1>
                                <p className="text-gray-600 mt-1">
                                    View full history of completed orders
                                </p>
                            </div>
                        </div>

                        {/* Content */}
                        <Card className="bg-white border border-gray-200 shadow-sm overflow-hidden">
                            <CardHeader className="border-b border-gray-100 bg-gray-50/50 py-4">
                                <CardTitle className="text-base font-semibold text-gray-900">
                                    Completed ({total})
                                </CardTitle>
                            </CardHeader>
                            <div className="rounded-none">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="bg-gray-50 border-gray-200">
                                            <TableHead className="font-semibold text-gray-700">Order #</TableHead>
                                            <TableHead className="font-semibold text-gray-700">Completed Date</TableHead>
                                            <TableHead className="font-semibold text-gray-700">Supplier</TableHead>
                                            <TableHead className="font-semibold text-gray-700">Final Amount</TableHead>
                                            <TableHead className="font-semibold text-gray-700">Status</TableHead>
                                            <TableHead className="font-semibold text-gray-700">Payment</TableHead>
                                            <TableHead className="text-right font-semibold text-gray-700">Action</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {isLoading ? (
                                            <TableRow>
                                                <TableCell colSpan={7} className="h-32 text-center">
                                                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-gray-400" />
                                                </TableCell>
                                            </TableRow>
                                        ) : completedOrders.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={7} className="h-32 text-center text-gray-500">
                                                    No completed orders found.
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            completedOrders.map((order: PurchaseOrder) => (
                                                <TableRow 
                                                    key={order.id} 
                                                    className="hover:bg-gray-50 border-gray-100 cursor-pointer"
                                                    onClick={() => router.push(`/dashboard/purchases/${order.id}`)}
                                                >
                                                    <TableCell className="font-medium text-gray-900">{order.orderNumber}</TableCell>
                                                    <TableCell className="text-gray-600">
                                                        {format(new Date(order.orderDate), 'MMM dd, yyyy')}
                                                    </TableCell>
                                                    <TableCell className="text-gray-900">
                                                        <div className="flex flex-col">
                                                            <span>{order.supplier.name}</span>
                                                            {order.supplier.contactPerson && (
                                                                <span className="text-xs text-gray-500">{order.supplier.contactPerson}</span>
                                                            )}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="font-medium text-gray-900">
                                                        Rs. {Number(order.totalAmount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge className="bg-green-100 text-green-700 border-green-200">
                                                            Completed
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge className={`font-medium ${getPaymentStatusStyle(order.paymentStatus)}`}>
                                                            {order.paymentStatus}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                                                        <div className="flex justify-end gap-2">
                                                            <Button 
                                                                variant="ghost" 
                                                                size="icon" 
                                                                className="h-8 w-8 text-gray-500 hover:text-blue-600"
                                                                onClick={(e) => {
                                                                    e.stopPropagation()
                                                                    handlePrintPDF(order.id, order.orderNumber)
                                                                }}
                                                            >
                                                                <Download className="h-4 w-4" />
                                                            </Button>
                                                            <Button 
                                                                variant="ghost" 
                                                                size="icon" 
                                                                className="h-8 w-8 text-gray-500 hover:text-green-600"
                                                                onClick={() => router.push(`/dashboard/purchases/${order.id}`)}
                                                            >
                                                                <Eye className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </Card>
                    </div>
                </div>
            </div>
        </ProtectedRoute>
    )
}
