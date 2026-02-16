'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm, useFieldArray } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { format } from 'date-fns'
import { toast } from 'react-hot-toast'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Alert, AlertDescription } from '@/components/ui/alert'

import { ArrowLeft, Package, Search, Trash2 } from 'lucide-react'
import { apiClient } from '@/lib/api-client'

const purchaseItemSchema = z.object({
  id: z.string().optional(),
  productId: z.string().min(1, 'Product is required'),
  productName: z.string().optional(),
  productSku: z.string().optional(),
  quantity: z.number().min(0.01, 'Quantity must be greater than 0'),
  costPrice: z.number().min(0, 'Cost price must be greater than or equal to 0'),
  retailPrice: z.number().min(0, 'Retail price must be greater than or equal to 0'),
  expiryDate: z.string().optional(),
  totalPrice: z.number().min(0, 'Line total must be greater than or equal to 0'),
})

const purchaseOrderSchema = z.object({
  supplierId: z.string().min(1, 'Supplier is required'),
  referenceNo: z.string().optional(),
  orderDate: z.string().min(1, 'Order date is required'),
  expectedDate: z.string().optional(),
  remarks: z.string().optional(),
  status: z.enum(['PENDING', 'PARTIAL', 'CANCELLED', 'RECEIVED']).optional(),
  paymentStatus: z.enum(['PENDING', 'PARTIAL', 'PAID']).optional(),
  amountPaid: z.number().min(0, 'Amount paid must be greater than or equal to 0').optional(),
  items: z.array(purchaseItemSchema).min(1, 'At least one item is required'),
})

type PurchaseOrderForm = z.infer<typeof purchaseOrderSchema>
type PurchaseItemForm = z.infer<typeof purchaseItemSchema>

interface Supplier {
  id: string
  name: string
  contactPerson?: string
  email?: string
  phone?: string
}

interface Product {
  id: string
  name: string
  sku: string
  costPrice?: number
  sellingPrice?: number
  uom: {
    symbol: string
  }
}

interface PurchaseOrderResponse {
  id: string
  supplierId: string
  referenceNo?: string | null
  orderDate: string
  expectedDate?: string | null
  remarks?: string | null
  status: 'PENDING' | 'PARTIAL' | 'CANCELLED' | 'RECEIVED'
  paymentStatus: 'PENDING' | 'PARTIAL' | 'PAID'
  amountPaid: number
  supplier?: {
    id: string
    name: string
  }
  items: Array<{
    id: string
    productId: string
    quantity: number
    costPrice: number
    retailPrice: number
    expiryDate?: string | null
    totalPrice: number
    product: {
      name: string
      sku: string
      uom: {
        symbol: string
      }
    }
  }>
}

const supplierOptions = (suppliers: Supplier[] | undefined) => suppliers?.map((supplier) => ({
  label: supplier.name,
  value: supplier.id,
})) ?? []

