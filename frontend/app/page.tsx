'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'

export default function Home() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [authBypass, setAuthBypass] = useState(false)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setAuthBypass(localStorage.getItem('authBypass') === 'true')
    }
  }, [])

  useEffect(() => {
    // TEMPORARY: If bypassing, go straight to dashboard
    if (authBypass) {
      router.push('/dashboard')
      return
    }

    if (status === 'loading') return // Still loading

    if (session) {
      router.push('/dashboard')
    } else {
      router.push('/auth/login')
    }
  }, [session, status, router, authBypass])

  // Show loading state while determining redirect
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
    </div>
  )
}
