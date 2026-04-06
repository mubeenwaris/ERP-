'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  Package,
  MapPin,
  BarChart3,
  ArrowLeftRight,
  ClipboardList,
  AlertTriangle,
  FileText,
  Settings,
  LogOut,
  Truck,
  ChevronDown,
  ChevronRight,
  Tag,
  Ruler,
  Trash2,
  Plus,
  Upload,
  Menu,
  X,
  CreditCard,
  ShoppingCart,
  Receipt,
  Users,
  UserCog,
  RotateCcw,
  LayoutDashboard,
  PackageSearch,
  History,
  Wallet,
  Warehouse,
  Shield,
  Factory,
  ShoppingBag,
  TrendingUp,
  CheckCircle,
  Activity,
  Calendar,
  Clock,
  Archive,
  Ban,
  Briefcase,
  DollarSign,
  BookOpen,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/contexts/auth-context'
import { useState, useEffect, useRef } from 'react'
import { useSidebar } from '@/contexts/sidebar-context'
import { useBranding } from '@/hooks/useBranding'

const STORAGE_KEY = 'sidebar-expanded-items'

// Organized navigation with sections
const navigationSections = [
  {
    name: 'Overview',
    items: [
      { name: 'Dashboard', href: '/dashboard', icon: BarChart3, hasSubmenu: false },
      { name: 'Distribution Management Dashboard', href: '/dashboard/factory', icon: Factory, hasSubmenu: false },
    ]
  },
  {
    name: 'Warehouse Management',
    items: [
      {
        name: 'Warehouses',
        href: '/dashboard/factory/warehouses',
        icon: Warehouse,
        hasSubmenu: true,
        submenu: [
          { name: 'All Warehouses', href: '/dashboard/factory/warehouses', icon: Warehouse },
          { name: 'Storage Warehouses', href: '/dashboard/factory/warehouses?type=STORAGE', icon: Package },
          { name: 'Dispatch Warehouses', href: '/dashboard/factory/warehouses?type=DISPATCH', icon: TrendingUp },
        ]
      },
      {
        name: 'Zones',
        href: '/dashboard/factory/zones',
        icon: MapPin,
        hasSubmenu: false,
      },
      {
        name: 'Warehouse Stock',
        href: '/dashboard/warehouse-stock',
        icon: Warehouse,
        hasSubmenu: true,
        submenu: [
          { name: 'Stock Overview', href: '/dashboard/warehouse-stock', icon: Package },
          { name: 'Stock by Warehouse', href: '/dashboard/warehouse-stock/warehouses', icon: Warehouse },
          { name: 'Stock by Zone', href: '/dashboard/warehouse-stock/zones', icon: MapPin },
          { name: 'Stock Transactions', href: '/dashboard/warehouse-stock/transactions', icon: ArrowLeftRight },
          { name: 'Capacity Alerts', href: '/dashboard/warehouse-stock/alerts', icon: AlertTriangle },
        ]
      },
      {
        name: 'Batches',
        href: '/dashboard/batches',
        icon: Package,
        hasSubmenu: true,
        submenu: [
          { name: 'All Batches', href: '/dashboard/batches', icon: Package },
          { name: 'Active Batches', href: '/dashboard/batches?status=ACTIVE', icon: CheckCircle },
          { name: 'Expiring Batches', href: '/dashboard/batches/expiring', icon: AlertTriangle },
          { name: 'Expiring in 7 Days', href: '/dashboard/batches/expiring?days=7', icon: AlertTriangle },
          { name: 'Expiring in 30 Days', href: '/dashboard/batches/expiring?days=30', icon: AlertTriangle },
          { name: 'Expired Batches', href: '/dashboard/batches?status=EXPIRED', icon: X },
          { name: 'Quarantine', href: '/dashboard/batches?status=QUARANTINE', icon: AlertTriangle },
        ]
      },
    ]
  },
  {
    name: 'Material Management',
    items: [
      {
        name: 'Material Requests',
        href: '/dashboard/factory/material-requests',
        icon: ClipboardList,
        hasSubmenu: true,
        submenu: [
          { name: 'All Requests', href: '/dashboard/factory/material-requests', icon: ClipboardList },
          { name: 'Create Request', href: '/dashboard/factory/material-requests/create', icon: Plus },
          { name: 'Drafts', href: '/dashboard/factory/material-requests?status=DRAFT', icon: FileText },
          { name: 'Pending Approval', href: '/dashboard/factory/material-requests?status=PENDING', icon: AlertTriangle },
          { name: 'Approved', href: '/dashboard/factory/material-requests?status=APPROVED', icon: CheckCircle },
          { name: 'Rejected', href: '/dashboard/factory/material-requests?status=REJECTED', icon: X },
          { name: 'Fulfilled', href: '/dashboard/factory/material-requests?status=FULFILLED', icon: ArrowLeftRight },
          { name: 'Cancelled', href: '/dashboard/factory/material-requests?status=CANCELLED', icon: X },
        ]
      },
      {
        name: 'Material Transfers',
        href: '/dashboard/factory/material-transfers',
        icon: ArrowLeftRight,
        hasSubmenu: true,
        submenu: [
          { name: 'All Transfers', href: '/dashboard/factory/material-transfers', icon: ArrowLeftRight },
          { name: 'Create Transfer', href: '/dashboard/factory/material-transfers/create', icon: Plus },
          { name: 'Pending', href: '/dashboard/factory/material-transfers?status=PENDING', icon: AlertTriangle },
          { name: 'Approved', href: '/dashboard/factory/material-transfers?status=APPROVED', icon: CheckCircle },
          { name: 'In Transit', href: '/dashboard/factory/material-transfers?status=IN_TRANSIT', icon: Activity },
          { name: 'Received', href: '/dashboard/factory/material-transfers?status=RECEIVED', icon: CheckCircle },
          { name: 'Cancelled', href: '/dashboard/factory/material-transfers?status=CANCELLED', icon: X },
        ]
      },
      {
        name: 'Material Receiving',
        href: '/dashboard/factory/receiving',
        icon: PackageSearch,
        hasSubmenu: true,
        submenu: [
          { name: 'All Receiving', href: '/dashboard/factory/receiving', icon: PackageSearch },
          { name: 'Create Receiving', href: '/dashboard/factory/receiving/create', icon: Plus },
          { name: 'Pending', href: '/dashboard/factory/receiving?status=PENDING', icon: AlertTriangle },
          { name: 'Received', href: '/dashboard/factory/receiving?status=RECEIVED', icon: PackageSearch },
          { name: 'Approved', href: '/dashboard/factory/receiving?status=APPROVED', icon: CheckCircle },
          { name: 'Rejected', href: '/dashboard/factory/receiving?status=REJECTED', icon: X },
        ]
      },
    ]
  },
  {
    name: 'Production',
    items: [
      {
        name: 'Production Orders',
        href: '/dashboard/production-orders',
        icon: Factory,
        hasSubmenu: true,
        submenu: [
          { name: 'All Orders', href: '/dashboard/production-orders', icon: Factory },
          { name: 'Create Order', href: '/dashboard/production-orders/create', icon: Plus },
          { name: 'Drafts', href: '/dashboard/production-orders?status=PENDING', icon: FileText },
          { name: 'Planned', href: '/dashboard/production-orders?status=PLANNED', icon: BarChart3 },
          { name: 'In Progress', href: '/dashboard/production-orders?status=IN_PROGRESS', icon: Activity },
          { name: 'Completed', href: '/dashboard/production-orders?status=COMPLETED', icon: CheckCircle },
          { name: 'Cancelled', href: '/dashboard/production-orders?status=CANCELLED', icon: X },
        ]
      },
      {
        name: 'Plants',
        href: '/dashboard/plants',
        icon: Factory,
        hasSubmenu: true,
        submenu: [
          { name: 'All Plants', href: '/dashboard/plants', icon: Factory },
          { name: 'Create Plant', href: '/dashboard/factory/plants/create', icon: Plus },
          { name: 'Production Lines', href: '/dashboard/plants/lines', icon: TrendingUp },
          { name: 'Machines', href: '/dashboard/plants/machines', icon: Settings },
        ]
      },
      {
        name: 'Work Orders',
        href: '/dashboard/work-orders',
        icon: ClipboardList,
        hasSubmenu: true,
        submenu: [
          { name: 'All Orders', href: '/dashboard/work-orders', icon: ClipboardList },
          { name: 'Create Order', href: '/dashboard/work-orders/create', icon: Plus },
          { name: 'Drafts', href: '/dashboard/work-orders?status=DRAFT', icon: FileText },
          { name: 'Scheduled', href: '/dashboard/work-orders?status=SCHEDULED', icon: Clock },
          { name: 'In Progress', href: '/dashboard/work-orders?status=IN_PROGRESS', icon: Activity },
          { name: 'Completed', href: '/dashboard/work-orders?status=COMPLETED', icon: CheckCircle },
          { name: 'Canceled', href: '/dashboard/work-orders?status=CANCELLED', icon: Ban },
        ]
      },
      {
        name: 'BOM',
        href: '/dashboard/bom',
        icon: FileText,
        hasSubmenu: true,
        submenu: [
          { name: 'All BOMs', href: '/dashboard/bom', icon: FileText },
          { name: 'Create BOM', href: '/dashboard/bom/create', icon: Plus },
          { name: 'Drafts', href: '/dashboard/bom?status=DRAFT', icon: FileText },
          { name: 'Active BOMs', href: '/dashboard/bom?status=ACTIVE', icon: CheckCircle },
          { name: 'Obsolete', href: '/dashboard/bom?status=ARCHIVED', icon: X },
        ]
      },
    ]
  },
  {
    name: 'Quality & Control',
    items: [
      {
        name: 'Quality Control',
        href: '/dashboard/quality-control/inspections',
        icon: Shield,
        hasSubmenu: true,
        submenu: [
          { name: 'Inspections', href: '/dashboard/quality-control/inspections', icon: ClipboardList },
          { name: 'Create Inspection', href: '/dashboard/quality-control/inspections/create', icon: Plus },
          { name: 'Pending', href: '/dashboard/quality-control/inspections?status=PENDING', icon: Clock },
          { name: 'Passed', href: '/dashboard/quality-control/inspections?status=PASSED', icon: CheckCircle },
          { name: 'Failed', href: '/dashboard/quality-control/inspections?status=FAILED', icon: X },
          { name: 'Conditional', href: '/dashboard/quality-control/inspections?status=CONDITIONAL', icon: AlertTriangle },
        ]
      },
      {
        name: 'Waste Management',
        href: '/dashboard/waste-management',
        icon: Trash2,
        hasSubmenu: true,
        submenu: [
          { name: 'All Records', href: '/dashboard/waste-management', icon: Trash2 },
          { name: 'Record Waste', href: '/dashboard/waste-management/create', icon: Plus },
          { name: 'By Type', href: '/dashboard/waste-management?groupBy=TYPE', icon: Tag },
        ]
      },
    ]
  },
  {
    name: 'Costing & Reports',
    items: [
      {
        name: 'Costing',
        href: '/dashboard/factory/costing',
        icon: Wallet,
        hasSubmenu: true,
        submenu: [
          { name: 'Cost Dashboard', href: '/dashboard/factory/costing', icon: BarChart3 },
          { name: 'Profitability', href: '/dashboard/factory/profit', icon: TrendingUp },
          { name: 'Cost Reports', href: '/dashboard/factory/costing/reports', icon: FileText },
        ]
      },
      {
        name: 'Factory Reports',
        href: '/dashboard/factory/reports',
        icon: FileText,
        hasSubmenu: true,
        submenu: [
          { name: 'Reports Dashboard', href: '/dashboard/factory/reports', icon: FileText },
          { name: 'Production Reports', href: '/dashboard/factory/reports/production', icon: Factory },
          { name: 'Material Reports', href: '/dashboard/factory/reports/material', icon: Package },
          { name: 'Quality Reports', href: '/dashboard/factory/reports/quality', icon: AlertTriangle },
          { name: 'Waste Reports', href: '/dashboard/factory/reports/waste', icon: Trash2 },
          { name: 'Warehouse Reports', href: '/dashboard/factory/reports/warehouse', icon: Warehouse },
        ]
      },
    ],
  },
  {
    name: 'Master Data',
    items: [
      {
        name: 'Products',
        href: '/dashboard/products',
        icon: Package,
        hasSubmenu: true,
        submenu: [
          { name: 'Products', href: '/dashboard/products', icon: Package },
          { name: 'Add Product', href: '/dashboard/products/add', icon: Plus },
          { name: 'Bulk Import', href: '/dashboard/products/bulk-import', icon: Upload },
          { name: 'Import History', href: '/dashboard/products/bulk-import-history', icon: FileText },
          { name: 'Companies', href: '/dashboard/products/companies', icon: Tag },
          { name: 'Categories', href: '/dashboard/products/categories', icon: Tag },
          { name: 'UOMs', href: '/dashboard/products/uoms', icon: Ruler },
          { name: 'Deleted Products', href: '/dashboard/products/deleted', icon: Trash2 },
        ]
      },
      {
        name: 'Locations',
        href: '/dashboard/locations',
        icon: MapPin,
        hasSubmenu: false,
        badge: undefined,
      },
      {
        name: 'Suppliers',
        href: '/dashboard/suppliers',
        icon: Truck,
        hasSubmenu: true,
        submenu: [
          { name: 'Supplier List', href: '/dashboard/suppliers', icon: Truck },
          { name: 'Add Supplier', href: '/dashboard/suppliers/create', icon: Plus },
          { name: 'Supplier Ledger', href: '/dashboard/suppliers/ledger', icon: FileText },
        ]
      },
    ]
  },
  {
    name: 'Purchases',
    items: [
      {
        name: 'Purchase Orders',
        href: '/dashboard/purchases',
        icon: ShoppingCart,
        hasSubmenu: true,
        submenu: [
          { name: 'Purchase Orders', href: '/dashboard/purchases', icon: ShoppingCart },
          { name: 'Create PO', href: '/dashboard/purchases/add', icon: Plus },
          { name: 'Draft', href: '/dashboard/purchases/draft', icon: FileText },
          { name: 'Sent', href: '/dashboard/purchases/sent', icon: ArrowLeftRight },
          { name: 'Partial', href: '/dashboard/purchases/partial', icon: Clock },
          { name: 'Completed', href: '/dashboard/purchases/completed', icon: CheckCircle },
          { name: 'Cancelled', href: '/dashboard/purchases/cancelled', icon: Ban },
        ]
      },

    ]
  },
  {
    name: 'Sales',
    items: [
      {
        name: 'Sales Orders',
        href: '/dashboard/sales',
        icon: ShoppingBag,
        hasSubmenu: true,
        submenu: [
          { name: 'Sales Orders', href: '/dashboard/sales', icon: ShoppingBag },
          { name: 'Create Sale', href: '/dashboard/sales/create', icon: Plus },
          { name: 'Customers', href: '/dashboard/customers', icon: Users },
        ]
      },
      {
        name: 'Customers',
        href: '/dashboard/customers',
        icon: Users,
        hasSubmenu: false,
      },
      {
        name: 'Brokers',
        href: '/dashboard/brokers',
        icon: Briefcase,
        hasSubmenu: true,
        submenu: [
          { name: 'Broker List', href: '/dashboard/brokers', icon: Briefcase },
          { name: 'Add Broker', href: '/dashboard/brokers/create', icon: Plus },
          { name: 'Commissions', href: '/dashboard/brokers/commissions', icon: DollarSign },
          { name: 'Performance', href: '/dashboard/brokers/performance', icon: TrendingUp },
        ]
      }
    ]
  },
  {
    name: 'Profit',
    items: [
      {
        name: 'Profit Overview',
        href: '/dashboard/profit',
        icon: TrendingUp,
        hasSubmenu: true,
        submenu: [
          { name: 'Overview', href: '/dashboard/profit', icon: TrendingUp },
          { name: 'Daily Profit', href: '/dashboard/profit/daily', icon: Calendar },
          { name: 'Monthly Profit', href: '/dashboard/profit/monthly', icon: Calendar },
          { name: 'Product Profit', href: '/dashboard/profit/product', icon: Package },
          { name: 'Plant Profit', href: '/dashboard/profit/plant', icon: Factory },
        ]
      },
    ]
  },
  {
    name: 'HR',
    items: [
      {
        name: 'HR Core',
        href: '/dashboard/hr/employees',
        icon: Users,
        hasSubmenu: true,
        submenu: [
          { name: 'Employees', href: '/dashboard/hr/employees', icon: Users },
          { name: 'Departments', href: '/dashboard/hr/departments', icon: Briefcase },
          { name: 'Positions', href: '/dashboard/hr/positions', icon: Briefcase },
          { name: 'Managers', href: '/dashboard/hr/managers', icon: Users },
          { name: 'Org Units', href: '/dashboard/hr/org-units', icon: Briefcase },
          { name: 'Org Chart', href: '/dashboard/hr/org-chart', icon: LayoutDashboard },
          { name: 'HR Config', href: '/dashboard/hr/config', icon: Settings },
          { name: 'Attendance', href: '/dashboard/hr/attendance', icon: Clock },
          { name: 'Shifts', href: '/dashboard/hr/shifts', icon: Calendar },
          { name: 'Rosters', href: '/dashboard/hr/rosters', icon: ClipboardList },
          { name: 'Leave', href: '/dashboard/hr/leave', icon: Archive },
          { name: 'Payroll', href: '/dashboard/hr/payroll', icon: DollarSign },
          { name: 'Recruitment', href: '/dashboard/hr/recruitment', icon: Users, badge: 'New' },
        ]
      },
    ]
  },
  {
    name: 'Financial',
    items: [
      {
        name: 'Financial Management',
        href: '/dashboard/financial',
        icon: DollarSign,
        hasSubmenu: true,
        submenu: [
          { name: 'Financial Dashboard', href: '/dashboard/financial', icon: BarChart3 },
          { name: 'Chart of Accounts', href: '/dashboard/financial/coa', icon: FileText },
          { name: 'Add Account', href: '/dashboard/financial/coa/create', icon: Plus },
          { name: 'Journal Entries', href: '/dashboard/financial/journal', icon: FileText },
          { name: 'New Entry', href: '/dashboard/financial/journal/create', icon: Plus },
          { name: 'Financial Reports', href: '/dashboard/financial/reports', icon: TrendingUp },
          { name: 'AP Aging', href: '/dashboard/financial/accounts-payable/aging', icon: Clock },
          { name: 'AR Aging', href: '/dashboard/financial/accounts-receivable/aging', icon: Clock },
          { name: 'AP Bills', href: '/dashboard/financial/accounts-payable/bills', icon: FileText },
          { name: 'AP Payments', href: '/dashboard/financial/accounts-payable/payments', icon: Wallet },
          { name: 'Vendors', href: '/dashboard/financial/accounts-payable/vendors', icon: Archive },
          { name: 'AR Invoices', href: '/dashboard/financial/accounts-receivable/invoices', icon: FileText },
          { name: 'AR Payments', href: '/dashboard/financial/accounts-receivable/payments', icon: Wallet },
          { name: 'Create Invoice', href: '/dashboard/financial/accounts-receivable/invoices/new', icon: Plus },
          { name: 'Record Payment', href: '/dashboard/financial/accounts-receivable/payments/new', icon: Plus },
          { name: 'Bank Accounts', href: '/dashboard/financial/cash-management/accounts', icon: DollarSign },
          { name: 'Bank Transactions', href: '/dashboard/financial/cash-management/transactions', icon: ArrowLeftRight },
          { name: 'Cash Transactions', href: '/dashboard/financial/cash-management/transactions/new', icon: ArrowLeftRight },
          { name: 'Fixed Assets', href: '/dashboard/financial/fixed-assets', icon: Package },
          { name: 'Add Fixed Asset', href: '/dashboard/financial/fixed-assets/new', icon: Plus },
          { name: 'Depreciation Run', href: '/dashboard/financial/fixed-assets/depreciation/run', icon: RotateCcw },
          { name: 'Budgets', href: '/dashboard/financial/budgeting', icon: BookOpen },
          { name: 'Budget Variance', href: '/dashboard/financial/budgeting/variance', icon: TrendingUp },
          { name: 'Cash Flow', href: '/dashboard/financial/reports/cash-flow', icon: DollarSign },
          { name: 'Profit & Loss', href: '/dashboard/financial/reports/profit-loss', icon: TrendingUp },
          { name: 'Balance Sheet', href: '/dashboard/financial/reports/balance-sheet', icon: BarChart3 },
        ]
      },
    ]
  },
  {
    name: 'System',
    items: [
      { name: 'Audit Logs', href: '/dashboard/audit', icon: FileText, hasSubmenu: false },
      {
        name: 'Users',
        href: '/dashboard/users',
        icon: UserCog,
        hasSubmenu: true,
        submenu: [
          { name: 'All Users', href: '/dashboard/users', icon: UserCog },
          { name: 'Create User', href: '/dashboard/users/create', icon: Plus },
        ]
      },
      {
        name: 'Settings',
        href: '/dashboard/settings/account',
        icon: Settings,
        hasSubmenu: true,
        submenu: [
          { name: 'Account Settings', href: '/dashboard/settings/account', icon: Settings },
          { name: 'Roles & Permissions', href: '/dashboard/settings/roles-permissions', icon: Shield },
        ]
      },
    ]
  },
]

