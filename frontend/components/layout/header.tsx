'use client'

import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Bell, User, Menu, Factory, Warehouse, Calculator } from 'lucide-react'
import { useSidebar } from '@/contexts/sidebar-context'
import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { CalculatorModal } from '@/components/modals/CalculatorModal'

export function Header() {
  const { data: session } = useSession()
  const { toggleSidebar } = useSidebar()
  const router = useRouter()
  const [showCalculator, setShowCalculator] = useState(false)
  const [authBypass, setAuthBypass] = useState(false)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setAuthBypass(localStorage.getItem('authBypass') === 'true')
    }
  }, [])

  return (
    <>
    <div className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 border-b border-gray-200 bg-white backdrop-blur-xl px-4 shadow-sm sm:gap-x-6 sm:px-6 lg:px-8">
      <div className="flex flex-1 gap-x-4 self-stretch lg:gap-x-6">
        <div className="flex items-center gap-x-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            className="text-gray-600 hover:text-green-600 hover:bg-gray-100 transition-all duration-300"
          >
            <Menu className="h-5 w-5" />
            <span className="sr-only">Toggle sidebar</span>
          </Button>
        </div>
        <div className="flex flex-1"></div>
          <div className="flex items-center gap-x-3 lg:gap-x-4">
            <Button 
              onClick={() => router.push('/dashboard/factory/warehouses')}
              className="bg-green-600 hover:bg-green-700 text-white border border-green-600 flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 font-semibold"
              title="Manage Warehouses"
            >
              <Warehouse className="h-5 w-5" />
              <span className="hidden sm:inline">Warehouses</span>
            </Button>
            <Button
              onClick={() => setShowCalculator(true)}
              className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold border border-green-600 text-green-700 bg-green-50 hover:bg-green-100 transition-all duration-300"
              title="Quick Calculator"
            >
              <Calculator className="h-5 w-5" strokeWidth={1.8} />
              
            </Button>
          <Button variant="ghost" size="icon" className="text-gray-600 hover:text-green-600 hover:bg-gray-100 transition-all duration-300">
            <Bell className="h-5 w-5" />
            <span className="sr-only">View notifications</span>
          </Button>

          <div className="hidden lg:block lg:h-6 lg:w-px lg:bg-gray-300" />

          <div className="flex items-center gap-x-2">
            <div className="flex items-center gap-x-2">
              <User className="h-5 w-5 text-green-600" />
              <span className="text-sm font-medium text-gray-900">
                {authBypass ? 'Demo User' : (session?.user?.name || 'User')}
              </span>
              <span className="text-xs text-gray-500">
                ({authBypass ? 'Admin' : (session?.user?.role || 'User')})
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
      <CalculatorModal open={showCalculator} onClose={() => setShowCalculator(false)} />
    </>
  )
}
