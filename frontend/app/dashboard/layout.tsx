'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Sidebar } from '@/components/layout/sidebar'
import { Header } from '@/components/layout/header'
import { SidebarProvider, useSidebar } from '@/contexts/sidebar-context'
import { Loader2 } from 'lucide-react'

function MainContent({ children }: { children: React.ReactNode }) {
  const { isOpen } = useSidebar()
  
  return (
    <div className={`transition-all duration-300 ease-in-out ${isOpen ? 'lg:pl-72' : 'lg:pl-16'}`}>
      <Header />
      <main className="py-6 relative bg-gray-50 min-h-screen">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>
    </div>
  )
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { data: session, status } = useSession()
  const router = useRouter()

  // TEMPORARY: Check for auth bypass flag - start with false to match server render
  const [authBypass, setAuthBypass] = useState(false)
  const [isClient, setIsClient] = useState(false)

  // Check localStorage after mount to avoid hydration mismatch
  useEffect(() => {
    setIsClient(true)
    const bypass = localStorage.getItem('authBypass') === 'true'
    setAuthBypass(bypass)
  }, [])

  useEffect(() => {
    // Skip auth check if bypassing
    if (authBypass) return
    
    if (status === 'loading') return // Still loading
    if (!session && isClient) {
      router.push('/auth/login')
    }
  }, [session, status, router, authBypass, isClient])

  // Show loading during initial client-side check
  if (!isClient) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="relative">
          <Loader2 className="h-12 w-12 animate-spin text-green-600" />
        </div>
      </div>
    )
  }

  // If bypassing, render immediately
  if (authBypass) {
    return (
      <SidebarProvider>
        <div className="min-h-screen bg-gray-50">
          <Sidebar />
          <MainContent>{children}</MainContent>
        </div>
      </SidebarProvider>
    )
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="relative">
          <Loader2 className="h-12 w-12 animate-spin text-green-600" />
        </div>
      </div>
    )
  }

  if (!session) {
    return null
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen bg-gray-50">
        <Sidebar />
        <MainContent>{children}</MainContent>
      </div>
    </SidebarProvider>
  )
}
