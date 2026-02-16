'use client'

import React, { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter, useSearchParams } from 'next/navigation'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Plus,
  Trash2,
  Search,
  Package,
  Calendar,
  DollarSign,
  ArrowLeft,
  Check,
  ChevronsUpDown
} from 'lucide-react'
import { apiClient } from '@/lib/api-client'
import { format } from 'date-fns'
import Link from 'next/link'
import { useCreateSalesOrder } from '@/hooks/useSalesOrders'
import { useCustomerLedgerOverview } from '@/hooks/useCustomerLedgerOverview'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { useWarehouses } from '@/hooks/useWarehouses'
import { BatchSelector } from '@/components/factory/batches/BatchSelector'
import { Warehouse } from 'lucide-react'

interface BatchSelection {
  batchId: string
  quantity: number
}

const salesItemSchema = z.object({
  productId: z.string().min(1, 'Product is required'),
  productName: z.string().optional(),
  productSku: z.string().optional(),
  quantity: z.number().min(0.01, 'Quantity must be greater than 0'),
  sellingPrice: z.number().min(0, 'Selling price must be greater than or equal to 0'),
  totalPrice: z.number().min(0, 'Total price must be greater than or equal to 0'),
  warehouseId: z.string().optional(),
  selectedBatches: z.array(z.object({
    batchId: z.string(),
    quantity: z.number(),
  })).optional(),
})

const salesOrderSchema = z.object({
  customerId: z.string().optional(), // Optional to match backend DTO
  warehouseId: z.string().optional(), // Warehouse for stock sourcing
  referenceNo: z.string().optional(),
  orderDate: z.string().min(1, 'Order date is required'),
  expectedDate: z.string().optional(),
  salesType: z.string().optional(),
  paymentTerms: z.string().optional(),
  remarks: z.string().optional(),
  items: z.array(salesItemSchema).min(1, 'At least one item is required'),
  brokerId: z.string().optional(),
  brokerCommissionRate: z.number().optional(),
})

type SalesOrderForm = z.infer<typeof salesOrderSchema>
type SalesItemForm = z.infer<typeof salesItemSchema>

interface Customer {
  id: string
  name: string
  email?: string
  phone?: string
  balance?: number
  customerNumber?: string
}

interface Product {
  id: string
  name: string
  sku: string
  uom: {
    symbol: string
  }
  costPrice?: number
  sellingPrice?: number
  stockBalances?: Array<{
    quantity: number
    location: {
      id: string
      name: string
    }
  }>
}

