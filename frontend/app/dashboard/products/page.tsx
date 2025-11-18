'use client'

import { useState, useEffect, useMemo, useCallback, memo, useRef } from 'react'
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Toast } from '@/components/ui/toast'
import { apiClient } from '@/lib/api-client'
import { Plus, Search, Edit, Trash2, Eye, Filter, X, Tag, Settings, RefreshCw, Upload } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useSession } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'


// Custom hook for debounced search
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      clearTimeout(handler)
    }
  }, [value, delay])

  return debouncedValue
}

// SearchInput component - simplified, debouncing handled at parent level
const SearchInput = memo(({ value, onSearchChange }: { value: string; onSearchChange: (value: string) => void }) => {
  const inputRef = useRef<HTMLInputElement>(null)
  
  return (
    <div className="relative flex-1">
      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
      <Input
        ref={inputRef}
        placeholder="Search products by name or SKU..."
        value={value}
        onChange={(e) => onSearchChange(e.target.value)}
        className="pl-10"
      />
    </div>
  )
})

SearchInput.displayName = 'SearchInput'

// Memoized Products Table Component - only re-renders when products data changes
const ProductsTable = memo(({ 
  products, 
  selectedProducts, 
  onSelectProduct, 
  onSelectAll, 
  onEdit, 
  onDelete, 
  isDeleting,
  getTotalQuantity 
}: {
  products: Product[]
  selectedProducts: string[]
  onSelectProduct: (id: string) => void
  onSelectAll: () => void
  onEdit: (product: Product) => void
  onDelete: (product: Product) => void
  isDeleting: boolean
  getTotalQuantity: (product: Product) => number
}) => {
  return (
    <Card>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">
              <input
                type="checkbox"
                checked={selectedProducts.length === products?.length && products?.length > 0}
                onChange={onSelectAll}
                className="rounded border-gray-300"
              />
            </TableHead>
            <TableHead>Name</TableHead>
            <TableHead>SKU</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Company</TableHead>
            <TableHead>Unit</TableHead>
            <TableHead>Quantity</TableHead>
            <TableHead>Supplier</TableHead>
            <TableHead>Cost Price</TableHead>
            <TableHead>Selling Price</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products?.map((product: Product) => (
            <TableRow key={product.id}>
              <TableCell>
                <input
                  type="checkbox"
                  checked={selectedProducts.includes(product.id)}
                  onChange={() => onSelectProduct(product.id)}
                  className="rounded border-gray-300"
                />
              </TableCell>
              <TableCell className="font-medium">{product.name}</TableCell>
              <TableCell>{product.sku}</TableCell>
              <TableCell>{product.category?.name || 'N/A'}</TableCell>
              <TableCell>{product.company?.name || 'N/A'}</TableCell>
              <TableCell>{product.uom.symbol}</TableCell>
              <TableCell>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  getTotalQuantity(product) > 0 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-red-100 text-red-800'
                }`}>
                  {getTotalQuantity(product)}
                </span>
              </TableCell>
              <TableCell>{product.supplierName || 'N/A'}</TableCell>
              <TableCell>{product.costPrice ? `Rs. ${product.costPrice}` : 'N/A'}</TableCell>
              <TableCell>{product.sellingPrice ? `Rs. ${product.sellingPrice}` : 'N/A'}</TableCell>
              <TableCell>
                <span className={`px-2 py-1 rounded-full text-xs ${product.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                  {product.isActive ? 'Active' : 'Inactive'}
                </span>
              </TableCell>
              <TableCell>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onEdit(product)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onDelete(product)}
                    disabled={isDeleting}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  )
})

ProductsTable.displayName = 'ProductsTable'

// Memoized Products Grid Component
const ProductsGrid = memo(({ 
  products, 
  onEdit, 
  onDelete, 
  isDeleting,
  getTotalQuantity 
}: {
  products: Product[]
  onEdit: (product: Product) => void
  onDelete: (product: Product) => void
  isDeleting: boolean
  getTotalQuantity: (product: Product) => number
}) => {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {products?.map((product: Product) => (
        <Card key={product.id}>
          <CardHeader>
            <CardTitle className="text-lg">{product.name}</CardTitle>
            <CardDescription>SKU: {product.sku}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Category:</span>
                <span className="text-sm font-medium">{product.category?.name || 'N/A'}</span>
              </div>
              {product.company?.name && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Company:</span>
                  <span className="text-sm font-medium">{product.company.name}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Unit:</span>
                <span className="text-sm font-medium">{product.uom.symbol}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Quantity:</span>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  getTotalQuantity(product) > 0 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-red-100 text-red-800'
                }`}>
                  {getTotalQuantity(product)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Status:</span>
                <span className={`px-2 py-1 rounded-full text-xs ${product.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                  {product.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Reorder Level:</span>
                <span className="text-sm font-medium">{product.reorderLevel}</span>
              </div>
              {product.supplierName && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Supplier:</span>
                  <span className="text-sm font-medium">{product.supplierName}</span>
                </div>
              )}
              {product.costPrice && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Cost:</span>
                  <span className="text-sm font-medium">Rs. {product.costPrice}</span>
                </div>
              )}
              {product.sellingPrice && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Price:</span>
                  <span className="text-sm font-medium">${product.sellingPrice}</span>
                </div>
              )}
            </div>
            <div className="mt-4 flex gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                className="flex-1"
                onClick={() => onEdit(product)}
              >
                <Edit className="h-4 w-4 mr-1" />
                Edit
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                className="flex-1"
                onClick={() => onDelete(product)}
                disabled={isDeleting}
              >
                <Trash2 className="h-4 w-4 mr-1" />
                Delete
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
})

ProductsGrid.displayName = 'ProductsGrid'

interface Product {
  id: string
  name: string
  sku: string
  category?: {
    id: string
    name: string
  }
  company?: {
    id: string
    name: string
  }
  uom: {
    id: string
    name: string
    symbol: string
  }
  reorderLevel: number
  description?: string
  barcode?: string
  supplierId?: string
  supplierName?: string
  costPrice?: number
  sellingPrice?: number
  minStock: number
  maxStock?: number
  isActive: boolean
  images: string[]
  stockBalances: Array<{
    quantity: number
    location: {
      name: string
    }
  }>
  createdAt: string
  updatedAt: string
}

interface Company {
  id: string
  name: string
  code?: string
  isActive: boolean
}

interface ProductFormData {
  name: string
  sku: string
  categoryId?: string
  companyId?: string
  uomId: string
  reorderLevel: number
  description?: string
  barcode?: string
  supplierId?: string
  supplierName?: string
  costPrice?: number
  sellingPrice?: number
  minStock: number
  maxStock?: number
  isActive: boolean
  images?: string[]
}

interface Category {
  id: string
  name: string
  description?: string
  imageUrl?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

interface UOM {
  id: string
  name: string
  symbol: string
  description?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
  productCount?: number
}

interface Supplier {
  id: string
  name: string
  contactPerson?: string
  email?: string
  phone?: string
  address?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export default function ProductsPage() {
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isCategoryOpen, setIsCategoryOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [deleteProductId, setDeleteProductId] = useState<string | null>(null)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [productToDelete, setProductToDelete] = useState<Product | null>(null)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info'; isVisible: boolean }>({
    message: '',
    type: 'success',
    isVisible: false
  })
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table')
  const [newCategory, setNewCategory] = useState('')
  const [autoGenerateSku, setAutoGenerateSku] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [selectedProducts, setSelectedProducts] = useState<string[]>([])
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false)
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [totalPages, setTotalPages] = useState(1)
  const [totalProducts, setTotalProducts] = useState(0)
  const [paginationMode, setPaginationMode] = useState<'pages' | 'load-more'>('pages')
  
  const queryClient = useQueryClient()
  const router = useRouter()
  const { data: session, status } = useSession()
  const searchParams = useSearchParams()

  // Debounced search value - only updates after user stops typing (must be defined before useEffects that use it)
  const debouncedSearch = useDebounce(search, 500)

  // Handle URL parameters for category filtering
  useEffect(() => {
    const categoryParam = searchParams.get('category')
    const categoryNameParam = searchParams.get('categoryName')
    
    if (categoryParam) {
      setCategoryFilter(categoryParam)
      // Show a toast message indicating filtered view
      if (categoryNameParam) {
        setToast({
          message: `Showing products in category: ${decodeURIComponent(categoryNameParam)}`,
          type: 'info',
          isVisible: true
        })
        // Hide toast after 5 seconds
        setTimeout(() => {
          setToast(prev => ({ ...prev, isVisible: false }))
        }, 5000)
      }
    }
  }, [searchParams])

  // Reset pagination when filters change (using debouncedSearch to avoid resetting on each keystroke)
  useEffect(() => {
    setCurrentPage(1)
  }, [debouncedSearch, categoryFilter, statusFilter])

  // Fetch UOMs for the form
  const { data: uomsResponse } = useQuery<UOM[] | {data: UOM[], meta: any}>({
    queryKey: ['uoms'],
    queryFn: async () => {
      const response = await apiClient.get('/uoms')
      return response.data
    },
  })
  const uoms: UOM[] = Array.isArray(uomsResponse) 
    ? uomsResponse 
    : uomsResponse?.data || []
  
  // Handle search change from SearchInput component
  const handleSearchChange = useCallback((value: string) => {
    setSearch(value)
  }, [])
  
  // Handle refresh products - clear search and refresh data
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true)
    console.log('🔄 Refreshing products and clearing search...')
    try {
      // Clear search to show all products
      setSearch('')
      setCategoryFilter('all')
      
      // Invalidate and refetch products
      await queryClient.invalidateQueries({ queryKey: ['products'] })
      console.log('✅ Products refreshed successfully - showing all products')
    } catch (error: any) {
      console.error('❌ Error refreshing products:', error)
    } finally {
      setIsRefreshing(false)
    }
  }, [queryClient])

  // Generate unique SKU
  const generateSKU = (productName: string) => {
    const timestamp = Date.now().toString().slice(-6)
    const namePrefix = productName
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 3)
    return `${namePrefix}-${timestamp}`
  }

  // Fetch products - using debouncedSearch instead of search to prevent immediate re-renders
  const { data: productsResponse, isLoading, isFetching, error } = useQuery<Product[] | {data: Product[], meta: any}>({
    queryKey: ['products', debouncedSearch, categoryFilter, statusFilter, currentPage, pageSize],
    queryFn: async () => {
      console.log('🔍 Fetching products with search:', debouncedSearch, 'category:', categoryFilter, 'status:', statusFilter, 'page:', currentPage, 'limit:', pageSize)
      const params = new URLSearchParams()
      
      // Add pagination parameters
      params.append('page', currentPage.toString())
      params.append('limit', pageSize.toString())
      
      if (debouncedSearch) params.append('search', debouncedSearch)
      if (categoryFilter && categoryFilter !== 'all') {
        if (categoryFilter === 'no-category') {
          params.append('category', '') // Empty string for no category
        } else {
          params.append('category', categoryFilter)
        }
      }
      // Always send status parameter to backend
      if (statusFilter && statusFilter !== 'all') {
        params.append('status', statusFilter)
      } else {
        // Send 'all' explicitly to ensure backend shows all products
        params.append('status', 'all')
      }
      
      try {
        const response = await apiClient.get(`/products?${params.toString()}`)
        console.log('✅ Products fetched successfully:', response.data)
        
        // Update pagination info (fallback if meta missing)
        if (response.data.meta) {
          setTotalPages(response.data.meta.totalPages || 1)
          setTotalProducts(response.data.meta.total || 0)
        } else {
          const arr = Array.isArray(response.data) ? response.data : (response.data?.data || [])
          const estimatedTotal = ((currentPage - 1) * pageSize) + (arr?.length || 0)
          setTotalProducts(estimatedTotal)
          setTotalPages(arr?.length === pageSize ? currentPage + 1 : currentPage)
        }
        
        return response.data
      } catch (error: any) {
        console.error('❌ Error fetching products:', error)
        throw error
      }
    },
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  })

  // Extract products array from paginated response with explicit narrowing
  let products: Product[] = []
  if (Array.isArray(productsResponse)) {
    products = productsResponse
  } else if (productsResponse) {
    products = productsResponse.data || []
  }

  // Debug logging
  console.log('🔍 Products response:', productsResponse)
  console.log('📦 Extracted products:', products)
  console.log('📊 Products count:', products.length)
  console.log('🔍 Current filters - search:', search, 'category:', categoryFilter, 'status:', statusFilter)

  // Fetch categories
  const { data: categoriesResponse } = useQuery<Category[] | {data: Category[], meta: any}>({
    queryKey: ['categories'],
    queryFn: async () => {
      console.log('🏷️ Fetching categories...')
      try {
        const response = await apiClient.get('/categories')
        console.log('✅ Categories fetched successfully:', response.data)
        return response.data
      } catch (error: any) {
        console.error('❌ Error fetching categories:', error)
        throw error
      }
    },
  })
  const categories: Category[] = Array.isArray(categoriesResponse) 
    ? categoriesResponse 
    : categoriesResponse?.data || []

  // Fetch suppliers
  const { data: suppliersResponse } = useQuery<Supplier[] | {data: Supplier[], meta: any}>({
    queryKey: ['suppliers'],
    queryFn: async () => {
      console.log('🏢 Fetching suppliers...')
      try {
        const response = await apiClient.get('/suppliers')
        console.log('✅ Suppliers fetched successfully:', response.data)
        return response.data
      } catch (error: any) {
        console.error('❌ Error fetching suppliers:', error)
        throw error
      }
    },
  })
  const suppliers: Supplier[] = Array.isArray(suppliersResponse) 
    ? suppliersResponse 
    : suppliersResponse?.data || []

  // Fetch companies
  const { data: companiesResponse } = useQuery<Company[] | {data: Company[], meta: any}>({
    queryKey: ['companies'],
    queryFn: async () => {
      console.log('🏭 Fetching companies...')
      try {
        const response = await apiClient.get('/companies')
        console.log('✅ Companies fetched successfully:', response.data)
        return response.data
      } catch (error: any) {
        console.error('❌ Error fetching companies:', error)
        throw error
      }
    },
  })
  const companies: Company[] = Array.isArray(companiesResponse)
    ? companiesResponse
    : companiesResponse?.data || []

  const sanitizeProductFormData = useCallback((data: ProductFormData) => {
    const normalizeRelationalId = (value?: string) => {
      if (value === undefined) return undefined
      if (value === '' || value === 'no-category' || value === 'no-supplier' || value === 'no-company') return null
      return value
    }

    const sanitizeOptionalNumber = (value?: number) => {
      if (value === undefined || value === null) return undefined
      return Number.isFinite(value) ? value : undefined
    }

    const sanitizeRequiredNumber = (value?: number, fallback = 0) => {
      if (value === undefined || value === null) return fallback
      return Number.isFinite(value) ? value : fallback
    }

    return {
      ...data,
      categoryId: normalizeRelationalId(data.categoryId),
      companyId: normalizeRelationalId(data.companyId),
      supplierId: normalizeRelationalId(data.supplierId),
      supplierName: data.supplierId ? data.supplierName : undefined,
      barcode: data.barcode ? data.barcode : undefined,
      reorderLevel: sanitizeRequiredNumber(data.reorderLevel, 0),
      minStock: sanitizeRequiredNumber(data.minStock, 0),
      maxStock: sanitizeOptionalNumber(data.maxStock),
      costPrice: sanitizeOptionalNumber(data.costPrice),
      sellingPrice: sanitizeOptionalNumber(data.sellingPrice),
    }
  }, [])

  // Create product mutation
  const createMutation = useMutation({
    mutationFn: async (data: ProductFormData) => {
      console.log('➕ Creating product:', data)
      console.log('🔍 UOM ID being sent:', data.uomId)
      try {
        const payload = sanitizeProductFormData(data)
        console.log('🧹 Sanitized payload:', payload)
        const response = await apiClient.post('/products', payload)
        console.log('✅ Product created successfully:', response.data)
        return response.data
      } catch (error: any) {
        console.error('❌ Error creating product:', error)
        console.error('❌ Error details:', error.response?.data)
        throw error
      }
    },
    onSuccess: () => {
      console.log('🔄 Invalidating queries after product creation')
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['product-categories'] })
      setIsCreateOpen(false)
      reset()
    },
  })

  // Update product mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: ProductFormData }) => {
      console.log('✏️ Updating product:', id, data)
      try {
        const payload = sanitizeProductFormData(data)
        console.log('🧹 Sanitized payload:', payload)
        const response = await apiClient.patch(`/products/${id}`, payload)
        console.log('✅ Product updated successfully:', response.data)
        console.log('📊 Response stock balances:', response.data.stockBalances)
        return response.data
      } catch (error: any) {
        console.error('❌ Error updating product:', error)
        console.error('Error response:', error.response?.data)
        console.error('Error status:', error.response?.status)
        
        // Provide more detailed error information
        if (error.response?.data?.message) {
          throw new Error(error.response.data.message)
        }
        throw error
      }
    },
    onSuccess: () => {
      console.log('🔄 Invalidating queries after product update')
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['product-categories'] })
      setIsEditOpen(false)
      setEditingProduct(null)
      reset()
      // Show success toast
      setToast({
        message: '✅ Product updated successfully!',
        type: 'success',
        isVisible: true
      })
    },
    onError: (error: any) => {
      setToast({
        message: `❌ Error updating product: ${error.response?.data?.message || error.message || 'Unknown error'}`,
        type: 'error',
        isVisible: true
      })
    },
  })

  // Delete product mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      console.log('🗑️ Deleting product:', id)
      try {
        const response = await apiClient.delete(`/products/${id}`)
        console.log('✅ Product deleted successfully')
        return response.data
      } catch (error: any) {
        console.error('❌ Error deleting product:', error)
        throw error
      }
    },
    onSuccess: () => {
      console.log('🔄 Invalidating queries after product deletion')
      queryClient.invalidateQueries({ queryKey: ['products'] })
      setDeleteProductId(null)
      setToast({
        message: '✅ Product deleted successfully!',
        type: 'success',
        isVisible: true,
      })
    },
    onError: (error: any) => {
      setToast({
        message: `❌ Error deleting product: ${error.response?.data?.message || error.message || 'Unknown error'}`,
        type: 'error',
        isVisible: true
      })
    },
  })

  // Bulk delete products mutation
  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      console.log('🗑️ Bulk deleting products:', ids)
      try {
        const response = await apiClient.delete('/products/bulk', {
          data: { ids }
        })
        console.log('✅ Products bulk deleted successfully')
        return response.data
      } catch (error: any) {
        console.error('❌ Error bulk deleting products:', error)
        throw error
      }
    },
    onSuccess: (data) => {
      console.log('🔄 Invalidating queries after bulk product deletion')
      queryClient.invalidateQueries({ queryKey: ['products'] })
      setSelectedProducts([])
      setIsBulkDeleteOpen(false)
      setToast({
        message: `✅ ${data.count} product(s) deleted successfully!`,
        type: 'success',
        isVisible: true
      })
    },
    onError: (error: any) => {
      setToast({
        message: `❌ Error deleting products: ${error.response?.data?.message || error.message || 'Unknown error'}`,
        type: 'error',
        isVisible: true
      })
    },
  })

  // Form handling
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<ProductFormData>({
    defaultValues: {
      name: '',
      sku: '',
      categoryId: '',
      companyId: '',
      uomId: 'uom-pcs',
      reorderLevel: 0,
      description: '',
      barcode: '',
      supplierId: '',
      supplierName: '',
      costPrice: 0,
      sellingPrice: 0,
      minStock: 0,
      maxStock: 0,
      isActive: true,
      images: [],
    }
  })

  // Add new category mutation
  const addCategoryMutation = useMutation({
    mutationFn: (categoryName: string) => {
      return apiClient.post('/categories', {
        name: categoryName
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      setNewCategory('')
      setIsCategoryOpen(false)
      setToast({
        message: '✅ Category created successfully!',
        type: 'success',
        isVisible: true
      })
    },
    onError: (error: any) => {
      setToast({
        message: `❌ Error creating category: ${error.response?.data?.message || error.message || 'Unknown error'}`,
        type: 'error',
        isVisible: true
      })
    }
  })

  const onSubmit = (data: ProductFormData) => {
    if (editingProduct) {
      updateMutation.mutate({ id: editingProduct.id, data })
    } else {
      createMutation.mutate(data)
    }
  }

  const handleEdit = useCallback((product: Product) => {
    setEditingProduct(product)
    // Use reset to properly set all form values at once, especially for number fields
    reset({
      name: product.name,
      sku: product.sku,
      categoryId: product.category?.id || 'no-category',
      companyId: product.company?.id || 'no-company',
      uomId: product.uom.id,
      reorderLevel: product.reorderLevel ?? 0,
      description: product.description || '',
      barcode: product.barcode || '',
      supplierId: product.supplierId || 'no-supplier',
      supplierName: product.supplierName || '',
      costPrice: product.costPrice ?? 0,
      sellingPrice: product.sellingPrice ?? 0,
      minStock: product.minStock ?? 0,
      maxStock: product.maxStock ?? 0,
      isActive: product.isActive,
      images: product.images || [],
    })
    setAutoGenerateSku(false) // Disable auto-SKU for editing
    setIsEditOpen(true)
  }, [reset])

  const handleDelete = useCallback((product: Product) => {
    setProductToDelete(product)
    setIsDeleteOpen(true)
  }, [])

  const confirmDelete = () => {
    if (productToDelete) {
      deleteMutation.mutate(productToDelete.id)
      setIsDeleteOpen(false)
      setProductToDelete(null)
    }
  }

  // Bulk delete handlers - memoized to prevent unnecessary re-renders
  const handleSelectProduct = useCallback((productId: string) => {
    setSelectedProducts(prev => 
      prev.includes(productId) 
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    )
  }, [])

  const handleBulkDelete = () => {
    if (selectedProducts.length > 0) {
      setIsBulkDeleteOpen(true)
    }
  }

  const confirmBulkDelete = () => {
    if (selectedProducts.length > 0) {
      bulkDeleteMutation.mutate(selectedProducts)
    }
  }

  const clearFilters = () => {
    setSearch('')
    setCategoryFilter('all')
    setStatusFilter('all')
  }

  // Helper function to calculate total quantity - memoized to prevent re-renders
  const getTotalQuantity = useCallback((product: Product) => {
    const total = product.stockBalances.reduce((total, balance) => total + balance.quantity, 0)
    console.log(`📊 Product ${product.name} quantity calculation:`, {
      stockBalances: product.stockBalances,
      total
    })
    return total
  }, [])

  const handleAddCategory = () => {
    if (newCategory.trim()) {
      addCategoryMutation.mutate(newCategory.trim())
    }
  }

  // Auto-generate SKU when product name changes
  useEffect(() => {
    const subscription = watch((value, { name }) => {
      if (name === 'name' && autoGenerateSku && value.name) {
        const generatedSku = generateSKU(value.name)
        setValue('sku', generatedSku)
        console.log('🔄 Auto-generated SKU:', generatedSku)
      }
    })
    return () => subscription.unsubscribe()
  }, [watch, setValue, autoGenerateSku])

  // Reset form when dialog closes
  useEffect(() => {
    if (!isCreateOpen) {
      reset({
        name: '',
        sku: '',
        categoryId: '',
        companyId: '',
        uomId: 'uom-pcs',
        reorderLevel: 0,
        description: '',
        barcode: '',
        supplierId: '',
        supplierName: '',
        costPrice: 0,
        sellingPrice: 0,
        minStock: 0,
        maxStock: 0,
        isActive: true,
        images: [],
      })
      setAutoGenerateSku(true)
    }
  }, [isCreateOpen, reset])

  useEffect(() => {
    if (!isEditOpen) {
      setEditingProduct(null)
      reset({
        name: '',
        sku: '',
        categoryId: '',
        companyId: '',
        uomId: 'uom-pcs',
        reorderLevel: 0,
        description: '',
        barcode: '',
        supplierId: '',
        supplierName: '',
        costPrice: 0,
        sellingPrice: 0,
        minStock: 0,
        maxStock: 0,
        isActive: true,
        images: [],
      })
      setAutoGenerateSku(true) // Re-enable auto-SKU for new products
    }
  }, [isEditOpen, reset])

  // Memoize filtered products to prevent unnecessary re-renders
  const filteredProducts = useMemo(() => {
    if (!products) return []
    console.log('🔍 All products before filtering:', products.length, products)
    // Filter out category products (products that start with "Category:")
    const filtered = products.filter(product => !product.name.startsWith('Category:'))
    console.log('🔍 Products after filtering:', filtered.length, filtered)
    return filtered
  }, [products])

  // handleSelectAll must be defined after filteredProducts
  const handleSelectAll = useCallback(() => {
    if (selectedProducts.length === filteredProducts?.length && filteredProducts.length > 0) {
      setSelectedProducts([])
    } else {
      setSelectedProducts(filteredProducts?.map(p => p.id) || [])
    }
  }, [selectedProducts.length, filteredProducts])

  // Show loading while checking authentication
  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  // Redirect to login if not authenticated
  if (status === 'unauthenticated') {
    if (typeof window !== 'undefined') {
      window.location.href = '/auth/login'
    }
    return null
  }

  const isInitialLoading = isLoading && !productsResponse

  if (isInitialLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (error && !productsResponse) {
    return (
      <Alert>
        <AlertDescription>
          Error loading products. Please check your connection and try again.
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">Products</h1>
            <p className="mt-1 text-lg text-gray-300">
              Manage your inventory products ({products?.length || 0} total)
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setViewMode(viewMode === 'grid' ? 'table' : 'grid')}
            >
              {viewMode === 'grid' ? 'Table View' : 'Grid View'}
            </Button>
            <Dialog open={isCategoryOpen} onOpenChange={setIsCategoryOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Tag className="h-4 w-4 mr-2" />
                  Add Category
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Category</DialogTitle>
                  <DialogDescription>
                    Create a new product category.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="category-name">Category Name</Label>
                    <Input
                      id="category-name"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      placeholder="Enter category name"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsCategoryOpen(false)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleAddCategory} 
                    disabled={addCategoryMutation.isPending || !newCategory.trim()}
                  >
                    {addCategoryMutation.isPending ? 'Adding...' : 'Add Category'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Button
              variant="outline"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="flex items-center gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
            {selectedProducts.length > 0 && (
              <Button
                variant="destructive"
                onClick={handleBulkDelete}
                className="flex items-center gap-2"
              >
                <Trash2 className="h-4 w-4" />
                Delete Selected ({selectedProducts.length})
              </Button>
            )}
            <Button onClick={() => router.push('/dashboard/products/add')}>
              <Plus className="h-4 w-4 mr-2" />
              Add Product
            </Button>
            <Button 
              variant="outline" 
              onClick={() => router.push('/dashboard/products/bulk-import')}
            >
              <Upload className="h-4 w-4 mr-2" />
              Bulk Import
            </Button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-6 space-y-4">
        <div className="flex gap-4">
          <div className="flex gap-2 flex-1">
            <SearchInput value={search} onSearchChange={handleSearchChange} />
            {search && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSearch('')}
                className="flex items-center gap-2"
              >
                <X className="h-4 w-4" />
                Clear
              </Button>
            )}
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="no-category">No Category</SelectItem>
              {categories?.map((category: Category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {categoryFilter !== 'all' && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setCategoryFilter('all')
                // Clear URL parameters
                const url = new URL(window.location.href)
                url.searchParams.delete('category')
                url.searchParams.delete('categoryName')
                router.replace(url.pathname + url.search)
              }}
              className="ml-2"
            >
              <X className="h-4 w-4 mr-1" />
              Clear Category Filter
            </Button>
          )}
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
          {(search || (categoryFilter && categoryFilter !== 'all') || (statusFilter && statusFilter !== 'all')) && (
            <Button variant="outline" onClick={clearFilters}>
              <X className="h-4 w-4 mr-2" />
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Error Messages */}
      {createMutation.error && (
        <Alert className="mb-4">
          <AlertDescription>
            Error creating product: {createMutation.error.message.includes('400') 
              ? 'Invalid data provided. Please check all required fields and try again.' 
              : createMutation.error.message}
          </AlertDescription>
        </Alert>
      )}

      {updateMutation.error && (
        <Alert className="mb-4">
          <AlertDescription>
            Error updating product: {updateMutation.error.message}
          </AlertDescription>
        </Alert>
      )}

      {deleteMutation.error && (
        <Alert className="mb-4">
          <AlertDescription>
            Error deleting product: {deleteMutation.error.message}
          </AlertDescription>
        </Alert>
      )}

      {addCategoryMutation.error && (
        <Alert className="mb-4">
          <AlertDescription>
            Error adding category: {addCategoryMutation.error.message}
          </AlertDescription>
        </Alert>
      )}

      <div className="relative">
        {(isInitialLoading || (isFetching && !isInitialLoading)) && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/20 backdrop-blur-sm">
            <div className="h-12 w-12 rounded-full border-b-2 border-primary animate-spin" />
          </div>
        )}

        {/* Products Display - Memoized components only re-render when products data changes */}
        {viewMode === 'grid' ? (
          <ProductsGrid
            products={filteredProducts || []}
            onEdit={handleEdit}
            onDelete={handleDelete}
            isDeleting={deleteMutation.isPending}
            getTotalQuantity={getTotalQuantity}
          />
        ) : (
          <ProductsTable
            products={filteredProducts || []}
            selectedProducts={selectedProducts}
            onSelectProduct={handleSelectProduct}
            onSelectAll={handleSelectAll}
            onEdit={handleEdit}
            onDelete={handleDelete}
            isDeleting={deleteMutation.isPending}
            getTotalQuantity={getTotalQuantity}
          />
        )}

        {filteredProducts?.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500">
              {search || categoryFilter !== 'all' || statusFilter !== 'all' ? 'No products found matching your search' : 'No products found'}
            </p>
          </div>
        )}
      </div>

      {/* Pagination Controls */}
      {filteredProducts && filteredProducts.length > 0 && (
        <div className="mt-6 bg-gray-800 border border-gray-700 rounded-lg shadow-lg">
          <div className="px-4 py-3 border-b border-gray-700">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <span className="text-sm text-gray-300">
                  Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, totalProducts)} of {totalProducts} products
                </span>
                
                {/* Pagination Mode Toggle */}
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-400">View:</span>
                  <div className="flex bg-gray-700 rounded-md p-0.5">
                    <button
                      onClick={() => setPaginationMode('pages')}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                        paginationMode === 'pages' 
                          ? 'bg-green-600 text-white shadow-sm' 
                          : 'text-gray-400 hover:text-gray-200'
                      }`}
                    >
                      Pages
                    </button>
                    <button
                      onClick={() => setPaginationMode('load-more')}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                        paginationMode === 'load-more' 
                          ? 'bg-green-600 text-white shadow-sm' 
                          : 'text-gray-400 hover:text-gray-200'
                      }`}
                    >
                      Load More
                    </button>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-400">Show:</span>
                <Select value={pageSize.toString()} onValueChange={(value) => {
                  setPageSize(Number(value));
                  setCurrentPage(1);
                }}>
                  <SelectTrigger className="w-16 h-8 text-xs bg-gray-700 border-gray-600 text-gray-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-600">
                    <SelectItem value="10" className="text-gray-200 hover:bg-gray-700">10</SelectItem>
                    <SelectItem value="20" className="text-gray-200 hover:bg-gray-700">20</SelectItem>
                    <SelectItem value="50" className="text-gray-200 hover:bg-gray-700">50</SelectItem>
                    <SelectItem value="100" className="text-gray-200 hover:bg-gray-700">100</SelectItem>
                  </SelectContent>
                </Select>
                <span className="text-sm text-gray-400">per page</span>
              </div>
            </div>
          </div>
          
          <div className="px-4 py-3">
            {paginationMode === 'pages' ? (
              <div className="flex items-center justify-center space-x-1">
                <button
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                  className="px-3 py-1 text-xs font-medium text-gray-400 border border-gray-600 rounded-md hover:bg-gray-700 hover:text-gray-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-gray-400"
                >
                  First
                </button>
                <button
                  onClick={() => setCurrentPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-3 py-1 text-xs font-medium text-gray-400 border border-gray-600 rounded-md hover:bg-gray-700 hover:text-gray-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-gray-400"
                >
                  Previous
                </button>
                
                {/* Page Numbers - Fixed Logic */}
                {(() => {
                  const pages = [];
                  const maxVisible = 5;
                  
                  // Calculate start and end page
                  let startPage = Math.max(1, currentPage - 2);
                  let endPage = Math.min(totalPages, startPage + maxVisible - 1);
                  
                  // Adjust start if we're near the end
                  if (endPage - startPage < maxVisible - 1) {
                    startPage = Math.max(1, endPage - maxVisible + 1);
                  }
                  
                  // Generate page numbers
                  for (let i = startPage; i <= endPage; i++) {
                    pages.push(
                      <button
                        key={i}
                        onClick={() => setCurrentPage(i)}
                        className={`px-3 py-1 text-xs font-medium border rounded-md transition-colors ${
                          currentPage === i
                            ? 'bg-green-600 text-white border-green-600'
                            : 'text-gray-400 border-gray-600 hover:bg-gray-700 hover:text-gray-200'
                        }`}
                      >
                        {i}
                      </button>
                    );
                  }
                  
                  return pages;
                })()}
                
                <button
                  onClick={() => setCurrentPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1 text-xs font-medium text-gray-400 border border-gray-600 rounded-md hover:bg-gray-700 hover:text-gray-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-gray-400"
                >
                  Next
                </button>
                <button
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1 text-xs font-medium text-gray-400 border border-gray-600 rounded-md hover:bg-gray-700 hover:text-gray-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-gray-400"
                >
                  Last
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-center space-x-3">
                <button
                  onClick={() => setCurrentPage(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                  className="px-4 py-2 text-sm font-medium text-white bg-green-600 border border-green-600 rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-green-600"
                >
                  Load More Products
                </button>
                <span className="text-sm text-gray-400">
                  {currentPage >= totalPages ? 'All products loaded' : `${totalPages - currentPage} pages remaining`}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Dialog */}
          <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
            <DialogContent className="max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Edit Product</DialogTitle>
                <DialogDescription>
                  Update the product information.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <Label htmlFor="edit-name">Product Name *</Label>
              <Input
                id="edit-name"
                {...register('name', { required: 'Product name is required' })}
                placeholder="Enter product name"
              />
              {errors.name && (
                <p className="text-sm text-red-500 mt-1">{errors.name.message}</p>
              )}
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label htmlFor="edit-sku">SKU *</Label>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="edit-auto-sku"
                    checked={autoGenerateSku}
                    onChange={(e) => setAutoGenerateSku(e.target.checked)}
                    className="rounded"
                  />
                  <Label htmlFor="edit-auto-sku" className="text-sm">Auto-generate</Label>
                </div>
              </div>
              <div className="flex gap-2">
                <Input
                  id="edit-sku"
                  {...register('sku', { required: 'SKU is required' })}
                  placeholder={autoGenerateSku ? "Will be auto-generated" : "Enter SKU"}
                  disabled={autoGenerateSku}
                  className="flex-1"
                />
                {autoGenerateSku && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const productName = watch('name') || 'PROD'
                      const generatedSku = generateSKU(productName)
                      setValue('sku', generatedSku)
                      console.log('🔄 Generated SKU for edit:', generatedSku)
                    }}
                  >
                    Generate
                  </Button>
                )}
              </div>
              {errors.sku && (
                <p className="text-sm text-red-500 mt-1">{errors.sku.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="edit-category">Category</Label>
              <Select 
                value={watch('categoryId') || 'no-category'}
                onValueChange={(value) => setValue('categoryId', value === 'no-category' ? '' : value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select or enter category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="no-category">No Category</SelectItem>
                  {categories?.map((category: Category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="edit-company">Company</Label>
              <Select
                value={watch('companyId') || ''}
                onValueChange={(value) => setValue('companyId', value === 'no-company' ? '' : value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select company (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="no-company">No Company</SelectItem>
                  {companies?.map((company: Company) => (
                    <SelectItem key={company.id} value={company.id}>
                      {company.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="edit-uomId">Unit of Measure *</Label>
              <Select 
                value={watch('uomId')} 
                onValueChange={(value) => setValue('uomId', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select UOM" />
                </SelectTrigger>
                <SelectContent>
                  {uoms?.map((uom: UOM) => (
                    <SelectItem key={uom.id} value={uom.id}>
                      {uom.name} ({uom.symbol})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <input type="hidden" {...register('uomId')} />
            </div>
                <div>
                  <Label htmlFor="edit-reorderLevel">Reorder Level</Label>
                  <Input
                    id="edit-reorderLevel"
                    type="number"
                    min="0"
                    {...register('reorderLevel', { valueAsNumber: true })}
                    placeholder="Enter reorder level"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-description">Description</Label>
                  <textarea
                    id="edit-description"
                    {...register('description')}
                    placeholder="Enter product description"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
                    rows={3}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-barcode">Barcode</Label>
                  <Input
                    id="edit-barcode"
                    {...register('barcode')}
                    placeholder="Enter barcode"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-supplier">Supplier</Label>
                  <Select 
                    value={watch('supplierId') || 'no-supplier'}
                    onValueChange={(value) => {
                      if (value === 'no-supplier') {
                        setValue('supplierId', '')
                        setValue('supplierName', '')
                      } else {
                        const supplier = suppliers?.find((s: Supplier) => s.id === value)
                        setValue('supplierId', value)
                        setValue('supplierName', supplier?.name || '')
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select supplier" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="no-supplier">No Supplier</SelectItem>
                      {suppliers?.map((supplier: Supplier) => (
                        <SelectItem key={supplier.id} value={supplier.id}>
                          {supplier.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-costPrice">Cost Price</Label>
                    <Input
                      id="edit-costPrice"
                      type="number"
                      min="0"
                      step="0.01"
                      {...register('costPrice', { valueAsNumber: true })}
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-sellingPrice">Selling Price</Label>
                    <Input
                      id="edit-sellingPrice"
                      type="number"
                      min="0"
                      step="0.01"
                      {...register('sellingPrice', { valueAsNumber: true })}
                      placeholder="0.00"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-minStock">Min Stock</Label>
                    <Input
                      id="edit-minStock"
                      type="number"
                      min="0"
                      {...register('minStock', { valueAsNumber: true })}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-maxStock">Max Stock</Label>
                    <Input
                      id="edit-maxStock"
                      type="number"
                      min="0"
                      {...register('maxStock', { valueAsNumber: true })}
                      placeholder="Optional"
                    />
                  </div>
                </div>
                
                
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="edit-isActive"
                    {...register('isActive')}
                    className="rounded"
                  />
                  <Label htmlFor="edit-isActive">Active</Label>
                </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? 'Updating...' : 'Update Product'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Product</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{productToDelete?.name}"? This will move it to the deleted products section.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsDeleteOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={confirmDelete} 
              disabled={deleteMutation.isPending}
              variant="destructive"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              {deleteMutation.isPending ? 'Deleting...' : 'Delete Product'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Delete Confirmation Dialog */}
      <Dialog open={isBulkDeleteOpen} onOpenChange={setIsBulkDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Selected Products</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {selectedProducts.length} selected product(s)? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsBulkDeleteOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={confirmBulkDelete} 
              disabled={bulkDeleteMutation.isPending}
              variant="destructive"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              {bulkDeleteMutation.isPending ? 'Deleting...' : `Delete ${selectedProducts.length} Products`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Toast Notification */}
      <Toast
        message={toast.message}
        type={toast.type}
        isVisible={toast.isVisible}
        onClose={() => setToast(prev => ({ ...prev, isVisible: false }))}
      />
    </div>
  )
}
