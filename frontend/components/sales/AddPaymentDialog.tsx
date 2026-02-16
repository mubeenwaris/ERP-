
'use client'

import { useState, useEffect } from 'react'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { useAddSalePayment } from '@/hooks/useSalesOrders'
import { DollarSign } from 'lucide-react'

interface AddPaymentDialogProps {
    isOpen: boolean
    onClose: () => void
    sale: any
}

export function AddPaymentDialog({ isOpen, onClose, sale }: AddPaymentDialogProps) {
    const [amount, setAmount] = useState<string>('')
    const [paymentMethod, setPaymentMethod] = useState<string>('CASH')
    const [reference, setReference] = useState<string>('')
    const [notes, setNotes] = useState<string>('')

    const addPaymentMutation = useAddSalePayment()

    const remainingAmount = sale ? (Number(sale.totalAmount || 0) - Number(sale.amountPaid || 0)) : 0

    useEffect(() => {
        if (isOpen && sale) {
            setAmount(remainingAmount.toString())
        }
    }, [isOpen, sale, remainingAmount])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!sale) return

        const paymentAmount = parseFloat(amount)
        if (isNaN(paymentAmount) || paymentAmount <= 0) {
            return
        }

        await addPaymentMutation.mutateAsync({
            saleId: sale.id,
            data: {
                paymentMethod,
                amount: paymentAmount,
                referenceNumber: reference,
                notes,
            },
        })

        onClose()
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px]">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <DollarSign className="h-5 w-5 text-green-600" />
                            Add Payment
                        </DialogTitle>
                        <DialogDescription>
                            Record a new payment for sale {sale?.saleNumber || sale?.orderNumber || 'Order'}.
                            <br />
                            Remaining balance: <span className="font-bold text-gray-900">${remainingAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="amount" className="text-right text-gray-700">
                                Amount
                            </Label>
                            <Input
                                id="amount"
                                type="number"
                                step="0.01"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                className="col-span-3 border-gray-300 focus:ring-green-500"
                                required
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="method" className="text-right text-gray-700">
                                Method
                            </Label>
                            <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                                <SelectTrigger className="col-span-3 border-gray-300">
                                    <SelectValue placeholder="Select method" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="CASH">Cash</SelectItem>
                                    <SelectItem value="CARD">Card</SelectItem>
                                    <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                                    <SelectItem value="CHEQUE">Cheque</SelectItem>
                                    <SelectItem value="MOBILE_PAYMENT">Mobile Payment</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="reference" className="text-right text-gray-700">
                                Reference
                            </Label>
                            <Input
                                id="reference"
                                value={reference}
                                onChange={(e) => setReference(e.target.value)}
                                placeholder="Ref #, Tx ID, etc."
                                className="col-span-3 border-gray-300 focus:ring-green-500"
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="notes" className="text-right text-gray-700">
                                Notes
                            </Label>
                            <Input
                                id="notes"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                className="col-span-3 border-gray-300 focus:ring-green-500"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} className="border-gray-300 text-gray-700 hover:bg-gray-100">
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={addPaymentMutation.isPending}
                            className="bg-green-600 hover:bg-green-700 text-white"
                        >
                            {addPaymentMutation.isPending ? 'Processing...' : 'Record Payment'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
