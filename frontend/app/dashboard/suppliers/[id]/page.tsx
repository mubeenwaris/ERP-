'use client'

import { useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useSupplier } from '@/hooks/useSuppliers'
import { useSupplierTransactions, useCreateSupplierTransaction, useUpdateSupplierTransaction, useDeleteSupplierTransaction } from '@/hooks/useSupplierTransactions'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { ArrowLeft, Plus, Edit, Trash2, Loader2, Truck, DollarSign, Package, RotateCcw, AlertCircle } from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'react-hot-toast'
import { useForm } from 'react-hook-form'

interface TransactionFormData {
    date: string
    type: 'PURCHASE' | 'PAYMENT' | 'RETURN' | 'ADJUSTMENT'
    reference: string
    description: string
    debit: number
    credit: number
    notes?: string
}

export default function SupplierDetailPage() {
    const router = useRouter()
    const params = useParams()
    const supplierId = params?.id as string
    const { data: supplier, isLoading: isLoadingSupplier } = useSupplier(supplierId)
    const { data: transactions, isLoading: isLoadingTransactions, refetch } = useSupplierTransactions(supplierId)
    const createMutation = useCreateSupplierTransaction(supplierId)
    const updateMutation = useUpdateSupplierTransaction(supplierId)
    const deleteMutation = useDeleteSupplierTransaction(supplierId)

    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [editingTransaction, setEditingTransaction] = useState<any>(null)

    const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<TransactionFormData>({
        defaultValues: {
            date: new Date().toISOString().split('T')[0],
            type: 'PURCHASE',
            reference: '',
            description: '',
            debit: 0,
            credit: 0,
            notes: '',
        },
    })

    const transactionType = watch('type')
    const debit = watch('debit')
    const credit = watch('credit')

    const handleOpenDialog = (transaction?: any) => {
        if (transaction) {
            setEditingTransaction(transaction)
            reset({
                date: new Date(transaction.date).toISOString().split('T')[0],
                type: transaction.type,
                reference: transaction.reference,
                description: transaction.description,
                debit: Number(transaction.debit),
                credit: Number(transaction.credit),
                notes: transaction.notes || '',
            })
        } else {
            setEditingTransaction(null)
            reset({
                date: new Date().toISOString().split('T')[0],
                type: 'PURCHASE',
                reference: '',
                description: '',
                debit: 0,
                credit: 0,
                notes: '',
            })
        }
        setIsDialogOpen(true)
    }

    const handleCloseDialog = () => {
        setIsDialogOpen(false)
        setEditingTransaction(null)
        reset()
    }

    const onSubmit = async (data: TransactionFormData) => {
        try {
            // Auto-set debit/credit based on type
            let finalDebit = 0
            let finalCredit = 0

            if (transactionType === 'PURCHASE' || transactionType === 'ADJUSTMENT') {
                finalDebit = debit > 0 ? debit : (credit > 0 ? credit : 0)
                finalCredit = 0
            } else if (transactionType === 'PAYMENT' || transactionType === 'RETURN') {
                finalDebit = 0
                finalCredit = credit > 0 ? credit : (debit > 0 ? debit : 0)
            }

            const payload = {
                ...data,
                debit: finalDebit,
                credit: finalCredit,
            }

            if (editingTransaction) {
                await updateMutation.mutateAsync({ id: editingTransaction.id, data: payload })
                toast.success('Transaction updated successfully')
            } else {
                await createMutation.mutateAsync(payload)
                toast.success('Transaction created successfully')
            }
            handleCloseDialog()
            refetch()
        } catch (error: any) {
            toast.error(error.response?.data?.message || error.message || 'Failed to save transaction')
        }
    }

    const handleDelete = async (id: string) => {
        if (confirm('Are you sure you want to delete this transaction?')) {
            try {
                await deleteMutation.mutateAsync(id)
                toast.success('Transaction deleted successfully')
                refetch()
            } catch (error: any) {
                toast.error(error.response?.data?.message || error.message || 'Failed to delete transaction')
            }
        }
    }

    const getTypeIcon = (type: string) => {
        switch (type) {
            case 'PURCHASE':
                return <Package className="h-4 w-4 text-blue-500" />
            case 'RETURN':
                return <RotateCcw className="h-4 w-4 text-orange-500" />
            case 'PAYMENT':
                return <DollarSign className="h-4 w-4 text-green-500" />
            case 'ADJUSTMENT':
                return <AlertCircle className="h-4 w-4 text-purple-500" />
            default:
                return <Package className="h-4 w-4 text-gray-500" />
        }
    }

    if (isLoadingSupplier) {
        return (
            <ProtectedRoute requiredPermission="suppliers.read">
                <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
                    <div className="flex items-center justify-center h-64">
                        <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                    </div>
                </div>
            </ProtectedRoute>
        )
    }

    if (!supplier) {
        return (
            <ProtectedRoute requiredPermission="suppliers.read">
                <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
                    <div className="text-center text-red-500">
                        <p>Supplier not found</p>
                        <Button
                            variant="outline"
                            onClick={() => router.push('/dashboard/suppliers')}
                            className="mt-4"
                        >
                            Back to Suppliers
                        </Button>
                    </div>
                </div>
            </ProtectedRoute>
        )
    }

    return (
        <ProtectedRoute requiredPermission="suppliers.read">
            <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Button
                            variant="ghost"
                            onClick={() => router.push('/dashboard/suppliers')}
                            className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                        >
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back
                        </Button>
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                                <Truck className="h-8 w-8 text-green-600" />
                                {supplier.name}
                            </h1>
                            <p className="text-gray-600 mt-1">Manage supplier transactions and ledger</p>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <Button
                            onClick={() => router.push(`/dashboard/purchases/add?supplierId=${supplierId}`)}
                            className="bg-green-600 hover:bg-green-700 text-white"
                        >
                            <Package className="mr-2 h-4 w-4" />
                            Create Purchase Order
                        </Button>
                        <Button
                            onClick={() => router.push(`/dashboard/suppliers/ledger?supplierId=${supplierId}`)}
                            variant="outline"
                            className="border-gray-300 text-gray-700 hover:bg-gray-50"
                        >
                            View Ledger
                        </Button>
                    </div>
                </div>

                {/* Supplier Information */}
                <Card className="bg-white border-gray-200 shadow-sm">
                    <CardHeader>
                        <CardTitle className="text-gray-900">Supplier Information</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div>
                                <Label className="text-gray-500 text-sm">Name</Label>
                                <p className="text-gray-900 font-medium">{supplier.name}</p>
                            </div>
                            {(supplier as any).contactPerson && (
                                <div>
                                    <Label className="text-gray-500 text-sm">Contact Person</Label>
                                    <p className="text-gray-900">{(supplier as any).contactPerson}</p>
                                </div>
                            )}
                            {supplier.email && (
                                <div>
                                    <Label className="text-gray-500 text-sm">Email</Label>
                                    <p className="text-gray-900">{supplier.email}</p>
                                </div>
                            )}
                            {supplier.phone && (
                                <div>
                                    <Label className="text-gray-500 text-sm">Phone</Label>
                                    <p className="text-gray-900">{supplier.phone}</p>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Transactions Management */}
                <Card className="bg-white border-gray-200 shadow-sm">
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle className="text-gray-900">Manage Transactions</CardTitle>
                                <CardDescription>Add, edit, or delete manual transactions for this supplier</CardDescription>
                            </div>
                            <Button
                                onClick={() => handleOpenDialog()}
                                className="bg-green-600 hover:bg-green-700 text-white"
                            >
                                <Plus className="mr-2 h-4 w-4" />
                                Add Transaction
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {isLoadingTransactions ? (
                            <div className="flex items-center justify-center h-32">
                                <Loader2 className="h-6 w-6 animate-spin text-green-600" />
                            </div>
                        ) : transactions && transactions.length > 0 ? (
                            <div className="rounded-md border border-gray-200 overflow-hidden">
                                <Table>
                                    <TableHeader className="bg-gray-50">
                                        <TableRow>
                                            <TableHead className="font-semibold text-gray-900">Date</TableHead>
                                            <TableHead className="font-semibold text-gray-900">Type</TableHead>
                                            <TableHead className="font-semibold text-gray-900">Reference</TableHead>
                                            <TableHead className="font-semibold text-gray-900">Description</TableHead>
                                            <TableHead className="font-semibold text-gray-900 text-right">Debit</TableHead>
                                            <TableHead className="font-semibold text-gray-900 text-right">Credit</TableHead>
                                            <TableHead className="font-semibold text-gray-900 text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {transactions.map((transaction: any) => (
                                            <TableRow key={transaction.id} className="hover:bg-gray-50">
                                                <TableCell className="text-gray-700">
                                                    {format(new Date(transaction.date), 'MMM dd, yyyy')}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        {getTypeIcon(transaction.type)}
                                                        <span className="text-gray-700">{transaction.type}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-gray-700 font-mono text-sm">
                                                    {transaction.reference}
                                                </TableCell>
                                                <TableCell className="text-gray-700">
                                                    {transaction.description}
                                                </TableCell>
                                                <TableCell className="text-right text-gray-700">
                                                    {Number(transaction.debit) > 0 ? `Rs. ${Number(transaction.debit).toFixed(2)}` : '-'}
                                                </TableCell>
                                                <TableCell className="text-right text-gray-700">
                                                    {Number(transaction.credit) > 0 ? `Rs. ${Number(transaction.credit).toFixed(2)}` : '-'}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => handleOpenDialog(transaction)}
                                                            className="h-8 w-8 p-0"
                                                        >
                                                            <Edit className="h-4 w-4 text-blue-600" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => handleDelete(transaction.id)}
                                                            className="h-8 w-8 p-0"
                                                        >
                                                            <Trash2 className="h-4 w-4 text-red-600" />
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        ) : (
                            <div className="text-center py-12 text-gray-500">
                                <Package className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                                <p className="font-medium">No transactions found</p>
                                <p className="text-sm mt-2">Click "Add Transaction" to create a new transaction</p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Transaction Dialog */}
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogContent className="max-w-2xl">
                        <DialogHeader>
                            <DialogTitle>{editingTransaction ? 'Edit Transaction' : 'Add Transaction'}</DialogTitle>
                            <DialogDescription>
                                {editingTransaction ? 'Update the transaction details' : 'Create a new manual transaction for this supplier'}
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <Label htmlFor="date">Date <span className="text-red-500">*</span></Label>
                                    <Input
                                        id="date"
                                        type="date"
                                        {...register('date', { required: 'Date is required' })}
                                        className="mt-1.5"
                                    />
                                    {errors.date && <p className="text-sm text-red-600 mt-1">{errors.date.message}</p>}
                                </div>
                                <div>
                                    <Label htmlFor="type">Type <span className="text-red-500">*</span></Label>
                                    <Select
                                        value={transactionType}
                                        onValueChange={(value) => setValue('type', value as any)}
                                    >
                                        <SelectTrigger className="mt-1.5">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="PURCHASE">Purchase</SelectItem>
                                            <SelectItem value="PAYMENT">Payment</SelectItem>
                                            <SelectItem value="RETURN">Return</SelectItem>
                                            <SelectItem value="ADJUSTMENT">Adjustment</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div>
                                <Label htmlFor="reference">Reference <span className="text-red-500">*</span></Label>
                                <Input
                                    id="reference"
                                    {...register('reference', { required: 'Reference is required' })}
                                    placeholder="e.g. TXN-001"
                                    className="mt-1.5"
                                />
                                {errors.reference && <p className="text-sm text-red-600 mt-1">{errors.reference.message}</p>}
                            </div>

                            <div>
                                <Label htmlFor="description">Description <span className="text-red-500">*</span></Label>
                                <Input
                                    id="description"
                                    {...register('description', { required: 'Description is required' })}
                                    placeholder="Transaction description"
                                    className="mt-1.5"
                                />
                                {errors.description && <p className="text-sm text-red-600 mt-1">{errors.description.message}</p>}
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <Label htmlFor="amount">
                                        {(transactionType === 'PURCHASE' || transactionType === 'ADJUSTMENT') ? 'Amount (Debit)' : 'Amount (Credit)'} <span className="text-red-500">*</span>
                                    </Label>
                                    <Input
                                        id="amount"
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        {...register(
                                            (transactionType === 'PURCHASE' || transactionType === 'ADJUSTMENT') ? 'debit' : 'credit',
                                            {
                                                required: 'Amount is required',
                                                min: { value: 0.01, message: 'Amount must be greater than 0' },
                                                valueAsNumber: true,
                                            }
                                        )}
                                        placeholder="0.00"
                                        className="mt-1.5"
                                    />
                                    {errors.debit && <p className="text-sm text-red-600 mt-1">{errors.debit.message}</p>}
                                    {errors.credit && <p className="text-sm text-red-600 mt-1">{errors.credit.message}</p>}
                                </div>
                                <div>
                                    <Label htmlFor="notes">Notes</Label>
                                    <Textarea
                                        id="notes"
                                        {...register('notes')}
                                        rows={3}
                                        placeholder="Additional notes (optional)"
                                        className="mt-1.5"
                                    />
                                </div>
                            </div>

                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={handleCloseDialog}
                                    disabled={createMutation.isPending || updateMutation.isPending}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={createMutation.isPending || updateMutation.isPending}
                                    className="bg-green-600 hover:bg-green-700 text-white"
                                >
                                    {(createMutation.isPending || updateMutation.isPending) ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Saving...
                                        </>
                                    ) : (
                                        editingTransaction ? 'Update Transaction' : 'Create Transaction'
                                    )}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>
        </ProtectedRoute>
    )
}

