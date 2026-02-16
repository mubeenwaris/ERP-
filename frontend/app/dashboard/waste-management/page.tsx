'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
    Plus,
    Search,
    MoreVertical,
    Trash2,
    Factory
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useWasteManagement, WasteType } from '@/hooks/useWasteManagement'
import { format } from 'date-fns'
import { ensureArray } from './lib/normalize'

export default function WasteManagementPage() {
    const router = useRouter()
    const searchParams = useSearchParams()

    // State for filters
    const [search, setSearch] = useState('')
    const [typeFilter, setTypeFilter] = useState<string>('all')
    const [plantFilter, setPlantFilter] = useState<string>('all')
    const [groupBy, setGroupBy] = useState<string>(searchParams.get('groupBy') || 'none')
    const [currentPage, setCurrentPage] = useState(1)

    // Sync grouping with URL parameter
    useEffect(() => {
        const urlGroup = searchParams.get('groupBy')
        if (urlGroup) {
            setGroupBy(urlGroup)
        } else {
            setGroupBy('none')
        }
    }, [searchParams])


    const { data: wasteData, isLoading } = useWasteManagement({
        page: currentPage,
        search,
        wasteType: typeFilter !== 'all' ? typeFilter as WasteType : undefined,
        plantId: plantFilter !== 'all' ? plantFilter : undefined,
    })

    const wasteRecords = useMemo(() => ensureArray(wasteData), [wasteData])

    const meta = useMemo(() => {
        if (!wasteData || Array.isArray(wasteData)) return null
        return (wasteData as any).meta || null
    }, [wasteData])

    const handleTypeChange = (type: string) => {
        setTypeFilter(type)
        setCurrentPage(1)
    }

    const handleGroupByChange = (val: string) => {
        setGroupBy(val)
        const params = new URLSearchParams(searchParams.toString())
        if (val === 'none') params.delete('groupBy')
        else params.set('groupBy', val)
        router.push(`/dashboard/waste-management?${params.toString()}`)
    }

    const getWasteTypeBadge = (type: WasteType) => {
        const styles: Record<WasteType, { className: string; label: string }> = {
            PRODUCTION: { className: 'bg-red-100 text-red-700 border-red-200', label: 'Production' },
            QUALITY_REJECT: { className: 'bg-orange-100 text-orange-700 border-orange-200', label: 'Quality Reject' },
            EXPIRY: { className: 'bg-yellow-100 text-yellow-700 border-yellow-200', label: 'Expiry' },
            DAMAGE: { className: 'bg-purple-100 text-purple-700 border-purple-200', label: 'Damage' },
            SPOILAGE: { className: 'bg-pink-100 text-pink-700 border-pink-200', label: 'Spoilage' },
            OTHER: { className: 'bg-gray-100 text-gray-700 border-gray-200', label: 'Other' },
        }
        const style = styles[type] || styles.OTHER

        return (
            <Badge className={`font-medium ${style.className}`}>
                {style.label}
            </Badge>
        )
    }

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight text-gray-900">Waste Management</h2>
                    <p className="text-gray-500">Record and monitor factory waste and scrap.</p>
                </div>
                <Button
                    onClick={() => router.push('/dashboard/waste-management/create')}
                    className="bg-green-600 hover:bg-green-700 text-white"
                >
                    <Plus className="mr-2 h-4 w-4" /> Record Waste
                </Button>
            </div>

            <Card className="bg-white border-gray-200 shadow-sm">
                <CardHeader>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <CardTitle className="text-lg font-semibold flex items-center gap-2">
                            <Trash2 className="h-5 w-5 text-gray-500" />
                            {groupBy === 'TYPE' ? 'Waste Records by Type' : 'All Waste Records'}
                        </CardTitle>
                        <div className="flex items-center gap-2">
                            <div className="relative w-full md:w-64">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
                                <Input
                                    placeholder="Search records..."
                                    className="pl-8 bg-gray-50 border-gray-200"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 mt-4 py-2 border-t border-gray-100">
                        <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-gray-500">Filter Type:</span>
                            <Select value={typeFilter} onValueChange={handleTypeChange}>
                                <SelectTrigger className="w-[140px] bg-white border-gray-200">
                                    <SelectValue placeholder="All Types" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Types</SelectItem>
                                    <SelectItem value="PRODUCTION">Production</SelectItem>
                                    <SelectItem value="QUALITY_REJECT">Quality Reject</SelectItem>
                                    <SelectItem value="EXPIRY">Expiry</SelectItem>
                                    <SelectItem value="DAMAGE">Damage</SelectItem>
                                    <SelectItem value="SPOILAGE">Spoilage</SelectItem>
                                    <SelectItem value="OTHER">Other</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>


                        <div className="flex items-center gap-2 ml-auto">
                            <span className="text-sm font-medium text-gray-500">Group By:</span>
                            <Select value={groupBy} onValueChange={handleGroupByChange}>
                                <SelectTrigger className="w-[140px] bg-white border-gray-200">
                                    <SelectValue placeholder="No Grouping" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">No Grouping</SelectItem>
                                    <SelectItem value="TYPE">Waste Type</SelectItem>
                                    <SelectItem value="PLANT">Plant</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="rounded-md border border-gray-200 overflow-hidden">
                        <Table>
                            <TableHeader className="bg-gray-50">
                                <TableRow>
                                    <TableHead className="font-semibold text-gray-900">Record #</TableHead>
                                    <TableHead className="font-semibold text-gray-900">Type</TableHead>
                                    <TableHead className="font-semibold text-gray-900">Product</TableHead>
                                    <TableHead className="font-semibold text-gray-900 text-right">Quantity</TableHead>
                                    <TableHead className="font-semibold text-gray-900">Plant</TableHead>
                                    <TableHead className="font-semibold text-gray-900">Reason</TableHead>
                                    <TableHead className="font-semibold text-gray-900">Date</TableHead>
                                    <TableHead className="text-right font-semibold text-gray-900">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading ? (
                                    <TableRow>
                                        <TableCell colSpan={8} className="h-24 text-center">
                                            <div className="flex items-center justify-center gap-2">
                                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-green-600 border-t-transparent"></div>
                                                <span>Loading records...</span>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ) : (Array.isArray(wasteRecords) && wasteRecords.length === 0) ? (
                                    <TableRow>
                                        <TableCell colSpan={8} className="h-24 text-center text-gray-500">
                                            No waste records found.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    Array.isArray(wasteRecords) && wasteRecords.map((record: any) => (
                                        <TableRow key={record.id} className="hover:bg-gray-50 transition-colors">
                                            <TableCell className="font-medium text-green-700">
                                                {record.wasteNumber || record.recordNumber}
                                            </TableCell>
                                            <TableCell>
                                                {getWasteTypeBadge(record.wasteType || record.type)}
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                {record.productName || 'N/A'}
                                                {record.productCode && (
                                                    <span className="text-gray-500 text-xs ml-1">({record.productCode})</span>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right font-semibold">
                                                {record.quantity}
                                                {record.cost != null && !isNaN(Number(record.cost)) && (
                                                    <span className="text-gray-500 text-xs ml-1">(${Number(record.cost).toFixed(2)})</span>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-gray-600">
                                                {record.plantName ? (
                                                    <div className="flex items-center gap-1">
                                                        <Factory className="h-3 w-3" />
                                                        {record.plantName}
                                                    </div>
                                                ) : (
                                                    <span className="text-gray-400">N/A</span>
                                                )}
                                            </TableCell>
                                            <TableCell className="max-w-[150px] truncate text-gray-600 italic">
                                                "{record.reason}"
                                            </TableCell>
                                            <TableCell className="text-gray-500 text-sm">
                                                {record.createdAt ? format(new Date(record.createdAt), 'MMM dd, yyyy') : '-'}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" className="h-8 w-8 p-0">
                                                            <MoreVertical className="h-4 w-4 text-gray-500" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="bg-white border-gray-200">
                                                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                        <DropdownMenuItem
                                                            onClick={() => router.push(`/dashboard/waste-management/${record.id}`)}
                                                            className="cursor-pointer"
                                                        >
                                                            View Details
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem
                                                            onClick={() => router.push(`/dashboard/waste-management/${record.id}?edit=true`)}
                                                            className="cursor-pointer"
                                                        >
                                                            Edit
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem className="cursor-pointer text-red-600 focus:text-red-700 focus:bg-red-50">
                                                            Delete
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>

                    {meta && meta.totalPages > 1 && (
                        <div className="flex items-center justify-end space-x-2 py-4">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                disabled={currentPage === 1}
                                className="border-gray-200"
                            >
                                Previous
                            </Button>
                            <div className="text-sm font-medium text-gray-500">
                                Page {currentPage} of {meta.totalPages}
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setCurrentPage(prev => Math.min(meta.totalPages, prev + 1))}
                                disabled={currentPage === meta.totalPages}
                                className="border-gray-200"
                            >
                                Next
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
