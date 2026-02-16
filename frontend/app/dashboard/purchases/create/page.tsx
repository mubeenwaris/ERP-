'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query'
import { toast } from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { ShoppingCart, Save, ArrowLeft, Trash2, Search, Plus, Calendar, Loader2 } from 'lucide-react'
import { format } from 'date-fns'
import { apiClient } from '@/lib/api-client'

// Types for our local state
interface ProductRow {
    id: string
    name: string
    quantity: number
    rate: number
    productId?: string // Will be populated when product is found
}

interface Supplier {
    id: string
    name: string
}

interface Product {
    id: string
    name: string
    sku: string
    costPrice?: number
    sellingPrice?: number
}

export default function CreatePurchaseOrderPage() {
    const router = useRouter()
    const queryClient = useQueryClient()

    // State
    const [date] = useState(new Date())
    const [products, setProducts] = useState<ProductRow[]>([])
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [formData, setFormData] = useState({
        branch: '',
        store: '',
        businessAccount: '',
        salesPoint: '',
        companyDc: '',
        invoiceNo: 'New INV',
        makerUser: 'Admin',
        orderDate: format(new Date(), 'yyyy-MM-dd'),
        remarks: ''
    })

    // Fetch suppliers
    const { data: suppliersData } = useQuery<{ data: Supplier[] }>({
        queryKey: ['suppliers'],
        queryFn: async () => {
            const response = await apiClient.get('/suppliers')
            return response.data
        },
        staleTime: 5 * 60 * 1000,
    })

    const suppliers = suppliersData?.data || []

    // Manual Product Add
    const handleAddRow = () => {
        const newProduct: ProductRow = {
            id: Math.random().toString(36).substr(2, 9),
            name: '',
            quantity: 1,
            rate: 0
        }
        setProducts([...products, newProduct])
    }

    const handleRemoveProduct = (id: string) => {
        setProducts(products.filter(p => p.id !== id))
    }

    const updateProduct = (id: string, field: keyof ProductRow, value: string | number) => {
        setProducts(products.map(p =>
            p.id === id ? { ...p, [field]: value } : p
        ))
    }

    // Calculations
    const totalBookingValue = products.reduce((sum, p) => sum + (p.quantity * p.rate), 0)

    // Create purchase order mutation
    const createMutation = useMutation({
        mutationFn: async (data: any) => {
            const response = await apiClient.post('/purchases', data)
            return response.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['purchases'] })
            toast.success('Purchase order created successfully')
            router.push('/dashboard/purchases')
        },
        onError: (error: any) => {
            console.error('Purchase order creation error:', error)
            toast.error(error.response?.data?.message || 'Failed to create purchase order')
            setIsSubmitting(false)
        },
    })

    // Helper function to find product by name
    const findProductByName = async (productName: string): Promise<Product | null> => {
        try {
            const response = await apiClient.get(`/products?search=${encodeURIComponent(productName)}&status=active&limit=10`)
            const products: Product[] = response.data?.data || []
            // Try to find exact match first, then partial match
            const exactMatch = products.find(p => p.name.toLowerCase() === productName.toLowerCase())
            if (exactMatch) return exactMatch
            return products[0] || null
        } catch (error) {
            console.error('Error searching for product:', error)
            return null
        }
    }

    // Handle form submission
    const handleSubmit = async () => {
        // Validation
        if (!formData.businessAccount) {
            toast.error('Please select a supplier')
            return
        }

        if (products.length === 0) {
            toast.error('Please add at least one item')
            return
        }

        // Validate all products have names, quantities, and rates
        const invalidProducts = products.filter(p => !p.name.trim() || p.quantity <= 0 || p.rate <= 0)
        if (invalidProducts.length > 0) {
            toast.error('Please fill in all product details (name, quantity, and rate)')
            return
        }

        setIsSubmitting(true)

        try {
            // Find product IDs for all products
            const itemsWithProductIds = await Promise.all(
                products.map(async (product) => {
                    const foundProduct = await findProductByName(product.name.trim())
                    if (!foundProduct) {
                        throw new Error(`Product "${product.name}" not found. Please ensure the product exists in the system.`)
                    }
                    return {
                        productId: foundProduct.id,
                        quantity: product.quantity,
                        costPrice: product.rate,
                        retailPrice: foundProduct.sellingPrice || product.rate,
                        totalPrice: product.quantity * product.rate,
                    }
                })
            )

            // Prepare the purchase order data
            const purchaseOrderData = {
                supplierId: formData.businessAccount,
                referenceNo: formData.invoiceNo || formData.companyDc || undefined,
                orderDate: formData.orderDate,
                remarks: formData.remarks || undefined,
                items: itemsWithProductIds,
            }

            // Submit the purchase order
            createMutation.mutate(purchaseOrderData)
        } catch (error: any) {
            toast.error(error.message || 'Failed to create purchase order')
            setIsSubmitting(false)
        }
    }

    return (
        <ProtectedRoute>
            <div className="factory-section">
                <div className="factory-page-container">
                    <div className="space-y-6">
                        {/* Page Header */}
                        <div className="flex items-center gap-4">
                            <Button
                                variant="ghost"
                                onClick={() => router.back()}
                                className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                            >
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back
                            </Button>
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                                    <ShoppingCart className="h-8 w-8 text-green-600" />
                                    Purchase Order
                                </h1>
                                <p className="text-gray-600 mt-1">
                                    Create and manage supplier purchase orders
                                </p>
                            </div>
                        </div>

                        {/* Section 1: Header Form */}
                        <Card className="bg-white border border-green-100 shadow-sm">
                            <CardHeader className="pb-4">
                                <CardTitle className="text-gray-900 text-lg">Order Details</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Left Column */}
                                    <div className="space-y-4">
                                        <div>
                                            <Label className="text-gray-700 font-medium">Branch <span className="text-red-500">*</span></Label>
                                            <Input
                                                placeholder="Enter Branch"
                                                value={formData.branch}
                                                onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                                                className="mt-1.5 h-10 border-gray-300 focus:ring-green-500"
                                            />
                                        </div>
                                        <div>
                                            <Label className="text-gray-700 font-medium">Store <span className="text-red-500">*</span></Label>
                                            <Input
                                                placeholder="Enter Store"
                                                value={formData.store}
                                                onChange={(e) => setFormData({ ...formData, store: e.target.value })}
                                                className="mt-1.5 h-10 border-gray-300 focus:ring-green-500"
                                            />
                                        </div>
                                    </div>

                                    {/* Right Column */}
                                    <div className="space-y-4">
                                        <div>
                                            <Label className="text-gray-700 font-medium">Invoice #</Label>
                                            <Input
                                                value={formData.invoiceNo}
                                                onChange={(e) => setFormData({ ...formData, invoiceNo: e.target.value })}
                                                className="mt-1.5 h-10 border-gray-300 focus:ring-green-500"
                                            />
                                        </div>
                                        <div>
                                            <Label className="text-gray-700 font-medium">Maker User</Label>
                                            <Input
                                                value={formData.makerUser}
                                                onChange={(e) => setFormData({ ...formData, makerUser: e.target.value })}
                                                className="mt-1.5 h-10 border-gray-300 focus:ring-green-500"
                                            />
                                        </div>
                                        <div>
                                            <Label className="text-gray-700 font-medium">Date</Label>
                                            <div className="relative mt-1.5">
                                                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                                                <Input
                                                    value={format(date, 'dd/MM/yyyy')}
                                                    disabled
                                                    className="pl-9 h-10 bg-gray-50 text-gray-500 border-gray-200"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Section 2: Business Details */}
                        <Card className="bg-white border border-gray-200 shadow-sm">
                            <CardHeader className="pb-4">
                                <CardTitle className="text-gray-900 text-lg">Business Details</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-4">
                                        <div>
                                            <Label className="text-gray-700 font-medium">Business Account Name <span className="text-red-500">*</span></Label>
                                            <Select
                                                value={formData.businessAccount}
                                                onValueChange={(val) => setFormData({ ...formData, businessAccount: val })}
                                            >
                                                <SelectTrigger className="mt-1.5 h-10 border-gray-300 focus:ring-green-500">
                                                    <SelectValue placeholder="Select Supplier" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {suppliers.length === 0 ? (
                                                        <SelectItem value="" disabled>Loading suppliers...</SelectItem>
                                                    ) : (
                                                        suppliers.map((supplier) => (
                                                            <SelectItem key={supplier.id} value={supplier.id}>
                                                                {supplier.name}
                                                            </SelectItem>
                                                        ))
                                                    )}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div>
                                            <Label className="text-gray-700 font-medium">Sales Point</Label>
                                            <Select
                                                value={formData.salesPoint}
                                                onValueChange={(val) => setFormData({ ...formData, salesPoint: val })}
                                            >
                                                <SelectTrigger className="mt-1.5 h-10 border-gray-300 focus:ring-green-500">
                                                    <SelectValue placeholder="Select Point" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="pos1">POS Terminal 1</SelectItem>
                                                    <SelectItem value="pos2">Back Office</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                    <div className="space-y-4">
                                        <div>
                                            <Label className="text-gray-700 font-medium">Account Balance</Label>
                                            <div className="mt-1.5">
                                                <Badge variant="secondary" className="px-3 py-2 text-sm font-mono bg-blue-50 text-blue-700 border-blue-200">
                                                    $ 0.00
                                                </Badge>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <Label className="text-gray-700 font-medium">Company DC#</Label>
                                                <Input
                                                    value={formData.companyDc}
                                                    onChange={(e) => setFormData({ ...formData, companyDc: e.target.value })}
                                                    className="mt-1.5 h-10 border-gray-300 focus:ring-green-500"
                                                />
                                            </div>
                                            <div>
                                                <Label className="text-gray-700 font-medium">Order Date</Label>
                                                <Input
                                                    type="date"
                                                    value={formData.orderDate}
                                                    onChange={(e) => setFormData({ ...formData, orderDate: e.target.value })}
                                                    className="mt-1.5 h-10 border-gray-300 focus:ring-green-500"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Section 3: Product Table */}
                        <Card className="bg-white border border-gray-200 shadow-sm overflow-hidden">
                            <div className="p-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
                                <h3 className="font-semibold text-gray-700">Items</h3>
                                <Button onClick={handleAddRow} size="sm" className="bg-green-600 hover:bg-green-700 text-white">
                                    <Plus className="h-4 w-4 mr-2" />
                                    Add Item
                                </Button>
                            </div>
                            <div className="rounded-none border-b border-gray-200">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="bg-gray-50 border-gray-200">
                                            <TableHead className="w-[60px] font-semibold text-gray-700">Sr#</TableHead>
                                            <TableHead className="font-semibold text-gray-700">Product</TableHead>
                                            <TableHead className="w-[120px] font-semibold text-gray-700">QTY</TableHead>
                                            <TableHead className="w-[150px] font-semibold text-gray-700">Booking Rate</TableHead>
                                            <TableHead className="w-[150px] font-semibold text-gray-700 text-right">Booking Value</TableHead>
                                            <TableHead className="w-[80px] font-semibold text-gray-700 text-center">Action</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {products.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={6} className="h-32 text-center text-gray-500">
                                                    No items added. Click "Add Item" to start.
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            products.map((product, index) => (
                                                <TableRow key={product.id} className="hover:bg-gray-50 border-gray-100">
                                                    <TableCell className="font-medium text-gray-600">{index + 1}</TableCell>
                                                    <TableCell>
                                                        <Input
                                                            placeholder="Item Name"
                                                            value={product.name}
                                                            onChange={(e) => updateProduct(product.id, 'name', e.target.value)}
                                                            className="h-9 border-gray-300 focus:ring-green-500"
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <Input
                                                            type="number"
                                                            min="1"
                                                            value={product.quantity}
                                                            onChange={(e) => updateProduct(product.id, 'quantity', parseFloat(e.target.value) || 0)}
                                                            className="h-9 w-24 border-gray-300 focus:ring-green-500"
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <Input
                                                            type="number"
                                                            min="0"
                                                            step="0.01"
                                                            value={product.rate}
                                                            onChange={(e) => updateProduct(product.id, 'rate', parseFloat(e.target.value) || 0)}
                                                            className="h-9 w-32 border-gray-300 focus:ring-green-500"
                                                        />
                                                    </TableCell>
                                                    <TableCell className="text-right font-medium text-gray-900">
                                                        {(product.quantity * product.rate).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                                    </TableCell>
                                                    <TableCell className="text-center">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => handleRemoveProduct(product.id)}
                                                            className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 w-8 p-0"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </div>

                            {/* Section 4: Total Summary */}
                            <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-end">
                                <div className="text-right">
                                    <p className="text-sm text-gray-600 font-medium">Total Booking Value</p>
                                    <p className="text-2xl font-bold text-gray-900 mt-1">
                                        {totalBookingValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                    </p>
                                </div>
                            </div>
                        </Card>

                        {/* Section 5: Remarks */}
                        <Card className="bg-white border border-gray-200 shadow-sm">
                            <CardHeader className="pb-4">
                                <CardTitle className="text-gray-900 text-lg">Remarks</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <Textarea
                                    placeholder="Enter any additional notes..."
                                    value={formData.remarks}
                                    onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                                    className="resize-none border-gray-300 focus:ring-green-500 focus:border-green-500"
                                    rows={3}
                                />
                            </CardContent>
                        </Card>

                        {/* Section 6: Action Buttons */}
                        <div className="flex items-center justify-end gap-3 pt-2">
                            <Button
                                variant="outline"
                                onClick={() => router.back()}
                                className="border-gray-300 text-gray-700 hover:bg-gray-50"
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="outline"
                                className="border-green-600 text-green-700 hover:bg-green-50"
                            >
                                <Save className="h-4 w-4 mr-2" />
                                Save as Draft
                            </Button>
                            <Button
                                className="bg-green-600 hover:bg-green-700 text-white shadow-sm"
                                onClick={handleSubmit}
                                disabled={isSubmitting || createMutation.isPending}
                            >
                                {isSubmitting || createMutation.isPending ? (
                                    <>
                                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                        Submitting...
                                    </>
                                ) : (
                                    'Submit Purchase Order'
                                )}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </ProtectedRoute>
    )
}
