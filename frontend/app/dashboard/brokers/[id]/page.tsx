'use client'

import { useRouter, useParams } from 'next/navigation'
import { ArrowLeft, Edit } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { useBroker } from '@/hooks/useBrokers'

export default function BrokerDetailsPage() {
    const params = useParams()
    const id = params?.id as string
    const router = useRouter()
    const { data: broker, isLoading } = useBroker(id)

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-full p-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
            </div>
        )
    }

    if (!broker) {
        return (
            <div className="p-8 text-center text-gray-500">
                Broker not found
            </div>
        )
    }

    return (
        <ProtectedRoute>
            <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
                <div className="flex items-center gap-4 mb-6">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => router.back()}
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div className="flex-1">
                        <h2 className="text-3xl font-bold tracking-tight text-gray-900">{broker.name}</h2>
                        <p className="text-sm text-gray-500 font-mono">{broker.brokerCode}</p>
                    </div>
                    <Button
                        onClick={() => router.push(`/dashboard/brokers/${broker.id}/edit`)}
                        className="bg-green-600 hover:bg-green-700 text-white"
                    >
                        <Edit className="mr-2 h-4 w-4" /> Edit
                    </Button>
                </div>

                {/* Minimal debug view to avoid complex UI causing React 438 in production */}
                <div className="bg-white rounded-lg border p-4">
                    <h3 className="text-lg font-semibold mb-2">Broker data (debug view)</h3>
                    <pre className="text-xs bg-gray-50 rounded p-3 overflow-auto max-h-[60vh]">
                        {JSON.stringify(broker, null, 2)}
                    </pre>
                </div>
            </div>
        </ProtectedRoute>
    )
}
