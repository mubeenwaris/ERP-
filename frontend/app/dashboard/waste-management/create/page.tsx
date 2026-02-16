'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import {
    ArrowLeft,
    Save,
    Trash2,
    X
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useRecordWaste } from '@/hooks/useWasteManagement'
import { useProducts } from '@/hooks/useProducts'
import { useProductionOrders } from '@/hooks/useProductionOrders'
import { useInspections } from '@/hooks/useQualityControl'
import { useWarehouses } from '@/hooks/useWarehouses'
import { getDataOrSelf } from '@/lib/api-helpers'
import { ProductionOrderStatus, InspectionStatus } from '@/types/common'

export default function RecordWastePage() {
    const router = useRouter()
    const { data: productsResponse } = useProducts({ status: 'active' })
    const products = useMemo(() => {
        return getDataOrSelf(productsResponse as any)
    }, [productsResponse])

    const { data: productionOrdersData } = useProductionOrders({ status: 'all' as ProductionOrderStatus })
    const productionOrders = useMemo(() => {
        return getDataOrSelf(productionOrdersData as any)
    }, [productionOrdersData])

    const { data: inspectionsData } = useInspections({ qualityStatus: 'all' as InspectionStatus })
    const inspections = useMemo(() => {
        return getDataOrSelf(inspectionsData as any)
    }, [inspectionsData])

    const { data: warehousesResponse, isLoading: warehousesLoading } = useWarehouses({ isActive: true, limit: 1000 })
    const warehouses = useMemo(() => {
        return getDataOrSelf(warehousesResponse as any)
    }, [warehousesResponse])

    const recordWaste = useRecordWaste()

    const [formData, setFormData] = useState({
        productId: '',
        wasteType: 'PRODUCTION' as 'PRODUCTION' | 'QUALITY_REJECT' | 'EXPIRY' | 'DAMAGE' | 'SPOILAGE' | 'OTHER',
        sourceType: 'MANUAL' as 'PRODUCTION_ORDER' | 'QUALITY_INSPECTION' | 'WAREHOUSE' | 'PLANT' | 'MANUAL',
        sourceId: '',
        batchId: '',
        quantity: '',
        cost: '',
        plantId: '',
        warehouseId: '',
        reason: ''
    })

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!formData.productId) {
            alert('Please select a product')
            return
        }
        if (!formData.quantity || parseFloat(formData.quantity) <= 0) {
            alert('Please enter a valid quantity')
            return
        }
        if (formData.sourceType === 'WAREHOUSE' && !formData.warehouseId) {
            alert('Please select a warehouse when source type is Warehouse')
            return
        }
        try {
            const payload: any = {
                productId: formData.productId,
                wasteType: formData.wasteType,
                sourceType: formData.sourceType,
                quantity: parseFloat(formData.quantity),
                reason: formData.reason,
            }

            if (formData.batchId) payload.batchId = formData.batchId
            if (formData.cost) payload.cost = parseFloat(formData.cost)
            if (formData.plantId) payload.plantId = formData.plantId
            if (formData.warehouseId) payload.warehouseId = formData.warehouseId
            if (formData.sourceId) payload.sourceId = formData.sourceId

            await recordWaste.mutateAsync(payload)
            router.push('/dashboard/waste-management')
        } catch (error) {
            // Error is handled by the hook's toast
        }
    }

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => router.back()}
                        className="text-gray-500 hover:text-green-600 transition-colors"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                    <div>
                        <h2 className="text-3xl font-bold tracking-tight text-gray-900">Record Waste</h2>
                        <p className="text-gray-500">Log new scrap, rework, or defects.</p>
                    </div>
                </div>
            </div>

            <div className="mx-auto max-w-2xl">
                <Card className="bg-white border-gray-200 shadow-sm">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-gray-900">
                            <Trash2 className="h-5 w-5 text-red-600" />
                            Waste Entry Details
                        </CardTitle>
                        <CardDescription>
                            Enter details about the material or product being recorded as waste.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="product" className="text-gray-700 font-medium">Product / Material *</Label>
                                <Select
                                    value={formData.productId}
                                    onValueChange={(value) => setFormData({ ...formData, productId: value })}
                                    required
                                >
                                    <SelectTrigger className="bg-gray-50 border-gray-200">
                                        <SelectValue placeholder="Select product" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {products.map((product: any) => (
                                            <SelectItem key={product.id} value={product.id}>
                                                {product.name} ({product.code || product.sku || 'No Code'})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label htmlFor="wasteType" className="text-gray-700 font-medium">Waste Type *</Label>
                                    <Select
                                        value={formData.wasteType}
                                        onValueChange={(value: any) => setFormData({ ...formData, wasteType: value })}
                                    >
                                        <SelectTrigger className="bg-gray-50 border-gray-200">
                                            <SelectValue placeholder="Select waste type" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="PRODUCTION">Production</SelectItem>
                                            <SelectItem value="QUALITY_REJECT">Quality Reject</SelectItem>
                                            <SelectItem value="EXPIRY">Expiry</SelectItem>
                                            <SelectItem value="DAMAGE">Damage</SelectItem>
                                            <SelectItem value="SPOILAGE">Spoilage</SelectItem>
                                            <SelectItem value="OTHER">Other</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="sourceType" className="text-gray-700 font-medium">Source Type *</Label>
                                    <Select
                                        value={formData.sourceType}
                                        onValueChange={(value: any) => {
                                            setFormData({
                                                ...formData,
                                                sourceType: value,
                                                sourceId: '' // Reset source ID when source type changes
                                            })
                                        }}
                                    >
                                        <SelectTrigger className="bg-gray-50 border-gray-200">
                                            <SelectValue placeholder="Select source type" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="PRODUCTION_ORDER">Production Order</SelectItem>
                                            <SelectItem value="QUALITY_INSPECTION">Quality Inspection</SelectItem>
                                            <SelectItem value="WAREHOUSE">Warehouse</SelectItem>
                                            <SelectItem value="PLANT">Plant</SelectItem>
                                            <SelectItem value="MANUAL">Manual</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            {formData.sourceType === 'PRODUCTION_ORDER' && (
                                <div className="space-y-2">
                                    <Label htmlFor="sourceId" className="text-gray-700 font-medium">Production Order (Optional)</Label>
                                    <Select
                                        value={formData.sourceId || 'none'}
                                        onValueChange={(value) => setFormData({ ...formData, sourceId: value === 'none' ? '' : value })}
                                    >
                                        <SelectTrigger className="bg-gray-50 border-gray-200">
                                            <SelectValue placeholder="Select production order" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="none">None</SelectItem>
                                            {productionOrders.map((order: any) => (
                                                <SelectItem key={order.id} value={order.id}>
                                                    {order.orderNumber || order.code} - {order.productName || 'N/A'}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}

                            {formData.sourceType === 'QUALITY_INSPECTION' && (
                                <div className="space-y-2">
                                    <Label htmlFor="sourceId" className="text-gray-700 font-medium">Quality Inspection (Optional)</Label>
                                    <Select
                                        value={formData.sourceId || 'none'}
                                        onValueChange={(value) => setFormData({ ...formData, sourceId: value === 'none' ? '' : value })}
                                    >
                                        <SelectTrigger className="bg-gray-50 border-gray-200">
                                            <SelectValue placeholder="Select inspection" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="none">None</SelectItem>
                                            {inspections.map((inspection: any) => (
                                                <SelectItem key={inspection.id} value={inspection.id}>
                                                    {inspection.inspectionNumber} - {inspection.productName || 'N/A'}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}

                            {formData.sourceType === 'WAREHOUSE' && (
                                <div className="space-y-2">
                                    <Label htmlFor="warehouseId" className="text-gray-700 font-medium">Warehouse *</Label>
                                    {warehousesLoading ? (
                                        <div className="flex items-center gap-2 text-sm text-gray-500">
                                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600"></div>
                                            Loading warehouses...
                                        </div>
                                    ) : (
                                        <Select
                                            value={formData.warehouseId}
                                            onValueChange={(value) => setFormData({ ...formData, warehouseId: value })}
                                            required
                                        >
                                            <SelectTrigger className="bg-gray-50 border-gray-200">
                                                <SelectValue placeholder={warehouses.length === 0 ? "No warehouses available" : "Select warehouse"} />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {warehouses.length === 0 ? (
                                                    <SelectItem value="none" disabled>No warehouses available</SelectItem>
                                                ) : (
                                                    warehouses.map((warehouse: any) => (
                                                        <SelectItem key={warehouse.id} value={warehouse.id}>
                                                            {warehouse.name} ({warehouse.code || warehouse.id || 'N/A'})
                                                        </SelectItem>
                                                    ))
                                                )}
                                            </SelectContent>
                                        </Select>
                                    )}
                                    {!warehousesLoading && warehouses.length === 0 && (
                                        <p className="text-sm text-yellow-600">No active warehouses found. Please create a warehouse first.</p>
                                    )}
                                </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label htmlFor="quantity" className="text-gray-700 font-medium">Quantity *</Label>
                                    <Input
                                        id="quantity"
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        placeholder="0.00"
                                        className="bg-gray-50 border-gray-200 focus:border-green-500 focus:ring-green-500"
                                        value={formData.quantity}
                                        onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                                        required
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="cost" className="text-gray-700 font-medium">Cost (Optional)</Label>
                                    <Input
                                        id="cost"
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        placeholder="0.00"
                                        className="bg-gray-50 border-gray-200 focus:border-green-500 focus:ring-green-500"
                                        value={formData.cost}
                                        onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="batchId" className="text-gray-700 font-medium">Batch ID (Optional)</Label>
                                <Input
                                    id="batchId"
                                    placeholder="Enter batch ID if applicable"
                                    className="bg-gray-50 border-gray-200 focus:border-green-500 focus:ring-green-500"
                                    value={formData.batchId}
                                    onChange={(e) => setFormData({ ...formData, batchId: e.target.value })}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="reason" className="text-gray-700 font-medium">Reason for Waste</Label>
                                <Textarea
                                    id="reason"
                                    placeholder="e.g. Dimensions failed tolerances, material contamination..."
                                    className="bg-gray-50 border-gray-200 focus:border-green-500 focus:ring-green-500 min-h-[100px]"
                                    value={formData.reason}
                                    onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => router.back()}
                                    className="border-gray-200 text-gray-700 hover:bg-gray-50"
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    className="bg-red-600 hover:bg-red-700 text-white"
                                    disabled={recordWaste.isPending}
                                >
                                    {recordWaste.isPending ? 'Saving...' : (
                                        <>
                                            <Save className="mr-2 h-4 w-4" /> Record Entry
                                        </>
                                    )}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
