'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Plus,
  Search,
  Filter,
  MoreVertical,
  CheckCircle,
  X,
  Package,
  Tag,
  Archive,
  Ruler,
  Edit,
  Trash2,
  Upload
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useProducts, useDeleteProduct } from '@/hooks/useProducts'
import { format } from 'date-fns'
import { ensureArray } from './lib/normalize'
import { toast } from 'react-hot-toast'

export default function ProductsPage() {
  const router = useRouter()
  const searchParams = useSearchParams()

  // State for filters
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('active')
  const [currentPage, setCurrentPage] = useState(1)

  // Sync filters with URL parameters
  useEffect(() => {
    const urlStatus = searchParams.get('status')
    if (urlStatus && urlStatus !== statusFilter) {
      setStatusFilter(urlStatus)
    } else if (!urlStatus && statusFilter !== 'active') {
      setStatusFilter('active')
    }

    const urlCategory = searchParams.get('category')
    if (urlCategory && urlCategory !== categoryFilter) {
      setCategoryFilter(urlCategory)
    }

    setCurrentPage(1)
  }, [searchParams])

  const { data: productsResponse, isLoading } = useProducts({
    page: currentPage,
    search,
    category: categoryFilter !== 'all' ? categoryFilter : undefined,
    isActive: statusFilter === 'all' ? undefined : statusFilter === 'active'
  })

  const deleteMutation = useDeleteProduct()

  const products = useMemo(() => ensureArray(productsResponse), [productsResponse])

  const meta = useMemo(() => {
    if (!productsResponse || Array.isArray(productsResponse)) return null
    return (productsResponse as any).meta || null
  }, [productsResponse])

  const handleStatusChange = (status: string) => {
    setStatusFilter(status)
    setCurrentPage(1)
    const params = new URLSearchParams(searchParams.toString())
    if (status === 'active') params.delete('status')
    else params.set('status', status)
    router.push(`/dashboard/products?${params.toString()}`)
  }

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this product?')) {
      try {
        await deleteMutation.mutateAsync(id)
      } catch (error) {
        console.error('Failed to delete product', error)
      }
    }
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Products</h2>
          <p className="text-gray-500">Manage master list of products, materials, and parts.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => router.push('/dashboard/products/bulk-import')}
            className="bg-white"
          >
            <Upload className="mr-2 h-4 w-4" /> Bulk Import
          </Button>
          <Button
            onClick={() => router.push('/dashboard/products/add')}
            className="bg-green-600 hover:bg-green-700 text-white"
          >
            <Plus className="mr-2 h-4 w-4" /> Add Product
          </Button>
        </div>
      </div>

      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-1 items-center gap-2 max-w-sm">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
                <Input
                  placeholder="Search products..."
                  className="pl-8 bg-gray-50 border-gray-200"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-500">Status:</span>
                <Select value={statusFilter} onValueChange={handleStatusChange}>
                  <SelectTrigger className="w-[150px] bg-white border-gray-200">
                    <SelectValue placeholder="Active" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active" className="text-green-600">Active</SelectItem>
                    <SelectItem value="inactive" className="text-gray-600">Inactive</SelectItem>
                    <SelectItem value="all">All</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-gray-200 overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead className="font-semibold text-gray-900">Code</TableHead>
                  <TableHead className="font-semibold text-gray-900">Name</TableHead>
                  <TableHead className="font-semibold text-gray-900">Category</TableHead>
                  <TableHead className="font-semibold text-gray-900">UOM</TableHead>
                  <TableHead className="font-semibold text-gray-900 text-right">Unit Price</TableHead>
                  <TableHead className="font-semibold text-gray-900 text-right">Stock</TableHead>
                  <TableHead className="font-semibold text-gray-900 text-center">Status</TableHead>
                  <TableHead className="text-right font-semibold text-gray-900">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-green-600 border-t-transparent"></div>
                        <span>Loading products...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : products.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center text-gray-500">
                      No products found matching your criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  Array.isArray(products) && products.map((product: any) => {
                    // Extract values from nested objects
                    const uomName = typeof product.uom === 'object' ? (product.uom?.name || product.uom?.symbol || 'N/A') : product.uom
                    const categoryName = typeof product.category === 'object' ? product.category?.name : (product.categoryName || 'N/A')
                    const sku = product.sku || product.code || 'N/A'
                    // Convert sellingPrice to number (backend may return as string or Decimal)
                    const sellingPrice = Number(product.sellingPrice || product.unitPrice || 0)
                    // Calculate total stock from stockBalances array
                    const stockOnHand = product.stockBalances?.reduce((sum: number, sb: any) => sum + (Number(sb.quantity) || 0), 0) || 0

                    return (
                      <TableRow key={product.id} className="hover:bg-gray-50 transition-colors">
                        <TableCell className="font-medium text-gray-700">
                          {sku}
                        </TableCell>
                        <TableCell className="font-medium text-gray-900">
                          {product.name}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="bg-gray-50 text-gray-600 border-gray-200">
                            {categoryName}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-gray-600">
                          {uomName}
                        </TableCell>
                        <TableCell className="text-right font-medium text-gray-900">
                          ${isNaN(sellingPrice) ? '0.00' : sellingPrice.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right">
                          <span className={`${stockOnHand <= (product.reorderLevel || 0) ? 'text-red-600 font-bold' : 'text-gray-700'}`}>
                            {stockOnHand}
                          </span>
                        </TableCell>
                        <TableCell className="text-center">
                          {product.isActive ? (
                            <Badge className="bg-green-100 text-green-700 border-green-200 hover:bg-green-100">Active</Badge>
                          ) : (
                            <Badge className="bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-100">Inactive</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0">
                                <MoreVertical className="h-4 w-4 text-gray-500" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="bg-white border-gray-200">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuItem
                                onClick={() => router.push(`/dashboard/products/${product.id}`)}
                                className="cursor-pointer"
                              >
                                <Edit className="mr-2 h-4 w-4" /> Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => router.push(`/dashboard/products/companies?productId=${product.id}`)}
                                className="cursor-pointer"
                              >
                                <Tag className="mr-2 h-4 w-4" /> View Suppliers
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => handleDelete(product.id)}
                                className="cursor-pointer text-red-600 focus:text-red-700 focus:bg-red-50"
                              >
                                <Trash2 className="mr-2 h-4 w-4" /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-end space-x-2 py-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="border-gray-200"
              >
                Previous
              </Button>
              <div className="text-sm font-medium text-gray-500">
                Page {currentPage} of {meta.totalPages}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.min(meta.totalPages, prev + 1))}
                disabled={currentPage === meta.totalPages}
                className="border-gray-200"
              >
                Next
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