export default function EditPurchaseOrderPage() {
  const router = useRouter()
  const params = useParams()
  const purchaseOrderId = params?.id ? params.id.toString() : ''

  const queryClient = useQueryClient()
  const [searchTerm, setSearchTerm] = useState('')
  const [showProductSearch, setShowProductSearch] = useState(false)

  const form = useForm<PurchaseOrderForm>({
    resolver: zodResolver(purchaseOrderSchema),
    defaultValues: {
      supplierId: '',
      referenceNo: '',
      orderDate: '',
      expectedDate: '',
      remarks: '',
      status: 'PENDING',
      paymentStatus: 'PENDING',
      amountPaid: 0,
      items: [],
    },
  })

  const { fields, append, remove, replace } = useFieldArray({
    control: form.control,
    name: 'items',
  })

  const { data: suppliers } = useQuery<Supplier[]>({
    queryKey: ['suppliers'],
    queryFn: async () => {
      const response = await apiClient.get('/suppliers')
      const responseData = response.data

      // Handle wrapped response: { success, message, data: { data: [...], meta: {...} } }
      if (
        responseData &&
        typeof responseData === 'object' &&
        'data' in responseData &&
        responseData.data &&
        typeof responseData.data === 'object' &&
        'data' in responseData.data &&
        Array.isArray(responseData.data.data)
      ) {
        return responseData.data.data as Supplier[]
      }

      // Handle { data: [...] } or direct array
      if (
        responseData &&
        typeof responseData === 'object' &&
        'data' in responseData &&
        Array.isArray(responseData.data)
      ) {
        return responseData.data as Supplier[]
      }

      if (Array.isArray(responseData)) {
        return responseData as Supplier[]
      }

      return [] as Supplier[]
    },
    staleTime: 5 * 60 * 1000,
  })
  const supplierList: Supplier[] = Array.isArray(suppliers) ? suppliers : []

  const { data: products } = useQuery<{ data: Product[] }>({
    queryKey: ['products', { search: searchTerm || '' }],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (searchTerm) params.append('search', searchTerm)
      params.append('status', 'active')
      params.append('limit', '25')
      const response = await apiClient.get(`/products?${params.toString()}`)
      return response.data
    },
    enabled: showProductSearch && searchTerm.length > 2,
    staleTime: 60 * 1000,
  })

  const { data: purchaseOrder, isLoading, error } = useQuery<PurchaseOrderResponse>({
    queryKey: ['purchase-order', purchaseOrderId],
    enabled: Boolean(purchaseOrderId),
    queryFn: async () => {
      const response = await apiClient.get(`/purchases/${purchaseOrderId}`)
      const responseData = response.data

      // Handle wrapped response: { success, message, data: {...} } or direct object
      if (
        responseData &&
        typeof responseData === 'object' &&
        'data' in responseData &&
        responseData.data &&
        !Array.isArray(responseData.data)
      ) {
        return responseData.data as PurchaseOrderResponse
      }

      return responseData as PurchaseOrderResponse
    },
    refetchOnWindowFocus: false,
  })

  useEffect(() => {
    if (!purchaseOrder) return

    const items = Array.isArray(purchaseOrder.items) ? purchaseOrder.items : []

    form.reset({
      supplierId: purchaseOrder.supplier?.id || purchaseOrder.supplierId || '',
      referenceNo: purchaseOrder.referenceNo || '',
      orderDate: purchaseOrder.orderDate ? purchaseOrder.orderDate.slice(0, 10) : format(new Date(), 'yyyy-MM-dd'),
      expectedDate: purchaseOrder.expectedDate ? purchaseOrder.expectedDate.slice(0, 10) : '',
      remarks: purchaseOrder.remarks || '',
      status: purchaseOrder.status,
      paymentStatus: purchaseOrder.paymentStatus,
      amountPaid: Number(purchaseOrder.amountPaid || 0),
      items: items.map((item) => ({
        id: item.id,
        productId: item.productId,
        productName: item.product.name,
        productSku: item.product.sku,
        quantity: Number(item.quantity),
        costPrice: Number(item.costPrice),
        retailPrice: Number(item.retailPrice),
        expiryDate: item.expiryDate ? item.expiryDate.slice(0, 10) : '',
        totalPrice: Number(item.totalPrice),
      })),
    })

    replace(
      items.map((item) => ({
        id: item.id,
        productId: item.productId,
        productName: item.product.name,
        productSku: item.product.sku,
        quantity: Number(item.quantity),
        costPrice: Number(item.costPrice),
        retailPrice: Number(item.retailPrice),
        expiryDate: item.expiryDate ? item.expiryDate.slice(0, 10) : '',
        totalPrice: Number(item.totalPrice),
      })) as PurchaseItemForm[]
    )
  }, [purchaseOrder, form, replace])

  const updateMutation = useMutation({
    mutationFn: async (data: PurchaseOrderForm) => {
      const payload = {
        supplierId: data.supplierId,
        referenceNo: data.referenceNo || undefined,
        orderDate: data.orderDate,
        expectedDate: data.expectedDate || undefined,
        remarks: data.remarks || undefined,
        status: data.status,
        paymentStatus: data.paymentStatus,
        amountPaid: data.amountPaid,
        items: data.items.map((item) => ({
          id: item.id,
          productId: item.productId,
          quantity: item.quantity,
          costPrice: item.costPrice,
          retailPrice: item.retailPrice,
          expiryDate: item.expiryDate || undefined,
          totalPrice: item.totalPrice,
        })),
      }

      const response = await apiClient.patch(`/purchases/${purchaseOrderId}`, payload)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchases'] })
      queryClient.invalidateQueries({ queryKey: ['purchase-order', purchaseOrderId] })
      toast.success('Purchase order updated successfully')
      router.push('/dashboard/purchases')
    },
    onError: (err: any) => {
      console.error('Failed to update purchase order', err)
      toast.error(err.response?.data?.message || 'Failed to update purchase order')
    },
  })

  const handleAddProduct = (product: Product) => {
    const quantity = 1
    const costPrice = Number(product.costPrice || 0)
    const totalPrice = quantity * costPrice

    const newItem: PurchaseItemForm = {
      productId: product.id,
      productName: product.name,
      productSku: product.sku,
      quantity,
      costPrice,
      retailPrice: Number(product.sellingPrice || costPrice),
      expiryDate: '',
      totalPrice,
    }

    append(newItem)
    setShowProductSearch(false)
    setSearchTerm('')
  }

  const watchedItems = form.watch('items') || []
  const totalAmount = useMemo(
    () => watchedItems.reduce((sum, item) => sum + (item.totalPrice || 0), 0),
    [watchedItems],
  )

  const handleQuantityChange = (index: number, quantity: number) => {
    const costPrice = form.getValues(`items.${index}.costPrice`) || 0
    form.setValue(`items.${index}.quantity`, quantity)
    form.setValue(`items.${index}.totalPrice`, Number((quantity * costPrice).toFixed(2)))
  }

  const handleCostPriceChange = (index: number, costPrice: number) => {
    const quantity = form.getValues(`items.${index}.quantity`) || 0
    form.setValue(`items.${index}.costPrice`, costPrice)
    form.setValue(`items.${index}.totalPrice`, Number((quantity * costPrice).toFixed(2)))
  }

  const handleRetailPriceChange = (index: number, retailPrice: number) => {
    form.setValue(`items.${index}.retailPrice`, retailPrice)
  }

  const handleSubmitForm = (data: PurchaseOrderForm) => {
    const payloadPreview = {
      supplierId: data.supplierId,
      orderDate: data.orderDate,
      itemsCount: data.items?.length ?? 0,
    }
    console.log('Submitting purchase order update:', payloadPreview)
    updateMutation.mutate(data)
  }

  // Ensure supplierId is set when both order and suppliers are loaded
  useEffect(() => {
    if (!purchaseOrder) return
    if (!suppliers || suppliers.length === 0) return
    const supplierIdFromOrder = purchaseOrder.supplier?.id || purchaseOrder.supplierId || ''
    if (supplierIdFromOrder && supplierIdFromOrder !== form.getValues('supplierId')) {
      form.setValue('supplierId', supplierIdFromOrder, { shouldDirty: false })
    }
  }, [purchaseOrder, suppliers, form])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="h-16 w-16 rounded-full border-b-2 border-primary animate-spin" />
      </div>
    )
  }

  if (error) {
    return (
      <Alert>
        <AlertDescription>
          Failed to load purchase order. Please try again.
        </AlertDescription>
      </Alert>
    )
  }

  if (!purchaseOrderId) {
    return (
      <Alert>
        <AlertDescription>Invalid purchase order identifier.</AlertDescription>
      </Alert>
    )
  }

  const supplierIdFromOrder = purchaseOrder?.supplier?.id || purchaseOrder?.supplierId || ''
  const supplierIdValue = (form.watch('supplierId') || supplierIdFromOrder) || undefined
  const isReadOnly = purchaseOrder?.status === 'RECEIVED'

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="text-gray-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-white">Edit Purchase Order</h1>
          <p className="text-gray-400">Update supplier, items, and order details</p>
        </div>
      </div>

      <form className="space-y-6">
        {isReadOnly && (
          <Alert>
            <AlertDescription>
              This purchase order has status <span className="font-semibold">RECEIVED</span> and
              cannot be edited. To change payments, use the dedicated payment workflow instead.
            </AlertDescription>
          </Alert>
        )}

        <fieldset disabled={isReadOnly} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-white">Order Information</CardTitle>
              <CardDescription className="text-gray-400">
                Update supplier and key order details
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-gray-300">Supplier *</Label>
                  <Select
                    value={supplierIdValue}
                    onValueChange={(value) => form.setValue('supplierId', value)}
                  >
                    <SelectTrigger className="bg-gray-700 border-gray-600 text-white">
                      <SelectValue placeholder="Select supplier" />
                    </SelectTrigger>
                    <SelectContent>
                      {supplierList.map((supplier) => (
                        <SelectItem key={supplier.id} value={supplier.id}>
                          {supplier.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {form.formState.errors.supplierId && (
                    <p className="text-sm text-red-400">{form.formState.errors.supplierId.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label className="text-gray-300">Reference Number</Label>
                  <Input
                    {...form.register('referenceNo')}
                    placeholder="PO-REF-123"
                    className="bg-gray-700 border-gray-600 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-gray-300">Order Date *</Label>
                  <Input
                    type="date"
                    {...form.register('orderDate')}
                    className="bg-gray-700 border-gray-600 text-white"
                  />
                  {form.formState.errors.orderDate && (
                    <p className="text-sm text-red-400">{form.formState.errors.orderDate.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label className="text-gray-300">Expected Date</Label>
                  <Input
                    type="date"
                    {...form.register('expectedDate')}
                    className="bg-gray-700 border-gray-600 text-white"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-gray-300">Remarks</Label>
                <Textarea
                  rows={3}
                  {...form.register('remarks')}
                  placeholder="Add notes for this purchase order"
                  className="bg-gray-700 border-gray-600 text-white"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="text-gray-300">Order Status</Label>
                  <Select
                    value={form.watch('status') || 'PENDING'}
                    onValueChange={(value) => form.setValue('status', value as any)}
                  >
                    <SelectTrigger className="bg-gray-700 border-gray-600 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PENDING">Pending</SelectItem>
                      <SelectItem value="PARTIAL">Partial</SelectItem>
                      <SelectItem value="CANCELLED">Cancelled</SelectItem>
                      <SelectItem value="RECEIVED">Received</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-gray-300">Payment Status</Label>
                  <Select
                    value={form.watch('paymentStatus') || 'PENDING'}
                    onValueChange={(value) => form.setValue('paymentStatus', value as any)}
                  >
                    <SelectTrigger className="bg-gray-700 border-gray-600 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PENDING">Pending</SelectItem>
                      <SelectItem value="PARTIAL">Partial</SelectItem>
                      <SelectItem value="PAID">Paid</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-gray-300">Amount Paid</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    {...form.register('amountPaid', {
                      valueAsNumber: true,
                      setValueAs: (value) => {
                        if (value === '' || value === null || value === undefined) {
                          return 0
                        }
                        const parsed = Number(value)
                        return Number.isNaN(parsed) ? 0 : parsed
                      },
                    })}
                    className="bg-gray-700 border-gray-600 text-white"
                  />
                  {form.formState.errors.amountPaid && (
                    <p className="text-sm text-red-400">
                      {form.formState.errors.amountPaid.message}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-white">Order Items</CardTitle>
              <CardDescription className="text-gray-400">
                Update quantities, prices, and add or remove products
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2 items-center">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Search products by name or SKU..."
                    value={searchTerm}
                    onChange={(event) => {
                      setSearchTerm(event.target.value)
                      setShowProductSearch(true)
                    }}
                    className="pl-10 bg-gray-700 border-gray-600 text-white"
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="border-gray-600 text-gray-300 hover:bg-gray-700"
                  onClick={() => setShowProductSearch((prev) => !prev)}
                >
                  <Search className="h-4 w-4 mr-2" />
                  Search
                </Button>
              </div>

              {showProductSearch && products?.data && (
                <div className="border border-gray-600 rounded-lg bg-gray-700 max-h-60 overflow-y-auto">
                  {products.data.map((product) => (
                    <div
                      key={product.id}
                      className="p-3 hover:bg-gray-600 cursor-pointer border-b border-gray-600 last:border-b-0"
                      onClick={() => handleAddProduct(product)}
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <div className="font-medium text-white">{product.name}</div>
                          <div className="text-sm text-gray-400">SKU: {product.sku}</div>
                        </div>
                        <div className="text-right text-sm text-gray-300">
                          <div>Cost: Rs. {Number(product.costPrice || 0).toFixed(2)}</div>
                          <div>Retail: Rs. {Number(product.sellingPrice || 0).toFixed(2)}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {fields.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-gray-700">
                        <TableHead className="text-gray-300">Product</TableHead>
                        <TableHead className="text-gray-300">Quantity</TableHead>
                        <TableHead className="text-gray-300">Cost Price</TableHead>
                        <TableHead className="text-gray-300">Retail Price</TableHead>
                        <TableHead className="text-gray-300">Expiry</TableHead>
                        <TableHead className="text-gray-300">Line Total</TableHead>
                        <TableHead className="text-gray-300">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {fields.map((field, index) => (
                        <TableRow key={field.id} className="border-gray-700">
                          <TableCell className="text-white">
                            <div>
                              <div className="font-medium">
                                {field.productName || 'Product'}
                              </div>
                              <div className="text-sm text-gray-400">
                                SKU: {field.productSku || 'N/A'}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="0.01"
                              step="0.01"
                              className="w-24 bg-gray-700 border-gray-600 text-white"
                              {...form.register(`items.${index}.quantity`, {
                                valueAsNumber: true,
                                onChange: (event) =>
                                  handleQuantityChange(index, parseFloat(event.target.value) || 0),
                              })}
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              className="w-24 bg-gray-700 border-gray-600 text-white"
                              {...form.register(`items.${index}.costPrice`, {
                                valueAsNumber: true,
                                onChange: (event) =>
                                  handleCostPriceChange(index, parseFloat(event.target.value) || 0),
                              })}
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              className="w-24 bg-gray-700 border-gray-600 text-white"
                              {...form.register(`items.${index}.retailPrice`, {
                                valueAsNumber: true,
                                onChange: (event) =>
                                  handleRetailPriceChange(index, parseFloat(event.target.value) || 0),
                              })}
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="date"
                              className="bg-gray-700 border-gray-600 text-white"
                              {...form.register(`items.${index}.expiryDate`)}
                            />
                          </TableCell>
                          <TableCell className="text-white font-medium">
                            Rs. {Number(form.watch(`items.${index}.totalPrice`) || 0).toFixed(2)}
                          </TableCell>
                          <TableCell>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-red-400 hover:text-red-300"
                              onClick={() => remove(index)}
                              disabled={fields.length === 1}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center py-10 text-gray-400">
                  <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No products selected. Search and add products to this order.</p>
                </div>
              )}
            </CardContent>
          </Card>

          {fields.length > 0 && (
            <Card className="bg-gray-800/50 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white">Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between text-gray-300">
                  <span>Total Items</span>
                  <span className="text-white font-semibold">{fields.length}</span>
                </div>
                <div className="flex justify-between text-gray-300">
                  <span>Total Quantity</span>
                  <span className="text-white font-semibold">
                    {watchedItems.reduce((sum, item) => sum + (item.quantity || 0), 0)}
                  </span>
                </div>
                <div className="flex justify-between text-lg font-bold">
                  <span className="text-white">Total Amount</span>
                  <span className="text-white">Rs. {Number(totalAmount).toFixed(2)}</span>
                </div>
              </CardContent>
            </Card>
          )}

          {form.formState.errors.items && (
            <div className="text-sm text-red-400">
              {form.formState.errors.items.message}
            </div>
          )}
        </fieldset>

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            className="border-gray-600 text-gray-300 hover:bg-gray-700"
            onClick={() => router.back()}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={isReadOnly || updateMutation.isPending}
            onClick={
              isReadOnly
                ? () => toast.error('Cannot update a received purchase order')
                : form.handleSubmit(handleSubmitForm)
            }
          >
            {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </div>
  )
}

