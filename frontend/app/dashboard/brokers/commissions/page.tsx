'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import {
    format
} from 'date-fns'
import {
    Search, Filter, Download, DollarSign, CheckCircle, XCircle,
    ArrowLeft, Calendar as CalendarIcon, MoreHorizontal
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select'
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table'
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Badge } from '@/components/ui/badge'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { useBrokerCommissions, useApproveCommission, usePayCommission, useBrokers } from '@/hooks/useBrokers'
import { toast } from 'react-hot-toast'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'

import { useSearchParams } from 'next/navigation'

export default function BrokerCommissionsPage() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const queryBrokerId = searchParams.get('brokerId')

    const [searchTerm, setSearchTerm] = useState('')
    const [statusFilter, setStatusFilter] = useState<string>('all')
    const [brokerFilter, setBrokerFilter] = useState<string>(queryBrokerId || 'all')
    const [selectedCommission, setSelectedCommission] = useState<any>(null)
    const [isPayDialogOpen, setIsPayDialogOpen] = useState(false)
    const [paymentReference, setPaymentReference] = useState('')
    const [amountToPay, setAmountToPay] = useState('')

    // Fetch brokers for filter
    const { data: brokers } = useBrokers({ status: 'ACTIVE' })

    // Fetch commissions
    const { data: commissions, isLoading } = useBrokerCommissions({
        status: statusFilter !== 'all' ? statusFilter : undefined,
        brokerId: brokerFilter !== 'all' ? brokerFilter : undefined,
    })

    const approveMutation = useApproveCommission()
    const payMutation = usePayCommission()

    // Filter by search term (client-side for now)
    const filteredCommissions = commissions?.filter((comm: any) =>
        comm.sale?.saleNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        comm.broker?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        comm.invoice?.invoiceNumber?.toLowerCase().includes(searchTerm.toLowerCase())
    ) || []

    const handleApprove = (id: string) => {
        if (confirm('Are you sure you want to approve this commission? it will be marked as payable.')) {
            approveMutation.mutate(id, {
                onSuccess: () => toast.success('Commission approved successfully'),
                onError: (error: any) => toast.error(error?.response?.data?.message || 'Failed to approve commission')
            })
        }
    }

    const openPayDialog = (commission: any) => {
        setSelectedCommission(commission)
        setAmountToPay(commission.commissionAmount) // Default to full amount
        setPaymentReference('')
        setIsPayDialogOpen(true)
    }

    const handlePay = () => {
        if (!selectedCommission) return

        payMutation.mutate({
            id: selectedCommission.id,
            data: {
                amount: Number(amountToPay),
                paymentReference
            }
        }, {
            onSuccess: () => {
                toast.success('Commission marked as paid')
                setIsPayDialogOpen(false)
            },
            onError: (error: any) => toast.error(error?.response?.data?.message || 'Failed to process payment')
        })
    }

    const handleExport = () => {
        if (!filteredCommissions || filteredCommissions.length === 0) return

        const headers = ['Date', 'Broker', 'Sale #', 'Sale Amount', 'Commission Rate', 'Commission Amount', 'Status']
        const rows = filteredCommissions.map((comm: any) => [
            format(new Date(comm.createdAt), 'yyyy-MM-dd'),
            `"${(comm.broker?.name || 'Unknown').replace(/"/g, '""')}"`,
            comm.sale?.saleNumber || comm.saleId || 'N/A',
            Number(comm.sale?.totalAmount || 0).toFixed(2),
            `${comm.commissionRate}%`,
            Number(comm.commissionAmount).toFixed(2),
            comm.status
        ].join(','))

        const csvContent = [headers.join(','), ...rows].join('\n')
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.setAttribute('href', url)
        link.setAttribute('download', `Broker_Commissions_${format(new Date(), 'yyyyMMdd')}.csv`)
        link.style.visibility = 'hidden'
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
    }

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'PENDING':
                return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">Pending</Badge>
            case 'APPROVED':
                return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Approved</Badge>
            case 'PAID':
                return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Paid</Badge>
            case 'CANCELLED':
                return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">Cancelled</Badge>
            default:
                return <Badge variant="outline">{status}</Badge>
        }
    }

    return (
        <ProtectedRoute>
            <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-3xl font-bold tracking-tight text-gray-900">Broker Commissions</h2>
                        <p className="text-gray-500">Manage and track broker commission payments.</p>
                    </div>
                    <Button
                        variant="outline"
                        onClick={handleExport}
                        disabled={!filteredCommissions || filteredCommissions.length === 0}
                    >
                        <Download className="mr-2 h-4 w-4" /> Export
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <div className="flex flex-col md:flex-row gap-4 justify-between md:items-center">
                            <CardTitle>Commissions List</CardTitle>
                            <div className="flex flex-col md:flex-row gap-2">
                                <div className="relative w-full md:w-64">
                                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
                                    <Input
                                        placeholder="Search sale #, broker..."
                                        className="pl-8"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </div>
                                <Select value={statusFilter} onValueChange={setStatusFilter}>
                                    <SelectTrigger className="w-[150px]">
                                        <div className="flex items-center gap-2">
                                            <Filter className="h-4 w-4" />
                                            <SelectValue placeholder="Status" />
                                        </div>
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Statuses</SelectItem>
                                        <SelectItem value="PENDING">Pending</SelectItem>
                                        <SelectItem value="APPROVED">Approved</SelectItem>
                                        <SelectItem value="PAID">Paid</SelectItem>
                                    </SelectContent>
                                </Select>
                                <Select value={brokerFilter} onValueChange={setBrokerFilter}>
                                    <SelectTrigger className="w-[180px]">
                                        <SelectValue placeholder="Filter by Broker" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Brokers</SelectItem>
                                        {brokers?.map((broker: any) => (
                                            <SelectItem key={broker.id} value={broker.id}>{broker.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {isLoading ? (
                            <div className="flex justify-center p-8">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
                            </div>
                        ) : (
                            <div className="rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Broker</TableHead>
                                            <TableHead>Sale / Invoice</TableHead>
                                            <TableHead>Calculated Date</TableHead>
                                            <TableHead>Sale Amount</TableHead>
                                            <TableHead>Commission</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredCommissions.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={7} className="text-center py-12 text-gray-500">
                                                    <div className="flex flex-col items-center justify-center space-y-2">
                                                        <p className="font-medium">No commissions found matching filters</p>
                                                        <p className="text-sm text-gray-400 max-w-md">
                                                            Commissions are automatically generated when a sale is invoiced or paid.
                                                            Ensure sales are linked to this broker to see commission records here.
                                                        </p>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            filteredCommissions.map((comm: any) => (
                                                <TableRow key={comm.id}>
                                                    <TableCell className="font-medium">{comm.broker?.name}</TableCell>
                                                    <TableCell>
                                                        <div className="text-sm">{comm.sale?.saleNumber}</div>
                                                        <div className="text-xs text-gray-500">{comm.invoice?.invoiceNumber || '-'}</div>
                                                    </TableCell>
                                                    <TableCell>{format(new Date(comm.accruedDate), 'dd MMM yyyy')}</TableCell>
                                                    <TableCell>${Number(comm.saleAmount).toLocaleString()}</TableCell>
                                                    <TableCell>
                                                        <div className="font-medium text-green-600">${Number(comm.commissionAmount).toFixed(2)}</div>
                                                        <div className="text-xs text-gray-500">{Number(comm.commissionRate)}%</div>
                                                    </TableCell>
                                                    <TableCell>{getStatusBadge(comm.status)}</TableCell>
                                                    <TableCell className="text-right">
                                                        <div className="flex justify-end gap-2">
                                                            {(comm.status === 'APPROVED' || comm.status === 'PENDING') && (
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    className="h-8 border-green-200 text-green-700 hover:bg-green-50 hover:text-green-800"
                                                                    onClick={() => openPayDialog(comm)}
                                                                >
                                                                    <DollarSign className="mr-1 h-3 w-3" /> Pay
                                                                </Button>
                                                            )}
                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger asChild>
                                                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                                                        <span className="sr-only">Open menu</span>
                                                                        <MoreHorizontal className="h-4 w-4" />
                                                                    </Button>
                                                                </DropdownMenuTrigger>
                                                                <DropdownMenuContent align="end">
                                                                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                                    <DropdownMenuItem onClick={() => router.push(`/dashboard/sales/${comm.saleId}`)}>
                                                                        View Sale
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem onClick={() => router.push(`/dashboard/brokers/${comm.brokerId}`)}>
                                                                        View Broker
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuSeparator />
                                                                    {comm.status === 'PENDING' && (
                                                                        <DropdownMenuItem onClick={() => handleApprove(comm.id)}>
                                                                            <CheckCircle className="mr-2 h-4 w-4" /> Approve
                                                                        </DropdownMenuItem>
                                                                    )}
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Dialog open={isPayDialogOpen} onOpenChange={setIsPayDialogOpen}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Pay Commission</DialogTitle>
                            <DialogDescription>
                                Record payment for commission related to sale {selectedCommission?.sale?.saleNumber}.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label htmlFor="amount">Payment Amount</Label>
                                <Input
                                    id="amount"
                                    type="number"
                                    value={amountToPay}
                                    onChange={(e) => setAmountToPay(e.target.value)}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="reference">Payment Reference</Label>
                                <Input
                                    id="reference"
                                    placeholder="e.g. Bank Transfer Ref / Check #"
                                    value={paymentReference}
                                    onChange={(e) => setPaymentReference(e.target.value)}
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setIsPayDialogOpen(false)}>Cancel</Button>
                            <Button onClick={handlePay} className="bg-green-600 hover:bg-green-700 text-white">
                                Confirm Payment
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        </ProtectedRoute >
    )
}
