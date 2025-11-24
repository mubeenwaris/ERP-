'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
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
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { signOut } from 'next-auth/react'
import { useState, useEffect, useRef } from 'react'
import { useSidebar } from '@/contexts/sidebar-context'
import { useBranding } from '@/hooks/useBranding'

const STORAGE_KEY = 'sidebar-expanded-items'

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: BarChart3 },
  { 
    name: 'Sales', 
    href: '/dashboard/pos', 
    icon: CreditCard,
    hasSubmenu: true,
    submenu: [
      { name: 'Sales History', href: '/dashboard/pos/history', icon: Receipt },
      { name: 'Credit Sales', href: '/dashboard/pos/credit-sales', icon: CreditCard },
      { name: 'Daily Reports', href: '/dashboard/pos/daily-reports', icon: BarChart3 },
      { name: 'Reports', href: '/dashboard/pos/reports', icon: BarChart3 },
      { name: 'Cash in Hand', href: '/dashboard/cash-in-hand', icon: Wallet },
      { name: 'Sale Returns', href: '/dashboard/pos/returns', icon: RotateCcw },
      { name: 'Create Sale Return', href: '/dashboard/pos/returns/create', icon: Plus },
    ]
  },
  { 
    name: 'Customers', 
    href: '/dashboard/customers', 
    icon: Users,
    hasSubmenu: true,
    submenu: [
      { name: 'Customer List', href: '/dashboard/customers', icon: Users },
      { name: 'Customer Ledger', href: '/dashboard/customers/ledger', icon: FileText },
    ]
  },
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
    name: 'Suppliers', 
    href: '/dashboard/suppliers', 
    icon: Truck,
    badge: 'Dev',
    hasSubmenu: true,
    submenu: [
      { name: 'Supplier List', href: '/dashboard/suppliers', icon: Truck },
      { name: 'Supplier Ledger', href: '/dashboard/suppliers/ledger', icon: FileText },
    ]
  },
  { 
    name: 'Purchases', 
    href: '/dashboard/purchases', 
    icon: Package,
    hasSubmenu: true,
    badge: 'Dev',
    submenu: [
      { name: 'Dashboard', href: '/dashboard/purchases/dashboard', icon: LayoutDashboard },
      { name: 'Purchase Orders', href: '/dashboard/purchases', icon: PackageSearch },
      { name: 'Add Purchase', href: '/dashboard/purchases/add', icon: Plus },
      { name: 'Purchase History', href: '/dashboard/purchases/history', icon: History },
      { name: 'Purchase Returns', href: '/dashboard/purchases/returns', icon: RotateCcw },
      { name: 'Return List', href: '/dashboard/purchases/returns/list', icon: RotateCcw },
      { name: 'Purchase Reports', href: '/dashboard/purchases/reports', icon: BarChart3 },
    ]
  },
  { 
    name: 'Expenses', 
    href: '/dashboard/expenses', 
    icon: Receipt,
    hasSubmenu: true,
    badge: 'Dev',
    submenu: [
      { name: 'All Expenses', href: '/dashboard/expenses', icon: Receipt },
      { name: 'Add Expense', href: '/dashboard/expenses/add', icon: Plus },
      { name: 'Categories', href: '/dashboard/expenses/categories', icon: Tag },
      { name: 'Reports', href: '/dashboard/expenses/reports', icon: BarChart3 },
    ]
  },
  { name: 'Locations', href: '/dashboard/locations', icon: MapPin },
  { 
    name: 'Stock', 
    href: '/dashboard/stock', 
    icon: Warehouse,
    hasSubmenu: true,
    submenu: [
      { name: 'Current Stock', href: '/dashboard/stock', icon: Package },
      { name: 'Stock Balances', href: '/dashboard/stock/balances', icon: ClipboardList },
      { name: 'Stock Transactions', href: '/dashboard/stock/transactions', icon: ArrowLeftRight },
      { name: 'Stocktake', href: '/dashboard/stock/stocktake', icon: ClipboardList },
      { name: 'Reorder Alerts', href: '/dashboard/stock/reorder', icon: AlertTriangle },
    ]
  },
  { name: 'Audit Logs', href: '/dashboard/audit', icon: FileText },
  { name: 'Users', href: '/dashboard/users', icon: UserCog },
  { 
    name: 'Settings', 
    href: '/settings/account', 
    icon: Settings,
    hasSubmenu: true,
    submenu: [
      { name: 'Account Settings', href: '/settings/account', icon: Settings },
      { name: 'Invoice Settings', href: '/settings/invoice', icon: Receipt },
      { name: 'Roles & Permissions', href: '/dashboard/settings/roles', icon: Shield },
    ]
  },
]

