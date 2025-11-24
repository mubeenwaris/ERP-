'use client'

import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Bell, User, Menu, ShoppingCart, Calculator } from 'lucide-react'
import { useSidebar } from '@/contexts/sidebar-context'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { CalculatorModal } from '@/components/modals/CalculatorModal'

export function Header() {
  const { data: session } = useSession()
  const { toggleSidebar } = useSidebar()
  const router = useRouter()
  const [showCalculator, setShowCalculator] = useState(false)

  return (
    <>
    <div className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 border-b border-white/10 bg-black/20 backdrop-blur-xl px-4 shadow-2xl sm:gap-x-6 sm:px-6 lg:px-8">
      <div className="flex flex-1 gap-x-4 self-stretch lg:gap-x-6">
        <div className="flex items-center gap-x-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            className="text-gray-300 hover:text-green-400 hover:bg-white/10 transition-all duration-300"
          >
            <Menu className="h-5 w-5" />
            <span className="sr-only">Toggle sidebar</span>
          </Button>
        </div>
        <div className="flex flex-1"></div>
          <div className="flex items-center gap-x-3 lg:gap-x-4">
            <Button 
              onClick={() => router.push('/pos')}
              className="bg-green-500/20 hover:bg-green-500/30 text-green-400 border border-green-400/30 flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 font-semibold backdrop-blur-sm"
              title="Point of Sale"
            >
              <ShoppingCart className="h-5 w-5" />
              <span className="hidden sm:inline">POS</span>
            </Button>
            <Button
              onClick={() => setShowCalculator(true)}
              className="flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-semibold border border-green-400/30 text-green-200 bg-green-500/15 hover:bg-green-500/25 transition-all duration-300"
              title="Quick Calculator"
            >
              <Calculator className="h-5 w-5" strokeWidth={1.8} />
              
            </Button>
          <Button variant="ghost" size="icon" className="text-gray-300 hover:text-green-400 hover:bg-white/10 transition-all duration-300">
            <Bell className="h-5 w-5" />
            <span className="sr-only">View notifications</span>
          </Button>

          <div className="hidden lg:block lg:h-6 lg:w-px lg:bg-white/20" />

          <div className="flex items-center gap-x-2">
            <div className="flex items-center gap-x-2">
              <User className="h-5 w-5 text-green-400" />
              <span className="text-sm font-medium text-gray-200">
                {session?.user?.name}
              </span>
              <span className="text-xs text-gray-400">
                ({session?.user?.role})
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
