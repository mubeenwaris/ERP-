'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
    ArrowLeft, TrendingUp, DollarSign, Target,
    BarChart3, Calendar as CalendarIcon, Download,
    Users, PieChart, ArrowUpRight, ArrowDownRight
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { useBrokerPerformance, useBrokers } from '@/hooks/useBrokers'
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select'
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table'
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend
} from 'recharts'

import { useSearchParams } from 'next/navigation'

export default function BrokerPerformancePage() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const queryBrokerId = searchParams.get('brokerId')

    const [selectedBrokerId, setSelectedBrokerId] = useState<string>(queryBrokerId || 'all')
    const [dateRange, setDateRange] = useState({
        start: format(startOfMonth(subMonths(new Date(), 1)), 'yyyy-MM-dd'),
        end: format(endOfMonth(new Date()), 'yyyy-MM-dd')
    })

    const { data: brokers } = useBrokers({ status: 'ACTIVE' })

    // In a real app, if "all" is selected, we might fetch aggregate stats
    // For now, we'll focus on individual broker performance
    const { data: performance, isLoading } = useBrokerPerformance(
        selectedBrokerId,
        dateRange.start,
        dateRange.end
    )

    const stats = [
        {
            title: 'Total Sales',
            value: performance ? `$${performance.totalSales.toLocaleString()}` : '$0',
            description: performance ? `${performance.salesCount} orders` : '0 orders',
            icon: BarChart3,
            color: 'text-blue-600',
            bg: 'bg-blue-50'
        },
        {
            title: 'Total Commission',
            value: performance ? `$${performance.totalCommission.toLocaleString()}` : '$0',
            description: `${performance?.paidCommission.toLocaleString() || 0} paid`,
            icon: DollarSign,
            color: 'text-green-600',
            bg: 'bg-green-50'
        },
        {
            title: 'Achievement',
            value: performance ? `${performance.achievement.toFixed(1)}%` : '0%',
            description: performance ? `Target: $${performance.salesTarget.toLocaleString()}` : 'Target: $0',
            icon: Target,
            color: 'text-purple-600',
            bg: 'bg-purple-50'
        },
        {
            title: 'Pending Payout',
            value: performance ? `$${performance.pendingCommission.toLocaleString()}` : '$0',
            description: 'Awaiting approval/payment',
            icon: PieChart,
            color: 'text-orange-600',
            bg: 'bg-orange-50'
        }
    ]

    const handleExport = () => {
        if (!performance || !performance.sales || performance.sales.length === 0) {
            return
        }

        const headers = ['Date', 'Customer', 'Sale #', 'Amount', 'Commission']
        const rows = performance.sales.map((sale: any) => {
            const commission = sale.brokerCommissions && sale.brokerCommissions.length > 0
                ? Number(sale.brokerCommissions[0].commissionAmount)
                : (Number(sale.totalAmount) * ((performance.broker?.commissionRate || 0) / 100))

            return [
                format(new Date(sale.saleDate || new Date()), 'yyyy-MM-dd'),
                `"${(sale.customer?.name || 'Walk-in').replace(/"/g, '""')}"`,
                sale.saleNumber || sale.id,
                Number(sale.totalAmount).toFixed(2),
                commission.toFixed(2)
            ].join(',')
        })

        const csvContent = [headers.join(','), ...rows].join('\n')
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')

        const filename = `Broker_Performance_${(performance.broker?.name || 'Report').replace(/\s+/g, '_')}_${format(new Date(), 'yyyyMMdd')}.csv`

        link.setAttribute('href', url)
        link.setAttribute('download', filename)
        link.style.visibility = 'hidden'
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
    }

    return (
        <ProtectedRoute>
            <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => router.back()}
                        >
                            <ArrowLeft className="h-4 w-4" />
                        </Button>
                        <div>
                            <h2 className="text-3xl font-bold tracking-tight text-gray-900">Broker Performance</h2>
                            <p className="text-gray-500">Analyze sales trends and commission earnings.</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <Select value={selectedBrokerId} onValueChange={(val) => {
                            setSelectedBrokerId(val)
                            if (val !== 'all') {
                                // Add logic if needed
                            }
                        }}>
                            <SelectTrigger className="w-[200px]">
                                <SelectValue placeholder="Select Broker" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Brokers (Summary)</SelectItem>
                                {brokers?.map((b: any) => (
                                    <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Button
                            variant="outline"
                            onClick={handleExport}
                            disabled={!performance?.sales || performance.sales.length === 0}
                        >
                            <Download className="mr-2 h-4 w-4" /> Export Report
                        </Button>
                    </div>
                </div>

                {isLoading ? (
                    <div className="flex justify-center p-12">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
                    </div>
                ) : !performance && selectedBrokerId !== 'all' ? (
                    <Card className="p-12 text-center text-gray-500">
                        Select a broker to view detailed performance metrics.
                    </Card>
                ) : (
                    <>
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                            {stats.map((stat, i) => (
                                <Card key={i}>
                                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                        <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                                        <div className={`p-2 rounded-full ${stat.bg}`}>
                                            <stat.icon className={`h-4 w-4 ${stat.color}`} />
                                        </div>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-2xl font-bold">{stat.value}</div>
                                        <p className="text-xs text-muted-foreground mt-1">
                                            {stat.description}
                                        </p>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>

                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                            <Card className="col-span-4">
                                <CardHeader>
                                    <CardTitle>Sales Over Time</CardTitle>
                                    <CardDescription>
                                        Monthly sales performance compared to previous periods.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="h-[350px] pt-4">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart
                                            data={performance?.sales?.map((s: any) => ({
                                                date: format(new Date(s.saleDate), 'MMM dd'),
                                                amount: Number(s.totalAmount)
                                            })).reverse() || []}
                                            margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                                        >
                                            <defs>
                                                <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#16a34a" stopOpacity={0.1} />
                                                    <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                                            <XAxis
                                                dataKey="date"
                                                axisLine={false}
                                                tickLine={false}
                                                tick={{ fontSize: 12, fill: '#888' }}
                                            />
                                            <YAxis
                                                axisLine={false}
                                                tickLine={false}
                                                tick={{ fontSize: 12, fill: '#888' }}
                                                tickFormatter={(value) => `$${value.toLocaleString()}`}
                                            />
                                            <Tooltip
                                                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                                formatter={(value: any) => [`$${value.toLocaleString()}`, 'Sales']}
                                            />
                                            <Area
                                                type="monotone"
                                                dataKey="amount"
                                                stroke="#16a34a"
                                                strokeWidth={2}
                                                fillOpacity={1}
                                                fill="url(#colorAmount)"
                                            />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </CardContent>
                            </Card>

                            <Card className="col-span-3">
                                <CardHeader>
                                    <CardTitle>Top Customers</CardTitle>
                                    <CardDescription>
                                        Revenue generated by customer.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-6">
                                        {performance?.sales?.slice(0, 5).map((sale: any, i: number) => (
                                            <div key={i} className="flex items-center">
                                                <div className="space-y-1">
                                                    <p className="text-sm font-medium leading-none">
                                                        {sale.customer?.name || 'Walk-in Customer'}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {sale.saleNumber}
                                                    </p>
                                                </div>
                                                <div className="ml-auto font-medium">
                                                    +${Number(sale.totalAmount).toLocaleString()}
                                                </div>
                                            </div>
                                        ))}
                                        {(!performance?.sales || performance.sales.length === 0) && (
                                            <div className="text-center py-8 text-gray-500">No sales data found</div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        <Card>
                            <CardHeader>
                                <CardTitle>Recent Commissions</CardTitle>
                                <CardDescription>Latest earnings for the selected period.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Date</TableHead>
                                            <TableHead>Customer</TableHead>
                                            <TableHead>Sale #</TableHead>
                                            <TableHead>Amount</TableHead>
                                            <TableHead className="text-right">Commission</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {performance?.sales?.map((sale: any) => (
                                            <TableRow key={sale.id}>
                                                <TableCell>{format(new Date(sale.saleDate || new Date()), 'dd MMM yyyy')}</TableCell>
                                                <TableCell>{sale.customer?.name || 'Walk-in'}</TableCell>
                                                <TableCell>{sale.saleNumber}</TableCell>
                                                <TableCell>${Number(sale.totalAmount).toLocaleString()}</TableCell>
                                                <TableCell className="text-right font-medium text-green-600">
                                                    ${sale.brokerCommissions?.length > 0
                                                        ? Number(sale.brokerCommissions[0].commissionAmount).toFixed(2)
                                                        : (Number(sale.totalAmount) * (performance.broker.commissionRate / 100)).toFixed(2)}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        {(!performance?.sales || performance.sales.length === 0) && (
                                            <TableRow>
                                                <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                                                    No recent activity
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    </>
                )}
            </div>
        </ProtectedRoute>
    )
}