export function Sidebar() {
  const pathname = usePathname()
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
    if (item.hasSubmenu) {
      return item.submenu.some((subItem: any) => pathname === subItem.href)
    }
    return pathname === item.href
  }

  const isSubItemActive = (subItem: any) => {
    return pathname === subItem.href
  }

  return (
    <>
      {/* Mobile sidebar overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={toggleSidebar}
        />
      )}
      
      {/* Sidebar */}
      <div className={cn(
        "fixed inset-y-0 z-50 flex flex-col transition-all duration-300 ease-in-out",
        isOpen ? "translate-x-0 w-64" : "-translate-x-full lg:translate-x-0 lg:w-16"
      )}>
        <div className={cn(
          "flex grow flex-col gap-y-2 overflow-y-auto bg-black/20 backdrop-blur-xl border-r border-white/10 shadow-2xl scrollbar-visible",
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
                  isOpen ? "h-24 w-24" : "h-12 w-12"
                )}>
                  <Image
                    src={branding?.logoUrl || '/images/Marketing-malindtech (1).png'}
                    alt={`${branding?.name || 'Malind Tech'} Logo`}
                    width={isOpen ? 112 : 48}
                    height={isOpen ? 112 : 48}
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
        <nav className="flex flex-1 flex-col">
          <ul role="list" className="flex flex-1 flex-col gap-y-7">
            <li>
              <ul role="list" className="space-y-1">
                {navigation.map((item) => {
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
                                ? 'bg-green-500/20 text-green-400 border border-green-400/30'
                                : 'text-gray-300 hover:text-green-400 hover:bg-white/10',
                              'group flex w-full items-center rounded-xl text-sm leading-6 font-semibold transition-all duration-300 backdrop-blur-sm overflow-hidden',
                              isOpen ? 'gap-x-2 p-3' : 'justify-center p-2'
                            )}
                          >
                            <item.icon
                              className={cn(
                                isActive ? 'text-green-400' : 'text-gray-400 group-hover:text-green-400',
                                'h-6 w-6 shrink-0 transition-colors duration-300',
                                !isOpen && 'mx-auto'
                              )}
                              aria-hidden="true"
                            />
                            <span className={cn(
                              "text-left transition-all duration-300 whitespace-nowrap min-w-0",
                              isOpen ? "opacity-100 flex-1 truncate" : "opacity-0 w-0 overflow-hidden"
                            )}>{item.name}</span>
                            {isOpen && item.badge && (
                              <Badge 
                                variant="secondary" 
                                title="This module is currently under development. Please avoid heavy use until the final release."
                                aria-label="Module under development"
                                className="text-[10px] leading-tight px-1.5 py-0.5 bg-yellow-500/20 text-yellow-400 border border-yellow-400/30 hover:bg-yellow-500/30 transition-all duration-300 shrink-0 font-medium whitespace-nowrap"
                              >
                                {item.badge}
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
                          {isExpanded && isOpen && (
                            <ul className="mt-1 space-y-1 ml-2">
                              {item.submenu.map((subItem: any) => {
                                const isSubActive = isSubItemActive(subItem)
                                return (
                                  <li key={subItem.name}>
                                    <Link
                                      href={subItem.href}
                                      className={cn(
                                        isSubActive
                                          ? 'bg-green-500/10 text-green-400 font-medium border-l-2 border-green-400'
                                          : 'text-gray-400 hover:text-green-400 hover:bg-white/5',
                                        'group flex items-center gap-x-3 rounded-lg px-3 py-2 text-sm transition-all duration-300'
                                      )}
                                    >
                                      <div className="w-1 h-1 bg-gray-400 rounded-full shrink-0" />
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
                              ? 'bg-green-500/20 text-green-400 border border-green-400/30'
                              : 'text-gray-300 hover:text-green-400 hover:bg-white/10',
                            'group flex rounded-xl text-sm leading-6 font-semibold transition-all duration-300 backdrop-blur-sm',
                            isOpen ? 'gap-x-3 p-3' : 'justify-center p-2'
                          )}
                          title={!isOpen ? item.name : undefined}
                        >
                          <item.icon
                            className={cn(
                              isActive ? 'text-green-400' : 'text-gray-400 group-hover:text-green-400',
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
            <li className="mt-auto pb-2">
              <Button
                variant="ghost"
                className={cn(
                  "w-full text-gray-300 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all duration-300",
                  isOpen ? "justify-start p-3" : "justify-center p-2"
                )}
                onClick={() => {
                  // Clear POS session data before logout
                  sessionStorage.removeItem('pos-selected-location');
                  sessionStorage.removeItem('pos-session-id');
                  sessionStorage.removeItem('pos-session-location');
                  sessionStorage.removeItem('pos-last-session');
                  // Then logout
                  signOut({ callbackUrl: '/auth/login' });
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
