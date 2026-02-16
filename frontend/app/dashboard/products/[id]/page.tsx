'use client'

import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'

// Temporary stub page to satisfy build tooling that expects this route.
// You can replace this with the real Product Details page implementation later.

export default function ProductDetailsStubPage() {
  const params = useParams()
  const router = useRouter()
  const id = params?.id as string

  return (
    <div className="factory-section">
      <div className="factory-page-container">
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              onClick={() => router.back()}
              className="border-gray-300 text-gray-700 hover:bg-gray-50"
            >
              Back
            </Button>
            <h1 className="factory-heading">Product Details</h1>
          </div>
          <p className="factory-text-secondary">
            This is a placeholder page for product ID: <span className="font-mono">{id}</span>.
            Replace this stub with the real product detail view when ready.
          </p>
        </div>
      </div>
    </div>
  )
}


