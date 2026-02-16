'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { useBoms, type BomFilters, type Bom, useDeleteBom } from '@/hooks/useBom'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { Search, RefreshCw, X, Loader2, FileText, Plus, Trash2, Edit, Eye } from 'lucide-react'
import { useDebounce } from '@/hooks/useDebounce'
import { format } from 'date-fns'
import Link from 'next/link'
import { useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog'

export default function BomPage() {
    const router = useRouter()
    const queryClient = useQueryClient()
    const searchParams = useSearchParams()

    // Read initial status from URL
    const initialStatus = searchParams.get('status') || 'all'

    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState<string>(initialStatus)
    const [currentPage, setCurrentPage] = useState(1)
    const [isRefreshing, setIsRefreshing] = useState(false)
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
    const [bomToDelete, setBomToDelete] = useState<string | null>(null)

    // Watch for URL parameter changes and update status filter
    // Sync status filter with URL parameter
    useEffect(() => {
        const urlStatus = searchParams.get('status')
        if (urlStatus && urlStatus !== statusFilter) {
            setStatusFilter(urlStatus)
            setCurrentPage(1) // Reset to first page when status changes via URL
        } else if (!urlStatus && statusFilter !== 'all') {
            setStatusFilter('all')
            setCurrentPage(1) // Reset to first page when status is cleared from URL
        }
    }, [searchParams])

    const debouncedSearch = useDebounce(search, 300)

    // Build filters
    const filters: BomFilters = {
        page: currentPage,
        limit: 20,
        search: debouncedSearch || undefined,
        status: statusFilter !== 'all' ? (statusFilter as any) : undefined,
    }

    // Fetch BOMs
    const { data: bomsData, isLoading } = useBoms(filters)
    const boms = useMemo(() => {
        if (!bomsData) return []
        // Deep probe for data array
        const rawData = (bomsData as any).data ?? bomsData
        if (!Array.isArray(rawData) && typeof rawData === 'object' && rawData !== null) {
            const arrayKey = Object.keys(rawData).find(key => Array.isArray((rawData as any)[key]))
            if (arrayKey) return (rawData as any)[arrayKey]
        }
        return Array.isArray(rawData) ? rawData : []
    }, [bomsData])

    const totalPages = useMemo(() => {
        if (!bomsData || Array.isArray(bomsData)) return 1
        return (bomsData as any).meta?.totalPages || 1
    }, [bomsData])

    const deleteMutation = useDeleteBom()

    const handleRefresh = async () => {
        setIsRefreshing(true)
        await queryClient.invalidateQueries({ queryKey: ['boms'] })
        setTimeout(() => setIsRefreshing(false), 1000)
    }

    const clearFilters = () => {
        setSearch('')
        setStatusFilter('all')
        setCurrentPage(1)
    }

    const handleStatusChange = (status: string) => {
        setStatusFilter(status)
        setCurrentPage(1) // Reset to first page on status change
        if (status === 'all') {
            router.push('/dashboard/bom')
        } else {
            router.push(`/dashboard/bom?status=${status}`)
        }
    }

    const handleDeleteClick = (id: string) => {
        setBomToDelete(id)
        setDeleteDialogOpen(true)
    }

    const handleDeleteConfirm = async () => {
        if (!bomToDelete) return

        try {
            await deleteMutation.mutateAsync(bomToDelete)
            toast.success('BOM deleted successfully')
            setDeleteDialogOpen(false)
            setBomToDelete(null)
        } catch (error) {
            toast.error('Failed to delete BOM')
        }
    }

    const getStatusBadge = (status: string) => {
        const styles: Record<string, { className: string; label: string }> = {
            DRAFT: { className: 'bg-gray-100 text-gray-700 border-gray-200', label: 'Draft' },
            ACTIVE: { className: 'bg-green-100 text-green-700 border-green-200', label: 'Active' },
            ARCHIVED: { className: 'bg-orange-100 text-orange-700 border-orange-200', label: 'Obsolete' },
        }
        const style = styles[status] || styles.DRAFT

        return (
            <Badge variant="outline" className={`${style.className}`}>
                {style.label}
            </Badge>
        )
    }

    if (isLoading) {
        return (
            <ProtectedRoute requiredPermission="bom.view">
                <div className="factory-section">
                    <div className="factory-page-container">
                        <div className="flex items-center justify-center h-64">
                            <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                        </div>
                    </div>
                </div>
            </ProtectedRoute>
        )
    }

    return (
        <ProtectedRoute requiredPermission="bom.view">
            <div className="factory-section">
                <div className="factory-page-container">
                    <div className="space-y-6">
                        {/* Header */}
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                                    <FileText className="h-8 w-8 text-green-600" />
                                    Bill of Materials
                                </h1>
                                <p className="text-gray-600 mt-1">
                                    Manage product assembly specifications and components
                                </p>
                            </div>
                            <Link href="/dashboard/bom/create">
                                <Button className="bg-green-600 hover:bg-green-700 text-white shadow-sm">
                                    <Plus className="h-4 w-4 mr-2" />
                                    Create BOM
                                </Button>
                            </Link>
                        </div>

                        {/* Filters */}
                        <Card className="bg-white border border-gray-200 shadow-sm">
                            <CardContent className="pt-6">
                                <div className="flex flex-col lg:flex-row gap-4">
                                    <div className="flex-1">
                                        <div className="relative">
                                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                                            <Input
                                                placeholder="Search BOM code, name, product..."
                                                value={search}
                                                onChange={(e) => setSearch(e.target.value)}
                                                className="pl-10 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
                                            />
                                        </div>
                                    </div>
                                    <Select value={statusFilter} onValueChange={handleStatusChange}>
                                        <SelectTrigger className="w-full lg:w-40 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500">
                                            <SelectValue placeholder="Status" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Status</SelectItem>
                                            <SelectItem value="DRAFT">Draft</SelectItem>
                                            <SelectItem value="ACTIVE">Active</SelectItem>
                                            <SelectItem value="ARCHIVED">Archived</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <div className="flex gap-2">
                                        <Button
                                            variant="outline"
                                            onClick={handleRefresh}
                                            disabled={isRefreshing}
                                            className="h-11 border-gray-300 text-gray-700 hover:bg-gray-50"
                                        >
                                            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                                            Refresh
                                        </Button>
                                        {(search || statusFilter !== 'all') && (
                                            <Button
                                                variant="outline"
                                                onClick={clearFilters}
                                                className="h-11 border-gray-300 text-gray-700 hover:bg-gray-50"
                                            >
                                                <X className="h-4 w-4 mr-2" />
                                                Clear
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Results */}
                        <Card className="bg-white border border-gray-200 shadow-sm">
                            <CardHeader>
                                <CardTitle className="text-gray-900">BOMs</CardTitle>
                                <CardDescription>
                                    Showing {boms.length} BOM{boms.length !== 1 ? 's' : ''}
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {boms.length > 0 ? (
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="border-gray-200 bg-gray-50">
                                                <TableHead className="text-gray-700 font-semibold">BOM Code</TableHead>
                                                <TableHead className="text-gray-700 font-semibold">Name</TableHead>
                                                <TableHead className="text-gray-700 font-semibold">Product</TableHead>
                                                <TableHead className="text-gray-700 font-semibold">Version</TableHead>
                                                <TableHead className="text-gray-700 font-semibold">Components</TableHead>
                                                <TableHead className="text-gray-700 font-semibold">Status</TableHead>
                                                <TableHead className="text-gray-700 font-semibold">Updated</TableHead>
                                                <TableHead className="text-gray-700 font-semibold text-right">Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {Array.isArray(boms) && boms.map((bom: Bom) => (
                                                <TableRow
                                                    key={bom.id}
                                                    className="border-gray-200 hover:bg-gray-50"
                                                >
                                                    <TableCell className="font-mono font-medium text-gray-900">{bom.code}</TableCell>
                                                    <TableCell className="font-medium text-gray-900">{bom.name}</TableCell>
                                                    <TableCell className="text-gray-600">
                                                        <div>{bom.productName}</div>
                                                        <div className="text-xs text-gray-500">{bom.productCode}</div>
                                                    </TableCell>
                                                    <TableCell className="text-gray-600">{bom.version}</TableCell>
                                                    <TableCell className="text-gray-600">{bom.totalComponents || 0}</TableCell>
                                                    <TableCell>{getStatusBadge(bom.status)}</TableCell>
                                                    <TableCell className="text-gray-600">
                                                        {format(new Date(bom.updatedAt), 'MMM dd, yyyy')}
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <div className="flex items-center justify-end gap-2">
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() => router.push(`/dashboard/bom/${bom.id}`)}
                                                                className="text-gray-600 hover:text-green-600"
                                                            >
                                                                <Eye className="h-4 w-4" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() => handleDeleteClick(bom.id)}
                                                                className="text-gray-600 hover:text-red-600"
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                ) : (
                                    <div className="text-center py-12">
                                        <FileText className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                                        <p className="text-gray-600 font-medium">No BOMs found</p>
                                        <p className="text-sm text-gray-500 mt-2">
                                            {search || statusFilter !== 'all'
                                                ? 'Try adjusting your filters'
                                                : 'Create a new BOM to get started'}
                                        </p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="flex items-center justify-between">
                                <p className="text-sm text-gray-600">
                                    Page {currentPage} of {totalPages}
                                </p>
                                <div className="flex gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                        disabled={currentPage === 1}
                                        className="border-gray-300 text-gray-700 hover:bg-gray-50"
                                    >
                                        Previous
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                        disabled={currentPage === totalPages}
                                        className="border-gray-300 text-gray-700 hover:bg-gray-50"
                                    >
                                        Next
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete BOM</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete this BOM? This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDeleteConfirm}
                            className="bg-red-600 hover:bg-red-700"
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </ProtectedRoute>
    )
}
