'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ShoppingBag, Search, Filter, Eye, MoreHorizontal, Plus, FileText } from 'lucide-react'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import Link from 'next/link'
import { useSalesOrders } from '@/hooks/useSalesOrders'
import { format } from 'date-fns'
import { ensureArray } from '@/app/dashboard/products/lib/normalize'
import { AddPaymentDialog } from '@/components/sales/AddPaymentDialog'

export default function SalesPage() {
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState<string>('all')
    const [paymentFilter, setPaymentFilter] = useState<string>('all')
    const [selectedSale, setSelectedSale] = useState<any>(null)
    const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false)

    const { data: salesResponse, isLoading } = useSalesOrders({
        search: search || undefined,
        status: statusFilter !== 'all' ? statusFilter as any : undefined,
        paymentStatus: paymentFilter !== 'all' ? paymentFilter as any : undefined,
    })

    const salesOrders = ensureArray(salesResponse)

    const filteredOrders = salesOrders.filter((order: any) => {
        const matchesSearch = !search ||
            order.orderNumber?.toLowerCase().includes(search.toLowerCase()) ||
            order.customer?.name?.toLowerCase().includes(search.toLowerCase()) ||
            order.broker?.name?.toLowerCase().includes(search.toLowerCase())
        return matchesSearch
    })

    const getStatusStyle = (status: string) => {
        switch (status) {
            case 'DRAFT': return 'bg-gray-100 text-gray-700 border-gray-200'
            case 'CONFIRMED': return 'bg-blue-100 text-blue-700 border-blue-200'
            case 'SHIPPED': return 'bg-yellow-100 text-yellow-700 border-yellow-200'
            case 'INVOICED': return 'bg-purple-100 text-purple-700 border-purple-200'
            case 'PAID': return 'bg-green-100 text-green-700 border-green-200'
            case 'CANCELLED': return 'bg-red-100 text-red-700 border-red-200'
            default: return 'bg-gray-100 text-gray-700'
        }
    }

    const openPaymentDialog = (e: React.MouseEvent, sale: any) => {
        e.stopPropagation()
        if (sale.paymentStatus === 'PAID') return
        setSelectedSale(sale)
        setIsPaymentDialogOpen(true)
    }

    const getPaymentBadgeComponent = (sale: any) => {
        const status = sale.paymentStatus || 'PENDING'
        switch (status) {
            case 'PAID': return <Badge className="bg-green-100 text-green-700 border-green-200 cursor-default">Paid</Badge>
            case 'PARTIAL': return <Badge
                className="bg-yellow-100 text-yellow-700 border-yellow-200 cursor-pointer hover:bg-yellow-200 transition-colors"
                onClick={(e) => openPaymentDialog(e, sale)}
                title="Click to add payment"
            >Partial</Badge>
            case 'PENDING': return <Badge
                className="bg-gray-100 text-gray-700 border-gray-200 cursor-pointer hover:bg-gray-200 transition-colors"
                onClick={(e) => openPaymentDialog(e, sale)}
                title="Click to add payment"
            >Pending</Badge>
            default: return null
        }
    }

    // Calculate statistics
    const totalOrders = filteredOrders.length
    const shippedOrders = filteredOrders.filter((o: any) => o.status === 'SHIPPED').length
    const paidOrders = filteredOrders.filter((o: any) => o.paymentStatus === 'PAID').length
    const totalRevenue = filteredOrders
        .filter((o: any) => o.status !== 'CANCELLED')
        .reduce((acc: number, curr: any) => acc + Number(curr.totalAmount || 0), 0)

    return (
        <ProtectedRoute>
            <div className="factory-section">
                <div className="factory-page-container">
                    <div className="space-y-6">
                        {/* Header */}
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                                    <ShoppingBag className="h-8 w-8 text-green-600" />
                                    Sales Orders
                                </h1>
                                <p className="text-gray-600 mt-1">
                                    Manage customer orders and invoices
                                </p>
                            </div>
                            <Link href="/dashboard/sales/create">
                                <Button className="bg-green-600 hover:bg-green-700 text-white shadow-sm">
                                    <Plus className="h-4 w-4 mr-2" />
                                    Create Sale
                                </Button>
                            </Link>
                        </div>

                        {/* Stats Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <Card className="bg-white border md:col-span-1 border-gray-200 shadow-sm">
                                <CardContent className="pt-6">
                                    <p className="text-sm font-medium text-gray-500">Total Orders</p>
                                    <h3 className="text-2xl font-bold text-gray-900 mt-2">{totalOrders}</h3>
                                </CardContent>
                            </Card>
                            <Card className="bg-white border md:col-span-1 border-gray-200 shadow-sm">
                                <CardContent className="pt-6">
                                    <p className="text-sm font-medium text-gray-500">Shipped</p>
                                    <h3 className="text-2xl font-bold text-blue-600 mt-2">
                                        {shippedOrders}
                                    </h3>
                                </CardContent>
                            </Card>
                            <Card className="bg-white border md:col-span-1 border-gray-200 shadow-sm">
                                <CardContent className="pt-6">
                                    <p className="text-sm font-medium text-gray-500">Paid Orders</p>
                                    <h3 className="text-2xl font-bold text-green-600 mt-2">
                                        {paidOrders}
                                    </h3>
                                </CardContent>
                            </Card>
                            <Card className="bg-white border md:col-span-1 border-gray-200 shadow-sm">
                                <CardContent className="pt-6">
                                    <p className="text-sm font-medium text-gray-500">Revenue</p>
                                    <h3 className="text-2xl font-bold text-gray-900 mt-2">
                                        ${totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                    </h3>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Filters & Search */}
                        <div className="flex gap-4">
                            <div className="relative flex-1 max-w-sm">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                                <Input
                                    placeholder="Search by Order # or Customer..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="pl-9 bg-white border-gray-300 focus:ring-green-500 focus:border-green-500"
                                />
                            </div>
                            <Button variant="outline" className="border-gray-300 text-gray-700">
                                <Filter className="h-4 w-4 mr-2" />
                                Filter
                            </Button>
                        </div>

                        {/* Table */}
                        <Card className="bg-white border border-gray-200 shadow-sm overflow-hidden">
                            <CardHeader className="border-b border-gray-100 bg-gray-50/50 py-4">
                                <CardTitle className="text-base font-semibold text-gray-900">
                                    Sales Orders
                                </CardTitle>
                            </CardHeader>
                            <div className="rounded-none">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="bg-gray-50 border-gray-200">
                                            <TableHead className="font-semibold text-gray-700">Order #</TableHead>
                                            <TableHead className="font-semibold text-gray-700">Date</TableHead>
                                            <TableHead className="font-semibold text-gray-700">Customer</TableHead>
                                            <TableHead className="font-semibold text-gray-700">Amount</TableHead>
                                            <TableHead className="font-semibold text-gray-700">Broker</TableHead>
                                            <TableHead className="font-semibold text-gray-700">Status</TableHead>
                                            <TableHead className="font-semibold text-gray-700">Payment</TableHead>
                                            <TableHead className="text-right font-semibold text-gray-700">Action</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {isLoading ? (
                                            <TableRow>
                                                <TableCell colSpan={8} className="h-32 text-center">
                                                    <div className="flex items-center justify-center gap-2">
                                                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-green-600 border-t-transparent"></div>
                                                        <span className="text-gray-500">Loading sales orders...</span>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ) : filteredOrders.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={8} className="h-32 text-center text-gray-500">
                                                    No orders found matching your search.
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            filteredOrders.map((order: any) => (
                                                <TableRow key={order.id} className="hover:bg-gray-50 border-gray-100 cursor-pointer">
                                                    <TableCell className="font-medium text-gray-900">{order.orderNumber || order.id}</TableCell>
                                                    <TableCell className="text-gray-600">
                                                        {order.orderDate ? format(new Date(order.orderDate), 'MMM dd, yyyy') : '-'}
                                                    </TableCell>
                                                    <TableCell className="text-gray-900">
                                                        {order.customer?.name || 'N/A'}
                                                    </TableCell>
                                                    <TableCell className="font-medium text-gray-900">
                                                        ${(order.totalAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                                    </TableCell>
                                                    <TableCell className="text-gray-600">
                                                        {order.broker?.name || '-'}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge className={`font-medium ${getStatusStyle(order.status || 'DRAFT')}`}>
                                                            {order.status || 'DRAFT'}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        {getPaymentBadgeComponent(order)}
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <div className="flex justify-end gap-1">
                                                            <Link href={`/dashboard/sales/${order.id}`}>
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-500 hover:text-green-600" title="View Order">
                                                                    <Eye className="h-4 w-4" />
                                                                </Button>
                                                            </Link>
                                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-500 hover:text-blue-600" title="Generate Invoice">
                                                                <FileText className="h-4 w-4" />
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
            <AddPaymentDialog
                isOpen={isPaymentDialogOpen}
                onClose={() => {
                    setIsPaymentDialogOpen(false)
                    setSelectedSale(null)
                }}
                sale={selectedSale}
            />
        </ProtectedRoute>
    )
}