export default function CreateSalesOrderPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const queryClient = useQueryClient()
  const [searchTerm, setSearchTerm] = useState('')
  const [showProductSearch, setShowProductSearch] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [customerSearch, setCustomerSearch] = useState('')
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>('')
  const [customerComboboxOpen, setCustomerComboboxOpen] = useState(false)
  const [brokerComboboxOpen, setBrokerComboboxOpen] = useState(false)
  const [brokerSearch, setBrokerSearch] = useState('')
  const [expandedItemIndex, setExpandedItemIndex] = useState<number | null>(null)

  // Pre-fill customer from URL params
  const customerIdFromUrl = searchParams?.get('customerId')

  const form = useForm<SalesOrderForm>({
    resolver: zodResolver(salesOrderSchema),
    defaultValues: {
      customerId: customerIdFromUrl || '',
      warehouseId: '',
      orderDate: format(new Date(), 'yyyy-MM-dd'),
      salesType: 'RETAIL',
      paymentTerms: 'immediate',
      brokerId: '',
      items: [],
    },
  })

  // Fetch warehouses
  const { data: warehousesResponse } = useQuery({
    queryKey: ['warehouses', { status: 'ACTIVE', isActive: true }],
    queryFn: async () => {
      const { data: response } = await apiClient.get('/warehouses?status=ACTIVE&isActive=true&limit=100')
      const responseData = response?.data || response
      const warehousesArray = Array.isArray(responseData?.data)
        ? responseData.data
        : (Array.isArray(responseData) ? responseData : [])
      return { data: warehousesArray }
    },
    retry: 1,
    staleTime: 5 * 60 * 1000,
  })

  // Fetch brokers
  const { data: brokersResponse } = useQuery({
    queryKey: ['brokers', { status: 'ACTIVE' }],
    queryFn: async () => {
      const { data } = await apiClient.get('/brokers?status=ACTIVE')
      return Array.isArray(data) ? data : (data?.data || [])
    },
    staleTime: 5 * 60 * 1000,
  })



  // Set customer when URL param is available
  useEffect(() => {
    if (customerIdFromUrl) {
      form.setValue('customerId', customerIdFromUrl)
    }
  }, [customerIdFromUrl, form])

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'items',
  })

  // Locations removed - using warehouse only for stock management

  // Fetch ALL customers with balance (no search param to get all)
  const { data: customersResponse } = useQuery({
    queryKey: ['customers-with-balance'],
    queryFn: async (): Promise<{ data: Customer[] }> => {
      const { data: response } = await apiClient.get('/customers/ledger-overview')
      // Backend ResponseInterceptor wraps: { success: true, data: [...], message: "..." }
      const responseData = response?.data || response
      const customersArray = Array.isArray(responseData) ? responseData : (responseData?.data || [])
      return { data: customersArray }
    },
    retry: 1,
    staleTime: 5 * 60 * 1000,
  })

  // Suggest broker when customer changes
  useEffect(() => {
    const customerId = form.watch('customerId')
    if (customerId && customersResponse?.data) {
      // Logic for suggestion could go here
    }
  }, [form.watch('customerId'), customersResponse])

  // Filter customers client-side based on search term
  const filteredCustomers = customersResponse?.data?.filter((customer) => {
    if (!customerSearch) return true
    const search = customerSearch.toLowerCase()
    return (
      customer.name?.toLowerCase().includes(search) ||
      customer.email?.toLowerCase().includes(search) ||
      customer.phone?.toLowerCase().includes(search) ||
      customer.customerNumber?.toLowerCase().includes(search)
    )
  }) || []

  // Filter brokers client-side based on search term
  const filteredBrokers = (brokersResponse || []).filter((broker: any) => {
    if (!brokerSearch) return true
    const search = brokerSearch.toLowerCase()
    return (
      broker.name?.toLowerCase().includes(search) ||
      broker.brokerCode?.toLowerCase().includes(search) ||
      broker.phone?.toLowerCase().includes(search)
    )
  }) || []

  // Fetch products for search
  const { data: products } = useQuery({
    queryKey: ['products', { search: searchTerm }],
    queryFn: async (): Promise<{ data: Product[] }> => {
      const params = new URLSearchParams()
      if (searchTerm) params.append('search', searchTerm)
      params.append('status', 'active')
      params.append('limit', '20')

      const { data: response } = await apiClient.get(`/products?${params.toString()}`)
      const responseData = response?.data || response
      const productsArray = Array.isArray(responseData)
        ? responseData
        : (responseData?.data || [])
      return { data: productsArray }
    },
    enabled: showProductSearch && searchTerm.length > 2,
    retry: 1,
    staleTime: 1 * 60 * 1000,
  })

  // Extract products array from response (handles both array and paginated formats)
  const productsArray = products ? (Array.isArray(products) ? products : (products.data || [])) : []

  // Create sales order mutation
  const createMutation = useCreateSalesOrder()

  const handleAddProduct = (product: Product) => {
    const quantity = 1
    const sellingPrice = product.sellingPrice || 0
    const totalPrice = quantity * sellingPrice

    const newItem: SalesItemForm = {
      productId: product.id,
      productName: product.name,
      productSku: product.sku,
      quantity: quantity,
      sellingPrice: sellingPrice,
      totalPrice: totalPrice,
      warehouseId: selectedWarehouseId || form.watch('warehouseId') || '',
      selectedBatches: [],
    }
    append(newItem)
    setSelectedProduct(null)
    setShowProductSearch(false)
    setSearchTerm('')
  }

  const handleQuantityChange = (index: number, quantity: number) => {
    const currentSellingPrice = form.watch(`items.${index}.sellingPrice`) || 0
    const totalPrice = quantity * currentSellingPrice
    form.setValue(`items.${index}.quantity`, quantity)
    form.setValue(`items.${index}.totalPrice`, totalPrice)

    // Update batch selections if quantity changes
    const selectedBatches = form.watch(`items.${index}.selectedBatches`) || []
    const batchTotal = selectedBatches.reduce((sum, b) => sum + b.quantity, 0)
    if (quantity < batchTotal) {
      // Reduce batch quantities proportionally or remove excess
      const newBatches = selectedBatches.map(b => ({
        ...b,
        quantity: Math.min(b.quantity, quantity)
      })).filter(b => b.quantity > 0)
      form.setValue(`items.${index}.selectedBatches`, newBatches)
    }
  }

  const handleBatchSelectionChange = (index: number, batches: BatchSelection[]) => {
    form.setValue(`items.${index}.selectedBatches`, batches)
    const totalFromBatches = batches.reduce((sum, b) => sum + b.quantity, 0)
    // Update quantity to match batch selection if batches are selected
    if (totalFromBatches > 0) {
      form.setValue(`items.${index}.quantity`, totalFromBatches)
      const sellingPrice = form.watch(`items.${index}.sellingPrice`) || 0
      form.setValue(`items.${index}.totalPrice`, totalFromBatches * sellingPrice)
    }
  }

  const handleSellingPriceChange = (index: number, sellingPrice: number) => {
    const currentQuantity = form.watch(`items.${index}.quantity`) || 0
    const totalPrice = currentQuantity * sellingPrice
    form.setValue(`items.${index}.sellingPrice`, sellingPrice)
    form.setValue(`items.${index}.totalPrice`, totalPrice)
  }

  const calculateTotal = () => {
    const watchedItems = form.watch('items') || []
    return watchedItems.reduce((sum: number, item: any) => sum + (item.totalPrice || 0), 0)
  }

  const selectedCustomer = customersResponse?.data?.find(c => c.id === form.watch('customerId'))
  const customerBalance = selectedCustomer?.balance || 0

  const onSubmit = (data: SalesOrderForm) => {
    if (!selectedWarehouseId && !data.warehouseId) {
      toast.error('Please select a warehouse for stock management')
      return
    }

    if (!data.items || data.items.length === 0) {
      toast.error('Please add at least one item')
      return
    }

    // Transform the data to match POS API expectations
    const totalAmount = data.items.reduce((sum, item) => sum + item.totalPrice, 0)

    // Ensure customerId is either a valid UUID string or undefined (not empty string)
    const customerId = data.customerId && data.customerId.trim() !== '' ? data.customerId : undefined

    const selectedBroker = (brokersResponse || []).find((b: any) => b.id === data.brokerId)
    const brokerCommissionRate = selectedBroker?.commissionRate || 0

    const apiData = {
      // Only send fields that exist in CreateSaleDto / CreateSaleItemDto
      saleType: (data.salesType || 'RETAIL') as 'RETAIL' | 'SERVICE',
      customerId: customerId,
      // Stock will be checked from selected warehouse only
      warehouseId: selectedWarehouseId || data.warehouseId,
      brokerId: (data.brokerId && data.brokerId.trim() !== '' && data.brokerId !== 'no-broker') ? data.brokerId : undefined,
      brokerCommissionRate: brokerCommissionRate,
      items: data.items.map(item => ({
        productId: item.productId && item.productId.trim() !== '' ? item.productId : undefined,
        itemType: 'PRODUCT' as const,
        itemName: item.productName || 'Unknown Product',
        sku: item.productSku || undefined,
        quantity: Number(item.quantity),
        unitPrice: Number(item.sellingPrice),
      })),
      payments: [],
      taxRate: 0,
      notes: data.remarks && data.remarks.trim() !== '' ? data.remarks : undefined,
      isCreditSale: data.paymentTerms !== 'immediate',
      amountPaid: data.paymentTerms === 'immediate' ? Number(totalAmount) : 0,
      totalAmount: Number(totalAmount),
    }

    console.log('Sending data to API:', JSON.stringify(apiData, null, 2))
    createMutation.mutate(apiData, {
      onSuccess: () => {
        router.push('/dashboard/sales')
      },
      onError: (error: any) => {
        console.error('Sales order creation error:', error)
        console.error('Full error object:', JSON.stringify(error, null, 2))
        console.error('Error response:', error?.response)
        console.error('Error response data:', error?.response?.data)
        console.error('Error response status:', error?.response?.status)

        // Try multiple ways to extract error message
        // ValidationExceptionFilter returns: { statusCode, message, details, validationErrors }
        // AllExceptionsFilter returns: { success: false, message, errorCode }
        let errorMessage = 'Failed to create sales order'

        // Check ValidationExceptionFilter format first
        if (error?.response?.data?.message) {
          errorMessage = error.response.data.message
        }
        // Check for validation errors array
        else if (Array.isArray(error?.response?.data?.validationErrors)) {
          errorMessage = error.response.data.validationErrors.join(', ')
        }
        // Check AllExceptionsFilter format
        else if (error?.response?.data?.error) {
          errorMessage = error.response.data.error
        }
        // Check if message is in details
        else if (error?.response?.data?.details?.message) {
          errorMessage = error.response.data.details.message
        }
        // Fallback to error message
        else if (error?.message) {
          errorMessage = error.message
        }
        // Last resort: stringify the response data
        else if (error?.response?.data) {
          errorMessage = typeof error.response.data === 'string'
            ? error.response.data
            : `Error: ${JSON.stringify(error.response.data)}`
        }

        const errorDetails = error?.response?.data || error?.response || error
        console.error('Error details:', errorDetails)
        console.error('Final error message:', errorMessage)

        // Show error message to user
        const displayMessage = Array.isArray(errorMessage) ? errorMessage[0] : errorMessage
        toast.error(displayMessage || 'Failed to create sales order')
      }
    })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">New Sales Order</h1>
          <p className="text-gray-600 dark:text-gray-400">Create a new sales order for your customer</p>
        </div>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Order Information */}
        <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 shadow-sm">
          <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-gray-700 dark:to-gray-800 border-b border-gray-200 dark:border-gray-700">
            <CardTitle className="text-gray-900 dark:text-white">Order Details</CardTitle>
            <CardDescription className="text-gray-600 dark:text-gray-400">
              Basic information about the sales order
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="customerId" className="text-gray-700 dark:text-gray-300 font-medium">Customer <span className="text-red-500">*</span></Label>
                  <Link href="/dashboard/customers/create">
                    <Button
                      type="button"
                      variant="link"
                      className="text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300 text-xs h-auto p-0 font-medium"
                    >
                      + Add New Customer
                    </Button>
                  </Link>
                </div>
                <Popover open={customerComboboxOpen} onOpenChange={setCustomerComboboxOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={customerComboboxOpen}
                      className="w-full justify-between bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:ring-green-500 focus:border-green-500 h-11"
                    >
                      {form.watch('customerId') ? (
                        <span className="truncate">
                          {customersResponse?.data?.find((customer) => customer.id === form.watch('customerId'))?.name || 'Select customer...'}
                        </span>
                      ) : (
                        <span className="text-gray-500">Select customer...</span>
                      )}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                    <Command className="bg-white dark:bg-gray-800">
                      <CommandInput
                        placeholder="Search customers by name, email, phone..."
                        value={customerSearch}
                        onValueChange={setCustomerSearch}
                        className="h-9"
                      />
                      <CommandList>
                        <CommandEmpty>No customers found.</CommandEmpty>
                        <CommandGroup>
                          {filteredCustomers.map((customer) => (
                            <CommandItem
                              key={customer.id}
                              value={customer.id}
                              onSelect={() => {
                                form.setValue('customerId', customer.id)
                                setCustomerComboboxOpen(false)
                                setCustomerSearch('')
                              }}
                              className="cursor-pointer"
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  form.watch('customerId') === customer.id ? "opacity-100" : "opacity-0"
                                )}
                              />
                              <div className="flex items-center justify-between w-full">
                                <div className="flex flex-col">
                                  <span className="font-medium">{customer.name}</span>
                                  {(customer.email || customer.phone) && (
                                    <span className="text-xs text-gray-500">
                                      {customer.email || customer.phone}
                                    </span>
                                  )}
                                </div>
                                {customer.balance !== undefined && (
                                  <Badge
                                    variant={customer.balance > 0 ? "destructive" : "secondary"}
                                    className="ml-2"
                                  >
                                    {customer.balance > 0 ? 'Owes' : 'Credit'} ${Math.abs(customer.balance).toFixed(2)}
                                  </Badge>
                                )}
                              </div>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                {form.formState.errors.customerId && (
                  <p className="text-red-500 dark:text-red-400 text-sm mt-1">{form.formState.errors.customerId.message}</p>
                )}
                {selectedCustomer && (
                  <div className="mt-3 p-4 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-gray-700 dark:to-gray-800 rounded-lg border border-green-200 dark:border-gray-600 shadow-sm">
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500 dark:text-gray-400 font-medium">Customer Balance:</span>
                        <Badge variant={customerBalance > 0 ? "destructive" : customerBalance < 0 ? "default" : "secondary"} className="font-mono">
                          {customerBalance > 0 ? 'Owes' : customerBalance < 0 ? 'Credit' : 'Paid Up'} ${Math.abs(customerBalance).toFixed(2)}
                        </Badge>
                      </div>
                      {selectedCustomer.email && (
                        <p className="text-gray-700 dark:text-gray-300">
                          <span className="text-gray-500 dark:text-gray-400 font-medium">Email:</span> <span className="ml-2">{selectedCustomer.email}</span>
                        </p>
                      )}
                      {selectedCustomer.phone && (
                        <p className="text-gray-700 dark:text-gray-300">
                          <span className="text-gray-500 dark:text-gray-400 font-medium">Phone:</span> <span className="ml-2 font-medium">{selectedCustomer.phone}</span>
                        </p>
                      )}
                      <Link href={`/dashboard/customers/${selectedCustomer.id}`}>
                        <Button
                          type="button"
                          variant="link"
                          className="text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300 text-xs h-auto p-0 mt-2 font-medium"
                        >
                          View Customer Details →
                        </Button>
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="referenceNo" className="text-gray-700 dark:text-gray-300 font-medium">Reference Number</Label>
                <Input
                  id="referenceNo"
                  {...form.register('referenceNo')}
                  placeholder="SO-REF-001"
                  className="bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:ring-green-500 focus:border-green-500 h-11"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="orderDate" className="text-gray-700 dark:text-gray-300 font-medium">Order Date <span className="text-red-500">*</span></Label>
                <Input
                  id="orderDate"
                  type="date"
                  {...form.register('orderDate')}
                  className="bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:ring-green-500 focus:border-green-500 h-11"
                />
                {form.formState.errors.orderDate && (
                  <p className="text-red-500 dark:text-red-400 text-sm mt-1">{form.formState.errors.orderDate.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="expectedDate" className="text-gray-700 dark:text-gray-300 font-medium">Expected Date</Label>
                <Input
                  id="expectedDate"
                  type="date"
                  {...form.register('expectedDate')}
                  className="bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:ring-green-500 focus:border-green-500 h-11"
                />
              </div>



              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="warehouseId" className="text-gray-700 dark:text-gray-300 font-medium">
                    <Warehouse className="h-4 w-4 inline mr-1" />
                    Warehouse (Stock Source) <span className="text-red-500">*</span>
                  </Label>
                  <Link href="/dashboard/factory/warehouses">
                    <Button
                      type="button"
                      variant="link"
                      className="text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300 text-xs h-auto p-0 font-medium"
                    >
                      + Add Warehouse
                    </Button>
                  </Link>
                </div>
                <Select
                  value={selectedWarehouseId}
                  onValueChange={(value) => {
                    setSelectedWarehouseId(value)
                    form.setValue('warehouseId', value)
                    // Update all items with the selected warehouse
                    const items = form.watch('items') || []
                    items.forEach((_, index) => {
                      form.setValue(`items.${index}.warehouseId`, value)
                    })
                  }}
                >
                  <SelectTrigger className="bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:ring-green-500 focus:border-green-500 h-11">
                    <SelectValue placeholder="Select warehouse for stock" />
                  </SelectTrigger>
                  <SelectContent className="bg-white dark:bg-gray-800">
                    {warehousesResponse?.data?.map((warehouse: any) => (
                      <SelectItem key={warehouse.id} value={warehouse.id} className="hover:bg-green-50 dark:hover:bg-gray-700">
                        <div className="flex items-center gap-2">
                          <Warehouse className="h-4 w-4" />
                          <span>{warehouse.name}</span>
                          <span className="text-xs text-gray-500">({warehouse.warehouseType})</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {!selectedWarehouseId && (
                  <p className="text-red-500 dark:text-red-400 text-sm mt-1">Warehouse is required for stock management</p>
                )}
                {selectedWarehouseId && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Stock will be consumed from this warehouse. Batch selection available per item.
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="salesType" className="text-gray-700 dark:text-gray-300 font-medium">Sales Type</Label>
                <Select
                  value={form.watch('salesType')}
                  onValueChange={(value) => form.setValue('salesType', value)}
                >
                  <SelectTrigger className="bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:ring-green-500 focus:border-green-500 h-11">
                    <SelectValue placeholder="Select Type" />
                  </SelectTrigger>
                  <SelectContent className="bg-white dark:bg-gray-800">
                    {/* SaleType enum supports only RETAIL and SERVICE */}
                    <SelectItem value="RETAIL">Retail</SelectItem>
                    <SelectItem value="SERVICE">Service</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="paymentTerms" className="text-gray-700 dark:text-gray-300 font-medium">Payment Terms</Label>
                <Select
                  value={form.watch('paymentTerms')}
                  onValueChange={(value) => form.setValue('paymentTerms', value)}
                >
                  <SelectTrigger className="bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:ring-green-500 focus:border-green-500 h-11">
                    <SelectValue placeholder="Select Terms" />
                  </SelectTrigger>
                  <SelectContent className="bg-white dark:bg-gray-800">
                    <SelectItem value="immediate">Immediate</SelectItem>
                    <SelectItem value="net15">Net 15</SelectItem>
                    <SelectItem value="net30">Net 30</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="brokerId" className="text-gray-700 dark:text-gray-300 font-medium">Broker (Sales Representative)</Label>
                <Popover open={brokerComboboxOpen} onOpenChange={setBrokerComboboxOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={brokerComboboxOpen}
                      className="w-full justify-between bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:ring-green-500 focus:border-green-500 h-11"
                    >
                      {form.watch('brokerId') ? (
                        <span className="truncate">
                          {brokersResponse?.find((broker: any) => broker.id === form.watch('brokerId'))?.name || 'Select broker...'}
                        </span>
                      ) : (
                        <span className="text-gray-500">Select broker...</span>
                      )}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                    <Command className="bg-white dark:bg-gray-800">
                      <CommandInput
                        placeholder="Search brokers by name, code..."
                        value={brokerSearch}
                        onValueChange={setBrokerSearch}
                        className="h-9"
                      />
                      <CommandList>
                        <CommandEmpty>No brokers found.</CommandEmpty>
                        <CommandGroup>
                          <CommandItem
                            value="no-broker"
                            onSelect={() => {
                              form.setValue('brokerId', '')
                              setBrokerComboboxOpen(false)
                              setBrokerSearch('')
                            }}
                            className="cursor-pointer"
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                !form.watch('brokerId') ? "opacity-100" : "opacity-0"
                              )}
                            />
                            No Broker / Direct Sale
                          </CommandItem>
                          {filteredBrokers.map((broker: any) => (
                            <CommandItem
                              key={broker.id}
                              value={broker.id}
                              onSelect={() => {
                                form.setValue('brokerId', broker.id)
                                setBrokerComboboxOpen(false)
                                setBrokerSearch('')
                              }}
                              className="cursor-pointer"
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  form.watch('brokerId') === broker.id ? "opacity-100" : "opacity-0"
                                )}
                              />
                              <div className="flex flex-col">
                                <span className="font-medium">{broker.name}</span>
                                <span className="text-xs text-gray-500">
                                  Code: {broker.brokerCode} | Rate: {broker.commissionRate}%
                                </span>
                              </div>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="remarks" className="text-gray-700 dark:text-gray-300 font-medium">Remarks</Label>
              <Textarea
                id="remarks"
                {...form.register('remarks')}
                placeholder="Additional notes about this order..."
                className="bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:ring-green-500 focus:border-green-500 resize-none"
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* Add Products */}
        <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 shadow-sm">
          <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-gray-700 dark:to-gray-800 border-b border-gray-200 dark:border-gray-700">
            <CardTitle className="text-gray-900 dark:text-white">Order Items</CardTitle>
            <CardDescription className="text-gray-600 dark:text-gray-400">
              Add products to this sales order
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-4">
              {/* Product Search */}
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 h-4 w-4" />
                  <Input
                    placeholder="Search products by name or SKU..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value)
                      setShowProductSearch(true)
                    }}
                    className="pl-10 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:ring-green-500 focus:border-green-500 h-11"
                  />
                </div>
                <Button
                  type="button"
                  onClick={() => setShowProductSearch(!showProductSearch)}
                  variant="outline"
                  className="border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-green-50 dark:hover:bg-gray-700 hover:border-green-500 dark:hover:border-green-500 h-11"
                >
                  <Search className="h-4 w-4 mr-2" />
                  Search
                </Button>
              </div>

              {/* Product Search Results */}
              {showProductSearch && productsArray.length > 0 && (
                <div className="border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 shadow-md max-h-60 overflow-y-auto">
                  {productsArray.map((product: Product) => (
                    <div
                      key={product.id}
                      className="p-3 hover:bg-green-50 dark:hover:bg-gray-700 cursor-pointer border-b border-gray-100 dark:border-gray-700 last:border-b-0 transition-colors"
                      onClick={() => handleAddProduct(product)}
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <div className="font-medium text-gray-900 dark:text-white">{product.name}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">SKU: {product.sku}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            Price: ${Number(product.sellingPrice || 0).toFixed(2)}
                          </div>
                          {product.stockBalances && product.stockBalances.length > 0 && (
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                              Stock: {product.stockBalances[0].quantity} {product.uom?.symbol || ''}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Items Table */}
              {fields.length > 0 && (
                <div className="space-y-4">
                  <div className="overflow-x-auto border border-gray-200 dark:border-gray-700 rounded-lg">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700">
                          <TableHead className="text-gray-700 dark:text-gray-300 font-semibold">Product</TableHead>
                          <TableHead className="text-gray-700 dark:text-gray-300 font-semibold">Quantity</TableHead>
                          <TableHead className="text-gray-700 dark:text-gray-300 font-semibold">Selling Price</TableHead>
                          <TableHead className="text-gray-700 dark:text-gray-300 font-semibold">Total</TableHead>
                          <TableHead className="text-gray-700 dark:text-gray-300 font-semibold">Batches</TableHead>
                          <TableHead className="text-gray-700 dark:text-gray-300 font-semibold text-center">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {fields.map((field, index) => {
                          const itemWarehouseId = form.watch(`items.${index}.warehouseId`) || selectedWarehouseId
                          const selectedBatches = form.watch(`items.${index}.selectedBatches`) || []
                          const isExpanded = expandedItemIndex === index

                          return (
                            <React.Fragment key={field.id}>
                              <TableRow className="border-gray-200 dark:border-gray-700 hover:bg-green-50/50 dark:hover:bg-gray-700/50">
                                <TableCell className="text-gray-900 dark:text-white">
                                  <div>
                                    <div className="font-medium">
                                      {field.productName || 'Unknown Product'}
                                    </div>
                                    <div className="text-sm text-gray-500 dark:text-gray-400">
                                      SKU: {field.productSku || 'N/A'}
                                    </div>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    {...form.register(`items.${index}.quantity`, {
                                      valueAsNumber: true,
                                      onChange: (e) => handleQuantityChange(index, parseFloat(e.target.value) || 0)
                                    })}
                                    className="w-20 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:ring-green-500 focus:border-green-500 h-9"
                                  />
                                </TableCell>
                                <TableCell>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    {...form.register(`items.${index}.sellingPrice`, {
                                      valueAsNumber: true,
                                      onChange: (e) => handleSellingPriceChange(index, parseFloat(e.target.value) || 0)
                                    })}
                                    className="w-24 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:ring-green-500 focus:border-green-500 h-9"
                                  />
                                </TableCell>
                                <TableCell className="text-gray-900 dark:text-white font-medium">
                                  ${(field.totalPrice || 0).toFixed(2)}
                                </TableCell>
                                <TableCell>
                                  {selectedBatches.length > 0 ? (
                                    <Badge variant="secondary" className="text-xs">
                                      {selectedBatches.length} batch{selectedBatches.length !== 1 ? 'es' : ''}
                                    </Badge>
                                  ) : (
                                    <span className="text-xs text-gray-400">Auto (FIFO)</span>
                                  )}
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setExpandedItemIndex(isExpanded ? null : index)}
                                    className="ml-2 text-xs h-6 px-2"
                                  >
                                    {isExpanded ? 'Hide' : 'Select'} Batches
                                  </Button>
                                </TableCell>
                                <TableCell className="text-center">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => remove(index)}
                                    className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 h-8 w-8 p-0"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                              {isExpanded && itemWarehouseId && (
                                <TableRow>
                                  <TableCell colSpan={6} className="bg-gray-50 dark:bg-gray-800 p-4">
                                    <div className="space-y-3">
                                      <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                        Batch Selection (Optional - Leave empty for automatic FIFO)
                                      </div>
                                      <BatchSelector
                                        productId={field.productId}
                                        warehouseId={itemWarehouseId}
                                        requiredQuantity={form.watch(`items.${index}.quantity`) || 0}
                                        selectedBatches={selectedBatches}
                                        onSelectionChange={(batches) => handleBatchSelectionChange(index, batches)}
                                        disabled={false}
                                      />
                                    </div>
                                  </TableCell>
                                </TableRow>
                              )}
                            </React.Fragment>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}

              {fields.length === 0 && (
                <div className="text-center py-12 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
                  <Package className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
                  <p className="text-gray-500 dark:text-gray-400">No items added yet</p>
                  <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Search and add products to get started</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Summary */}
        <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 shadow-sm">
          <CardContent className="pt-6">
            <div className="flex justify-end">
              <div className="text-right space-y-2">
                <div className="text-sm text-gray-600 dark:text-gray-400">Total Order Value</div>
                <div className="text-3xl font-bold text-gray-900 dark:text-white">
                  ${calculateTotal().toFixed(2)}
                </div>
                {selectedCustomer && customerBalance > 0 && (
                  <div className="text-sm text-red-600 dark:text-red-400 mt-2">
                    Customer owes: ${customerBalance.toFixed(2)}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            className="border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={createMutation.isPending}
            className="bg-green-600 hover:bg-green-700 text-white shadow-sm min-w-[120px]"
          >
            {createMutation.isPending ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2"></div>
                Creating...
              </>
            ) : (
              'Create Order'
            )}
          </Button>
        </div>
      </form>
    </div>
  )
}