// Flatten for backward compatibility
const navigation = navigationSections.flatMap(section => section.items)

export function Sidebar() {
  const { logout } = useAuth()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const router = useRouter()
  const { isOpen, toggleSidebar } = useSidebar()
  const { data: branding } = useBranding()
  const isInitialMount = useRef(true)

  // Initialize state from localStorage or empty array
  const [expandedItems, setExpandedItems] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        try {
          return JSON.parse(saved)
        } catch {
          return []
        }
      }
    }
    return []
  })

  // Mark initial mount as complete after first render
  useEffect(() => {
    isInitialMount.current = false
  }, [])

  // Save to localStorage whenever expandedItems changes (but skip initial mount)
  useEffect(() => {
    if (!isInitialMount.current && typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(expandedItems))
    }
  }, [expandedItems])

  const toggleExpanded = (itemName: string) => {
    setExpandedItems(prev =>
      prev.includes(itemName)
        ? prev.filter(name => name !== itemName)
        : [...prev, itemName]
    )
  }

  const isItemActive = (item: any) => {
    // Remove query params for comparison
    const currentPath = pathname.split('?')[0]
    const itemHref = item.href.split('?')[0]

    // Check if any submenu item is active first
    if (item.hasSubmenu && item.submenu) {
      return item.submenu.some((subItem: any) => {
        const subHref = subItem.href.split('?')[0] // Remove query params
        // Exact match or child path
        return currentPath === subHref || currentPath.startsWith(subHref + '/')
      })
    }

    // For items without submenu, only match exact paths
    // This prevents /dashboard from matching /dashboard/factory/warehouses
    // and /dashboard/factory from matching /dashboard/factory/warehouses
    return currentPath === itemHref
  }

  const isSubItemActive = (subItem: any) => {
    const currentPath = pathname.split('?')[0] // Remove query params from pathname
    const subHref = subItem.href.split('?')[0] // Remove query params from submenu href
    const subQuery = subItem.href.includes('?') ? subItem.href.split('?')[1] : null // Get query params from submenu href

    // Check path match first
    const pathMatches = currentPath === subHref || currentPath.startsWith(subHref + '/')

    if (!pathMatches) {
      return false
    }

    // If submenu item has query params, check if they match
    if (subQuery) {
      const subQueryParams = new URLSearchParams(subQuery)

      // Check if all query params in submenu item match current URL params
      const entries = Array.from(subQueryParams.entries())
      for (const [key, value] of entries) {
        if (searchParams.get(key) !== value) {
          return false
        }
      }
      return true
    }

    // If submenu item has no query params (e.g., "All Work Orders"), 
    // it should only be active if current URL also has no relevant query params
    if (!subQuery) {
      if (subHref === '/dashboard/factory/warehouses') {
        return !searchParams.has('type')
      }
      if (subHref === '/dashboard/work-orders') {
        return !searchParams.has('status')
      }
      if (subHref === '/dashboard/bom') {
        return !searchParams.has('status')
      }
      if (subHref === '/dashboard/production-orders') {
        return !searchParams.get('status')
      }
      if (subHref === '/dashboard/quality-control/inspections') {
        return !searchParams.get('status') && !searchParams.get('stage')
      }
      if (subHref === '/dashboard/waste-management') {
        return !searchParams.get('groupBy')
      }
    }

    return true
  }

  return (
    <>
      {/* Mobile sidebar overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-gray-900/50 backdrop-blur-sm lg:hidden"
          onClick={toggleSidebar}
        />
      )}

      {/* Sidebar */}
      <div className={cn(
        "fixed inset-y-0 z-50 flex flex-col transition-all duration-300 ease-in-out",
        isOpen ? "translate-x-0 w-72" : "-translate-x-full lg:translate-x-0 lg:w-16"
      )}>
        <div className={cn(
          "flex grow flex-col gap-y-2 overflow-y-auto bg-white border-r border-gray-200 shadow-lg scrollbar-visible",
          isOpen ? "px-4 pb-4" : "px-2 pb-2"
        )}>
          <div className={cn(
            "flex shrink-0 items-center justify-center p-0 m-0 transition-all duration-300",
            isOpen ? "h-28" : "h-16"
          )}>
            <div className="flex items-center justify-center w-full h-full p-0 m-0 relative">
              {/* Logo - Clickable */}
              <Link href="/dashboard" className="cursor-pointer hover:opacity-80 transition-opacity group flex items-center justify-center p-0 m-0 h-full w-full">
                <div className={cn(
                  "flex flex-shrink-0 items-center justify-center overflow-hidden p-0 m-0 transition-all duration-300",
                  isOpen ? "h-28 w-28" : "h-14 w-14"
                )}>
                  <Image
                    src={branding?.logoUrl || '/images/logo.png'}
                    alt={`${branding?.name || 'Malind Tech'} Logo`}
                    width={isOpen ? 128 : 56}
                    height={isOpen ? 128 : 56}
                    className="object-contain p-0 m-0 transition-all duration-300"
                    priority
                  />
                </div>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleSidebar}
                className="lg:hidden absolute right-2"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
          </div>
          <nav className="flex flex-1 flex-col overflow-y-auto">
            <ul role="list" className="flex flex-1 flex-col gap-y-4">
              {navigationSections.map((section, sectionIndex) => (
                <li key={section.name} className={sectionIndex > 0 ? 'mt-2' : ''}>
                  {isOpen && (
                    <div className="px-3 mb-2 mt-4 first:mt-0">
                      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        {section.name}
                      </h3>
                    </div>
                  )}
                  {!isOpen && sectionIndex > 0 && (
                    <div className="h-px bg-gray-200 mx-2 my-3" />
                  )}
                  <ul role="list" className="space-y-1">
                    {section.items.map((item) => {
                      const isActive = isItemActive(item)
                      const isExpanded = expandedItems.includes(item.name)

                      return (
                        <li key={item.name}>
                          {item.hasSubmenu ? (
                            <div>
                              <button
                                onClick={() => {
                                  if (isOpen) {
                                    toggleExpanded(item.name)
                                  } else {
                                    // When collapsed, navigate to the main page
                                    router.push(item.href)
                                  }
                                }}
                                title={!isOpen ? `Go to ${item.name}` : undefined}
                                className={cn(
                                  isActive
                                    ? 'bg-green-50 text-green-700 border-2 border-green-400 shadow-sm'
                                    : 'text-gray-700 hover:text-green-600 hover:bg-gray-50 border border-gray-200 hover:border-gray-300',
                                  'group flex w-full items-center rounded-lg text-sm leading-6 font-semibold transition-all duration-300',
                                  isOpen ? 'gap-x-2 p-3' : 'justify-center p-2'
                                )}
                              >
                                <item.icon
                                  className={cn(
                                    isActive ? 'text-green-600' : 'text-gray-500 group-hover:text-green-600',
                                    'h-6 w-6 shrink-0 transition-colors duration-300',
                                    !isOpen && 'mx-auto'
                                  )}
                                  aria-hidden="true"
                                />
                                <span className={cn(
                                  "text-left transition-all duration-300 whitespace-nowrap",
                                  isOpen ? "opacity-100 flex-1 overflow-visible" : "opacity-0 w-0 overflow-hidden"
                                )}>{item.name}</span>
                                {isOpen && (item as any).badge && (
                                  <Badge
                                    variant="secondary"
                                    title="This module is currently under development. Please avoid heavy use until the final release."
                                    aria-label="Module under development"
                                    className="text-[10px] leading-tight px-1.5 py-0.5 bg-yellow-50 text-yellow-600 border border-yellow-200 hover:bg-yellow-100 transition-all duration-300 shrink-0 font-medium whitespace-nowrap ml-1"
                                  >
                                    {(item as any).badge}
                                  </Badge>
                                )}
                                {isOpen && (
                                  <div className="transition-opacity duration-300 shrink-0 ml-1">
                                    {isExpanded ? (
                                      <ChevronDown className="h-4 w-4" />
                                    ) : (
                                      <ChevronRight className="h-4 w-4" />
                                    )}
                                  </div>
                                )}
                              </button>
                              {isExpanded && isOpen && item.submenu && (
                                <ul className="mt-1 space-y-1 ml-2">
                                  {item.submenu.map((subItem: any) => {
                                    const isSubActive = isSubItemActive(subItem)
                                    return (
                                      <li key={subItem.name}>
                                        <Link
                                          href={subItem.href}
                                          className={cn(
                                            isSubActive
                                              ? 'bg-green-50 text-green-700 font-semibold border-l-4 border-green-500 shadow-sm'
                                              : 'text-gray-600 hover:text-green-600 hover:bg-gray-50 border-l-2 border-transparent hover:border-gray-300',
                                            'group flex items-center gap-x-3 rounded-md px-3 py-2 text-sm transition-all duration-300'
                                          )}
                                        >
                                          <div className="w-1 h-1 bg-gray-300 rounded-full shrink-0" />
                                          <span className="whitespace-nowrap">{subItem.name}</span>
                                        </Link>
                                      </li>
                                    )
                                  })}
                                </ul>
                              )}
                            </div>
                          ) : (
                            <Link
                              href={item.href}
                              className={cn(
                                isActive
                                  ? 'bg-green-50 text-green-700 border-2 border-green-400 shadow-sm'
                                  : 'text-gray-700 hover:text-green-600 hover:bg-gray-50 border border-gray-200 hover:border-gray-300',
                                'group flex rounded-lg text-sm leading-6 font-semibold transition-all duration-300',
                                isOpen ? 'gap-x-3 p-3' : 'justify-center p-2'
                              )}
                              title={!isOpen ? item.name : undefined}
                            >
                              <item.icon
                                className={cn(
                                  isActive ? 'text-green-600' : 'text-gray-500 group-hover:text-green-600',
                                  'h-6 w-6 shrink-0 transition-colors duration-300',
                                  !isOpen && 'mx-auto'
                                )}
                                aria-hidden="true"
                              />
                              <span className={cn(
                                "transition-all duration-300 whitespace-nowrap",
                                isOpen ? "opacity-100 max-w-full" : "opacity-0 w-0 overflow-hidden"
                              )}>{item.name}</span>
                            </Link>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </li>
              ))}
              <li className="mt-auto pb-2">
                <Button
                  variant="ghost"
                  className={cn(
                    "w-full text-gray-700 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all duration-300",
                    isOpen ? "justify-start p-3" : "justify-center p-2"
                  )}
                  onClick={() => {
                    // Clear POS session data before logout
                    sessionStorage.removeItem('pos-selected-location');
                    sessionStorage.removeItem('pos-session-id');
                    sessionStorage.removeItem('pos-session-location');
                    sessionStorage.removeItem('pos-last-session');
                    // Then logout
                    logout();
                  }}
                  title={!isOpen ? 'Sign out' : undefined}
                >
                  <LogOut className={cn(
                    "h-4 w-4 transition-all duration-300",
                    isOpen ? "mr-2" : "mx-auto"
                  )} />
                  <span className={cn(
                    "transition-all duration-300 whitespace-nowrap",
                    isOpen ? "opacity-100 max-w-full" : "opacity-0 w-0 overflow-hidden"
                  )}>Sign out</span>
                </Button>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </>
  )
}
