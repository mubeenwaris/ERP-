'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { Sidebar } from '@/components/super-admin/sidebar'
import { Header } from '@/components/super-admin/header'
import { SidebarProvider } from '@/contexts/sidebar-context'

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Check if user is authenticated
    const token = localStorage.getItem('superAdminToken')
    const user = localStorage.getItem('superAdminUser')

    if (!token || !user) {
      router.push('/super-admin/auth/login')
      return
    }

    setIsLoading(false)
  }, [router])

  // Don't check auth on login page or root page (root page handles its own redirect)
  if (pathname === '/super-admin/auth/login' || pathname === '/super-admin') {
    return <>{children}</>
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-black">
        <div className="relative">
          <div className="animate-spin rounded-full h-32 w-32 border-4 border-transparent border-t-green-400 border-r-blue-400"></div>
          <div className="absolute inset-0 rounded-full h-32 w-32 border-4 border-transparent border-b-purple-400 border-l-red-400 animate-spin" style={{animationDirection: 'reverse', animationDuration: '1.5s'}}></div>
        </div>
      </div>
    )
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black">
        <Sidebar />
        <div className="lg:pl-64 transition-all duration-300">
          <Header />
          <main className="py-6 relative">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              {children}
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  )
}

