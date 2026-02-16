'use client'

import { useState, use } from 'react'
import { useRouter } from 'next/navigation'
import {
    ArrowLeft, Edit, MapPin, Phone, Mail, FileText,
    Target, TrendingUp, Package, Percent, DollarSign, ExternalLink
} from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { useBroker, useBrokerPerformance } from '@/hooks/useBrokers'
import { format } from 'date-fns'
import { AssignProductsModal } from '@/components/brokers/AssignProductsModal'
import { AssignTerritoriesModal } from '@/components/brokers/AssignTerritoriesModal'

export default function BrokerDetailsPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params)
    const router = useRouter()
    const { data: broker, isLoading } = useBroker(id)
    const { data: performance } = useBrokerPerformance(id)
    const [activeTab, setActiveTab] = useState('overview')
    const [isProductsModalOpen, setIsProductsModalOpen] = useState(false)
    const [isTerritoriesModalOpen, setIsTerritoriesModalOpen] = useState(false)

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

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'ACTIVE':
                return <Badge className="bg-green-100 text-green-700 border-green-200">Active</Badge>
            case 'INACTIVE':
                return <Badge className="bg-gray-100 text-gray-700 border-gray-200">Inactive</Badge>
            case 'SUSPENDED':
                return <Badge className="bg-red-100 text-red-700 border-red-200">Suspended</Badge>
            default:
                return <Badge className="bg-gray-100 text-gray-700 border-gray-200">{status}</Badge>
        }
    }

    return (
        <ProtectedRoute>
            <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
                <div className="flex items-center gap-4">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => router.back()}
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div className="flex-1">
                        <h2 className="text-3xl font-bold tracking-tight text-gray-900">{broker.name}</h2>
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                            <span className="font-mono">{broker.brokerCode}</span>
                            <span>•</span>
                            {getStatusBadge(broker.status)}
                        </div>
                    </div>
                    <Button
                        onClick={() => router.push(`/dashboard/brokers/${broker.id}/edit`)}
                        className="bg-green-600 hover:bg-green-700 text-white"
                    >
                        <Edit className="mr-2 h-4 w-4" /> Edit
                    </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="md:col-span-2 space-y-6">
                        {/* Performance Matrix Card */}
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-lg">Performance Matrix</CardTitle>
                                <CardDescription>Sales vs Targets for the current period</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between text-sm">
                                        <div className="font-medium">Monthly Target Achievement</div>
                                        <div className="font-bold text-green-600">{performance?.achievement.toFixed(1) || 0}%</div>
                                    </div>
                                    <div className="w-full bg-gray-100 rounded-full h-4 overflow-hidden">
                                        <div
                                            className="bg-green-600 h-full transition-all duration-500"
                                            style={{ width: `${Math.min(performance?.achievement || 0, 100)}%` }}
                                        ></div>
                                    </div>
                                    <div className="flex justify-between text-xs text-gray-500">
                                        <span>Earned: ${performance?.totalSales.toLocaleString() || 0}</span>
                                        <span>Goal: ${Number(broker.salesTarget || 0).toLocaleString()}</span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Main Content Tabs */}
                        <Card>
                            <CardHeader>
                                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                                    <TabsList className="grid w-full grid-cols-4">
                                        <TabsTrigger value="overview">Overview</TabsTrigger>
                                        <TabsTrigger value="products">Products</TabsTrigger>
                                        <TabsTrigger value="territories">Territories</TabsTrigger>
                                        <TabsTrigger value="history">History</TabsTrigger>
                                    </TabsList>
                                </Tabs>
                            </CardHeader>
                            <CardContent>
                                {activeTab === 'overview' && (
                                    <div className="space-y-6">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-1">
                                                <h4 className="text-sm font-medium text-gray-500">Contact Person</h4>
                                                <p className="text-sm font-medium">{broker.contactPerson || '-'}</p>
                                            </div>
                                            <div className="space-y-1">
                                                <h4 className="text-sm font-medium text-gray-500">Sales Target</h4>
                                                <p className="text-sm font-medium">${Number(broker.salesTarget || 0).toLocaleString()}</p>
                                            </div>
                                            <div className="space-y-1">
                                                <h4 className="text-sm font-medium text-gray-500">Base Commission</h4>
                                                <p className="text-sm font-medium">{broker.commissionRate}%</p>
                                            </div>
                                            <div className="space-y-1">
                                                <h4 className="text-sm font-medium text-gray-500">Assigned Zone</h4>
                                                <p className="text-sm font-medium">{broker.areaId || 'Not Assigned'}</p>
                                            </div>
                                        </div>

                                        <div>
                                            <h4 className="text-sm font-medium text-gray-500 mb-2">Address</h4>
                                            <p className="text-sm">{broker.address || '-'}</p>
                                        </div>

                                        <div className="grid grid-cols-3 gap-4 border-t pt-4">
                                            <div className="text-center p-4 bg-gray-50 rounded-lg">
                                                <DollarSign className="h-5 w-5 mx-auto text-green-600 mb-2" />
                                                <div className="text-lg font-bold">${performance?.totalSales.toLocaleString() || 0}</div>
                                                <div className="text-xs text-gray-500">Sales Revenue</div>
                                            </div>
                                            <div className="text-center p-4 bg-gray-50 rounded-lg">
                                                <TrendingUp className="h-5 w-5 mx-auto text-blue-600 mb-2" />
                                                <div className="text-lg font-bold">${performance?.totalCommission.toLocaleString() || 0}</div>
                                                <div className="text-xs text-gray-500">Commissions</div>
                                            </div>
                                            <div className="text-center p-4 bg-gray-50 rounded-lg">
                                                <Percent className="h-5 w-5 mx-auto text-purple-600 mb-2" />
                                                <div className="text-lg font-bold">{performance?.achievement.toFixed(1) || 0}%</div>
                                                <div className="text-xs text-gray-500">Achievement</div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {activeTab === 'products' && (
                                    <div>
                                        <div className="flex justify-between items-center mb-4">
                                            <h3 className="text-lg font-medium">Assigned Products</h3>
                                            <Button variant="outline" size="sm" onClick={() => setIsProductsModalOpen(true)}>Manage Products</Button>
                                        </div>
                                        {broker.brokerProducts?.length > 0 ? (
                                            <div className="space-y-2">
                                                {broker.brokerProducts.map((bp: any) => (
                                                    <div key={bp.id} className="p-3 border rounded-lg hover:bg-gray-50">
                                                        <div className="flex items-center justify-between">
                                                            <div className="flex-1">
                                                                {bp.product ? (
                                                                    <Link
                                                                        href={`/dashboard/products/${bp.product.id}`}
                                                                        className="block group/item"
                                                                    >
                                                                        <div className="font-medium flex items-center gap-2 group-hover/item:text-green-600 transition-colors">
                                                                            {bp.product.name}
                                                                            <Badge className="bg-blue-100 text-blue-700 border-blue-200 text-[10px] py-0 h-4">Inventory</Badge>
                                                                            <ExternalLink className="h-3 w-3 opacity-0 group-hover/item:opacity-100 transition-opacity" />
                                                                        </div>
                                                                        <div className="text-xs text-gray-500">{bp.product.sku}</div>
                                                                    </Link>
                                                                ) : (
                                                                    <div>
                                                                        <div className="font-medium flex items-center gap-2">
                                                                            {bp.productName}
                                                                            <Badge variant="secondary" className="text-[10px] py-0 h-4">Manual</Badge>
                                                                        </div>
                                                                        <div className="text-xs text-gray-500">
                                                                            {bp.price ? `PKR ${Number(bp.price).toLocaleString()} • ` : ''}
                                                                            {bp.quantity ? `Qty: ${bp.quantity}` : ''}
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <div className="flex items-center gap-4">
                                                                {bp.category?.name && <Badge variant="outline">{bp.category.name}</Badge>}
                                                                <span className="font-mono text-sm text-green-600 font-medium">
                                                                    {bp.commissionRate || broker.commissionRate}% Comm.
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="text-center py-8 text-gray-500">
                                                No products explicitly assigned (Default commission applies to all allowed products)
                                            </div>
                                        )}
                                    </div>
                                )}

                                {activeTab === 'territories' && (
                                    <div>
                                        <div className="flex justify-between items-center mb-4">
                                            <h3 className="text-lg font-medium">Assigned Territories</h3>
                                            <Button variant="outline" size="sm" onClick={() => setIsTerritoriesModalOpen(true)}>Manage Territories</Button>
                                        </div>
                                        {broker.brokerTerritories?.length > 0 ? (
                                            <div className="space-y-2">
                                                {broker.brokerTerritories.map((bt: any) => (
                                                    <div key={bt.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50">
                                                        <div className="flex items-center gap-3">
                                                            <MapPin className="h-4 w-4 text-gray-400" />
                                                            <div className="font-medium">{bt.areaName}</div>
                                                        </div>
                                                        <div className="flex items-center gap-4">
                                                            <span className="text-sm text-gray-600">
                                                                {bt.city ? `${bt.city}, ` : ''}{bt.region || ''}
                                                            </span>
                                                            {bt.isActive ? (
                                                                <Badge className="bg-green-100 text-green-700 border-green-200">Active</Badge>
                                                            ) : (
                                                                <Badge className="bg-gray-100 text-gray-700 border-gray-200">Inactive</Badge>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="text-center py-8 text-gray-500">
                                                No specific territories assigned
                                            </div>
                                        )}
                                    </div>
                                )}

                                {activeTab === 'history' && (
                                    <div>
                                        <h3 className="text-lg font-medium mb-4">Recent Sales</h3>
                                        {broker.commissions?.length > 0 ? (
                                            <div className="space-y-4">
                                                {broker.commissions.map((comm: any) => (
                                                    <div key={comm.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50">
                                                        <div>
                                                            <div className="font-medium">{comm.sale?.customer?.name || 'Unknown Customer'}</div>
                                                            <div className="text-xs text-gray-500">Sale #{comm.sale?.saleNumber} • {format(new Date(comm.accruedDate), 'dd MMM yyyy')}</div>
                                                        </div>
                                                        <div className="text-right">
                                                            <div className="font-medium text-green-600">+${Number(comm.commissionAmount).toFixed(2)}</div>
                                                            <div className="text-xs text-gray-500">on ${Number(comm.saleAmount).toLocaleString()} sale</div>
                                                            <Badge variant="outline" className="mt-1 text-xs">{comm.status}</Badge>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="text-center py-8 text-gray-500">
                                                No sales history yet
                                            </div>
                                        )}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    {/* Sidebar Area */}
                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Contact Info</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center gap-3">
                                    <Phone className="h-4 w-4 text-gray-500" />
                                    <span className="text-sm">{broker.phone || 'No phone'}</span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <Mail className="h-4 w-4 text-gray-500" />
                                    <span className="text-sm">{broker.email || 'No email'}</span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <MapPin className="h-4 w-4 text-gray-500" />
                                    <span className="text-sm">{broker.address || 'No address'}</span>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="bg-green-50 border-green-100">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-green-800 text-lg">Quick Actions</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                <Button
                                    className="w-full bg-green-600 hover:bg-green-700 text-white justify-start"
                                    onClick={() => router.push(`/dashboard/brokers/commissions?brokerId=${broker.id}`)}
                                >
                                    <DollarSign className="mr-2 h-4 w-4" /> Pay Commission
                                </Button>
                                <Button
                                    variant="outline"
                                    className="w-full justify-start border-green-200 bg-white hover:bg-green-50 text-green-700"
                                    onClick={() => router.push(`/dashboard/brokers/performance?brokerId=${broker.id}`)}
                                >
                                    <TrendingUp className="mr-2 h-4 w-4" /> View Performance
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                </div>

                {/* Modals */}
                <AssignProductsModal
                    isOpen={isProductsModalOpen}
                    onClose={() => setIsProductsModalOpen(false)}
                    broker={broker}
                />

                <AssignTerritoriesModal
                    isOpen={isTerritoriesModalOpen}
                    onClose={() => setIsTerritoriesModalOpen(false)}
                    broker={broker}
                />
            </div>
        </ProtectedRoute>
    )
}
