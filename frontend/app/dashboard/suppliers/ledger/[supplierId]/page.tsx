'use client'

import { useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { ArrowLeft, Download, FileText, ArrowUpRight, ArrowDownLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useSupplier } from '@/hooks/useSuppliers'
import { format } from 'date-fns'

// Dummy ledger data
const dummyLedger = [
    { id: 'txn-1', date: '2023-12-01T10:00:00Z', type: 'INVOICE', reference: 'INV-2023-001', description: 'Purchase of Steel Sheets', debit: 0, credit: 5000, balance: 5000 },
    { id: 'txn-2', date: '2023-12-05T14:00:00Z', type: 'PAYMENT', reference: 'PAY-2023-001', description: 'Partial Payment', debit: 2000, credit: 0, balance: 3000 },
    { id: 'txn-3', date: '2023-12-10T09:30:00Z', type: 'INVOICE', reference: 'INV-2023-005', description: 'Additional Raw Materials', debit: 0, credit: 1500, balance: 4500 },
]

export default function SupplierLedgerPage() {
    const router = useRouter()
    const params = useParams()
    const supplierId = params?.supplierId as string
    const { data: supplier, isLoading } = useSupplier(supplierId || '')

    if (isLoading) {
        return <div className="p-8 text-center text-gray-500">Loading ledger...</div>
    }

    if (!supplier) {
        return <div className="p-8 text-center text-red-500">Supplier not found</div>
    }

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
            <div className="flex items-center gap-4">
                <Button
                    variant="ghost"
                    onClick={() => router.push('/dashboard/suppliers')}
                    className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Suppliers
                </Button>
                <div>
                    <h2 className="text-3xl font-bold tracking-tight text-gray-900">{supplier.name} Ledger</h2>
                    <p className="text-gray-500">Financial transaction history.</p>
                </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
                <Card className="bg-white border-gray-200 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-gray-500">Current Balance</CardTitle>
                        <FileText className="h-4 w-4 text-gray-500" />
                    </CardHeader>
                    <CardContent>
                        <div className={`text-2xl font-bold ${supplier.balance < 0 ? 'text-red-600' : 'text-green-600'}`}>
                            ${Math.abs(supplier.balance).toFixed(2)} {supplier.balance < 0 ? 'DR' : 'CR'}
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Card className="bg-white border-gray-200 shadow-sm">
                <CardHeader className="pb-3 flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>Transactions</CardTitle>
                        <CardDescription>All invoices and payments</CardDescription>
                    </div>
                    <Button variant="outline" size="sm" className="text-gray-600 border-gray-200">
                        <Download className="mr-2 h-4 w-4" /> Export PDF
                    </Button>
                </CardHeader>
                <CardContent>
                    <div className="rounded-md border border-gray-200 overflow-hidden">
                        <Table>
                            <TableHeader className="bg-gray-50">
                                <TableRow>
                                    <TableHead className="font-semibold text-gray-900">Date</TableHead>
                                    <TableHead className="font-semibold text-gray-900">Reference</TableHead>
                                    <TableHead className="font-semibold text-gray-900">Type</TableHead>
                                    <TableHead className="font-semibold text-gray-900">Description</TableHead>
                                    <TableHead className="font-semibold text-gray-900 text-right">Debit</TableHead>
                                    <TableHead className="font-semibold text-gray-900 text-right">Credit</TableHead>
                                    <TableHead className="font-semibold text-gray-900 text-right">Balance</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {dummyLedger.map((txn) => (
                                    <TableRow key={txn.id} className="hover:bg-gray-50 transition-colors">
                                        <TableCell className="text-gray-600">
                                            {format(new Date(txn.date), 'MMM dd, yyyy')}
                                        </TableCell>
                                        <TableCell className="font-medium text-gray-900">
                                            {txn.reference}
                                        </TableCell>
                                        <TableCell>
                                            {txn.type === 'INVOICE' ? (
                                                <Badge className="bg-blue-100 text-blue-700 border-blue-200">Invoice</Badge>
                                            ) : (
                                                <Badge className="bg-green-100 text-green-700 border-green-200">Payment</Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-gray-600">
                                            {txn.description}
                                        </TableCell>
                                        <TableCell className="text-right text-gray-900">
                                            {txn.debit > 0 ? `$${txn.debit.toFixed(2)}` : '-'}
                                        </TableCell>
                                        <TableCell className="text-right text-gray-900">
                                            {txn.credit > 0 ? `$${txn.credit.toFixed(2)}` : '-'}
                                        </TableCell>
                                        <TableCell className="text-right font-medium text-gray-900">
                                            ${txn.balance.toFixed(2)}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
