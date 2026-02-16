'use client'

import { useQuery } from '@tanstack/react-query'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { apiClient } from '@/lib/api-client'
import {
  Package,
  ShoppingCart,
  TrendingUp,
  DollarSign,
  Users,
  BarChart3,
  ArrowRight,
  Plus,
  AlertTriangle,
  Activity,
  FileText,
  Truck
} from 'lucide-react'
import { useBranding } from '@/hooks/useBranding'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useDashboard } from '@/hooks/useDashboard'

export default function DashboardPage() {
  const router = useRouter()
  const { data: branding } = useBranding()

  // Use new dashboard API hook
  const { data: dashboardMetrics, isLoading: dashboardLoading, error: dashboardError } = useDashboard()

  // Fetch recent purchases for display
  const { data: purchasesData, isLoading: purchasesLoading } = useQuery({
    queryKey: ['purchases', 'dashboard', 'recent'],
    queryFn: async () => {
      try {
        const response = await apiClient.get('/purchases?page=1&limit=5')
        const responseData = response.data
        if (responseData && typeof responseData === 'object' && 'data' in responseData && !Array.isArray(responseData.data)) {
          return responseData.data
        }
        return responseData
      } catch (error) {
        console.error('Error fetching purchases:', error)
        return { data: [], meta: { total: 0 } }
      }
    },
    retry: 1,
    staleTime: 5 * 60 * 1000,
  })

  // Fetch recent stock balances for display
  const { data: stockData, isLoading: stockLoading } = useQuery({
    queryKey: ['stock-balances', 'dashboard', 'recent'],
    queryFn: async () => {
      try {
        const response = await apiClient.get('/stock/balances?page=1&limit=5')
        return response.data
      } catch (error) {
        console.error('Error fetching stock balances:', error)
        return { data: [], meta: { total: 0 } }
      }
    },
    retry: 1,
    staleTime: 5 * 60 * 1000,
  })

  // Extract metrics from dashboard API with safe defaults
  const defaultMetrics = {
    totalRevenue: 0,
    totalCost: 0,
    netProfit: 0,
    profitMargin: 0,
    totalProducts: 0,
    totalStockQuantity: 0,
    totalStockValue: 0,
    pendingPurchases: 0,
    completedPurchases: 0,
    totalSuppliers: 0,
    lowStockAlerts: 0,
  }

  // Safely extract metrics, handling nested data structure or undefined values
  const rawMetrics = (dashboardMetrics as any)?.data || dashboardMetrics || {}
  const metrics = {
    totalRevenue: Number(rawMetrics.totalRevenue) || 0,
    totalCost: Number(rawMetrics.totalCost) || 0,
    netProfit: Number(rawMetrics.netProfit) || 0,
    profitMargin: Number(rawMetrics.profitMargin) || 0,
    totalProducts: Number(rawMetrics.totalProducts) || 0,
    totalStockQuantity: Number(rawMetrics.totalStockQuantity) || 0,
    totalStockValue: Number(rawMetrics.totalStockValue) || 0,
    pendingPurchases: Number(rawMetrics.pendingPurchases) || 0,
    completedPurchases: Number(rawMetrics.completedPurchases) || 0,
    totalSuppliers: Number(rawMetrics.totalSuppliers) || 0,
    lowStockAlerts: Number(rawMetrics.lowStockAlerts) || 0,
  }

  // Handle wrapped response for stock balances
  const stockBalances = Array.isArray(stockData?.data)
    ? stockData.data
    : Array.isArray(stockData?.data?.data)
      ? stockData.data.data
      : Array.isArray(stockData)
        ? stockData
        : []

  // Handle wrapped response for purchases
  const purchases = Array.isArray(purchasesData?.data)
    ? purchasesData.data
    : Array.isArray(purchasesData?.data?.data)
      ? purchasesData.data.data
      : Array.isArray(purchasesData)
        ? purchasesData
        : []

  const stats = [
    {
      name: 'Total Revenue',
      value: `$${(metrics.totalRevenue || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: DollarSign,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200',
      hoverBorderColor: 'hover:border-green-300',
      link: '/dashboard/profit',
    },
    {
      name: 'Net Profit',
      value: `$${(metrics.netProfit || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: TrendingUp,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-200',
      hoverBorderColor: 'hover:border-emerald-300',
      link: '/dashboard/profit',
    },
    {
      name: 'Total Products',
      value: (metrics.totalProducts || 0).toLocaleString(),
      icon: Package,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      hoverBorderColor: 'hover:border-blue-300',
      link: '/dashboard/products',
    },
    {
      name: 'Total Stock Value',
      value: `$${(metrics.totalStockValue || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: DollarSign,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      borderColor: 'border-purple-200',
      hoverBorderColor: 'hover:border-purple-300',
      link: '/dashboard/stock',
    },
    {
      name: 'Total Stock Quantity',
      value: (metrics.totalStockQuantity || 0).toLocaleString(),
      icon: Package,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50',
      borderColor: 'border-indigo-200',
      hoverBorderColor: 'hover:border-indigo-300',
      link: '/dashboard/stock',
    },
    {
      name: 'Low Stock Alerts',
      value: (metrics.lowStockAlerts || 0).toLocaleString(),
      icon: AlertTriangle,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      borderColor: 'border-orange-200',
      hoverBorderColor: 'hover:border-orange-300',
      link: '/dashboard/stock/reorder',
    },
    {
      name: 'Pending Purchases',
      value: (metrics.pendingPurchases || 0).toLocaleString(),
      icon: FileText,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-50',
      borderColor: 'border-yellow-200',
      hoverBorderColor: 'hover:border-yellow-300',
      link: '/dashboard/purchases?status=PENDING',
    },
    {
      name: 'Total Suppliers',
      value: (metrics.totalSuppliers || 0).toLocaleString(),
      icon: Users,
      color: 'text-cyan-600',
      bgColor: 'bg-cyan-50',
      borderColor: 'border-cyan-200',
      hoverBorderColor: 'hover:border-cyan-300',
      link: '/dashboard/suppliers',
    },
  ]

  const isLoading = dashboardLoading || stockLoading || purchasesLoading

  // Handle errors
  if (dashboardError) {
    return (
      <div className="factory-section">
        <div className="factory-page-container">
          <div className="flex items-center justify-center h-64">
            <div className="text-center factory-light-card p-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Unable to load dashboard data</h2>
              <p className="text-gray-600 mb-4">There was an error connecting to the server.</p>
              <button
                onClick={() => window.location.reload()}
                className="px-6 py-3 factory-button-primary rounded-xl transition-all duration-300 transform hover:scale-105"
              >
                Retry
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="factory-section">
        <div className="factory-page-container">
          <div className="flex items-center justify-center h-64">
            <div className="relative">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-transparent border-t-blue-600 border-r-green-600"></div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="factory-section">
      <div className="factory-page-container">
        <div className="space-y-6">
          {/* Header */}
          <div className="mb-8">
            <div className="factory-light-card p-6 mb-6">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                <div>
                  <h1 className="factory-heading flex items-center gap-3 mb-2">
                    <BarChart3 className="h-8 w-8 text-blue-600" />
                    Inventory Management Dashboard
                  </h1>
                  <p className="factory-subheading">
                    Overview of your inventory, products, stock, and purchases
                  </p>
                </div>
                <div className="mt-4 md:mt-0 flex items-center space-x-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">Live</div>
                    <div className="text-xs text-gray-500">System Status</div>
                  </div>
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                </div>
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {stats.map((stat) => (
              <Link key={stat.name} href={stat.link}>
                <Card className={`factory-stat-card border ${stat.borderColor} ${stat.hoverBorderColor} cursor-pointer hover:shadow-lg transition-all`}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between mb-3">
                      <div className={`p-3 rounded-xl ${stat.bgColor} shadow-sm border border-gray-100`}>
                        <stat.icon className={`h-6 w-6 ${stat.color}`} />
                      </div>
                    </div>
                    <CardDescription className="text-gray-500 text-xs font-semibold uppercase tracking-wide">
                      {stat.name}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="text-4xl font-bold text-gray-900 mb-3">{stat.value}</div>
                    <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${stat.bgColor.replace('50', '400')} rounded-full transition-all duration-500`}
                        style={{ width: typeof stat.value === 'number' && stat.value > 0 ? '100%' : '0%' }}
                      />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          {/* Recent Activity */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="factory-light-card">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-gray-900 flex items-center">
                      <Package className="h-6 w-6 text-blue-600 mr-3" />
                      Recent Stock Activity
                    </CardTitle>
                    <CardDescription className="text-gray-600 mt-1">
                      Latest stock movements and updates
                    </CardDescription>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                    <Activity className="h-6 w-6 text-blue-600" />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stockBalances.length > 0 ? (
                    stockBalances.slice(0, 5).map((balance: any, index: number) => (
                      <Link
                        key={balance.id || index}
                        href={`/dashboard/stock/balances?productId=${balance.productId}`}
                      >
                        <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-200 hover:bg-gray-50 hover:border-gray-300 hover:shadow-sm transition-all duration-200 cursor-pointer">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                              <Package className="h-5 w-5 text-blue-600" />
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900">
                                {balance.product?.name || 'Unknown Product'}
                              </p>
                              <p className="text-xs text-gray-500">
                                {balance.location?.name || 'Unknown Location'} • Qty: {balance.quantity}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold text-gray-900">
                              ${((balance.product?.price || 0) * balance.quantity).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </p>
                            <p className="text-xs text-gray-500">Value</p>
                          </div>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <div className="text-center py-8">
                      <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
                        <Package className="h-8 w-8 text-gray-400" />
                      </div>
                      <p className="text-gray-600 font-medium">No stock data available</p>
                      <Link href="/dashboard/stock">
                        <Button className="mt-4 factory-button-primary">
                          <Plus className="h-4 w-4 mr-2" />
                          View Stock
                        </Button>
                      </Link>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="factory-light-card">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-gray-900 flex items-center">
                      <ShoppingCart className="h-6 w-6 text-cyan-600 mr-3" />
                      Recent Purchases
                    </CardTitle>
                    <CardDescription className="text-gray-600 mt-1">
                      Latest purchase orders and transactions
                    </CardDescription>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-cyan-100 flex items-center justify-center">
                    <Truck className="h-6 w-6 text-cyan-600" />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {purchases.length > 0 ? (
                    purchases.slice(0, 5).map((purchase: any, index: number) => (
                      <Link
                        key={purchase.id || index}
                        href={`/dashboard/purchases/invoice/${purchase.id}`}
                      >
                        <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-200 hover:bg-gray-50 hover:border-gray-300 hover:shadow-sm transition-all duration-200 cursor-pointer">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-full bg-cyan-100 flex items-center justify-center">
                              <ShoppingCart className="h-5 w-5 text-cyan-600" />
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900">
                                {purchase.invoiceNumber || purchase.orderNumber || `Purchase #${index + 1}`}
                              </p>
                              <p className="text-xs text-gray-500">
                                {purchase.supplier?.name || 'Unknown Supplier'} • {purchase.status || 'PENDING'}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold text-gray-900">
                              ${(purchase.totalAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </p>
                            <p className="text-xs text-gray-500">Total</p>
                          </div>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <div className="text-center py-8">
                      <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
                        <ShoppingCart className="h-8 w-8 text-gray-400" />
                      </div>
                      <p className="text-gray-600 font-medium">No purchases found</p>
                      <Link href="/dashboard/purchases">
                        <Button className="mt-4 factory-button-primary">
                          <Plus className="h-4 w-4 mr-2" />
                          Create Purchase
                        </Button>
                      </Link>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <Card className="factory-light-card">
            <CardHeader>
              <div className="mb-6">
                <CardTitle className="text-gray-900 flex items-center">
                  <Activity className="h-6 w-6 text-blue-600 mr-3" />
                  Quick Actions
                </CardTitle>
                <CardDescription className="text-gray-600 mt-1">
                  Common inventory management tasks
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Link href="/dashboard/products">
                  <div className="w-full bg-white border border-gray-200 rounded-lg p-4 hover:bg-gray-50 hover:border-gray-300 hover:shadow-sm transition-all duration-200 cursor-pointer">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-blue-50">
                        <Package className="h-5 w-5 text-blue-600" />
                      </div>
                      <div className="text-left flex-1">
                        <div className="font-semibold text-gray-900">Manage Products</div>
                        <div className="text-sm text-gray-500">View and manage all products</div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-gray-400" />
                    </div>
                  </div>
                </Link>
                <Link href="/dashboard/purchases">
                  <div className="w-full bg-white border border-gray-200 rounded-lg p-4 hover:bg-gray-50 hover:border-gray-300 hover:shadow-sm transition-all duration-200 cursor-pointer">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-cyan-50">
                        <ShoppingCart className="h-5 w-5 text-cyan-600" />
                      </div>
                      <div className="text-left flex-1">
                        <div className="font-semibold text-gray-900">Manage Purchases</div>
                        <div className="text-sm text-gray-500">View and create purchases</div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-gray-400" />
                    </div>
                  </div>
                </Link>
                <Link href="/dashboard/stock">
                  <div className="w-full bg-white border border-gray-200 rounded-lg p-4 hover:bg-gray-50 hover:border-gray-300 hover:shadow-sm transition-all duration-200 cursor-pointer">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-green-50">
                        <TrendingUp className="h-5 w-5 text-green-600" />
                      </div>
                      <div className="text-left flex-1">
                        <div className="font-semibold text-gray-900">View Stock</div>
                        <div className="text-sm text-gray-500">Check stock levels and balances</div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-gray-400" />
                    </div>
                  </div>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
