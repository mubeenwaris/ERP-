'use client'

import React, { Component, ErrorInfo, ReactNode } from 'react'
import { AlertTriangle, Home, RotateCcw } from 'lucide-react'
import { Button } from './ui/button'

interface Props {
    children?: ReactNode
}

interface State {
    hasError: boolean
    error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
    public state: State = {
        hasError: false,
        error: null,
    }

    public static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error }
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('Uncaught error:', error, errorInfo)
    }

    public render() {
        if (this.state.hasError) {
            return (
                <div className="flex flex-col items-center justify-center min-h-[400px] p-6 text-center bg-white rounded-xl border border-red-100 shadow-sm m-4">
                    <div className="p-4 bg-red-50 rounded-full mb-6">
                        <AlertTriangle className="h-12 w-12 text-red-600" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Something went wrong</h2>
                    <p className="text-gray-600 mb-8 max-w-md mx-auto">
                        The application encountered an unexpected error. This has been logged and we're looking into it.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-4">
                        <Button
                            onClick={() => window.location.reload()}
                            className="bg-red-600 hover:bg-red-700 text-white"
                        >
                            <RotateCcw className="mr-2 h-4 w-4" />
                            Reload Page
                        </Button>
                        <Button
                            variant="outline"
                            onClick={() => (window.location.href = '/dashboard')}
                            className="border-gray-200"
                        >
                            <Home className="mr-2 h-4 w-4" />
                            Go to Dashboard
                        </Button>
                    </div>
                    {process.env.NODE_ENV === 'development' && (
                        <div className="mt-8 text-left w-full max-w-2xl overflow-auto p-4 bg-gray-50 rounded-lg border border-gray-200">
                            <p className="text-xs font-mono text-red-800 break-all">
                                {this.state.error?.toString()}
                            </p>
                        </div>
                    )}
                </div>
            )
        }

        return this.props.children
    }
}
