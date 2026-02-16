'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useBom, useUpdateBom, useDeleteBom, type BomComponent } from '@/hooks/useBom'
import { useProducts, type Product } from '@/hooks/useProducts'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { ArrowLeft, Edit, Save, Plus, Trash2, Loader2, Package } from 'lucide-react'
import toast from 'react-hot-toast'
import Link from 'next/link'
import { format } from 'date-fns'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'

export default function BomDetailPage() {
    const router = useRouter()
    const params = useParams()
    const bomId = params?.id as string
    const { data: bom, isLoading } = useBom(bomId)
    const updateMutation = useUpdateBom()
    const deleteMutation = useDeleteBom()

    const [isEditing, setIsEditing] = useState(false)
    const [addComponentDialogOpen, setAddComponentDialogOpen] = useState(false)

    const [components, setComponents] = useState<BomComponent[]>([])

    const [newComponent, setNewComponent] = useState({
        productId: '',
        quantity: 1,
        unit: 'pcs',
        notes: '',
    })

    const [editData, setEditData] = useState({
        name: '',
        description: '',
        version: '',
    })

    // Sync local state when BOM loads
    useEffect(() => {
        if (bom) {
            setComponents(bom.components || [])
            if (isEditing) {
                setEditData({
                    name: bom.name || '',
                    description: bom.description || '',
                    version: bom.version || '',
                })
            }
        }
    }, [bom, isEditing])

    // Load products for selecting component materials
    const { data: productsResponse } = useProducts({ status: 'active', limit: 200 })
    const products = useMemo(() => {
        if (!productsResponse) return [] as Product[]
        const raw = (productsResponse as any).data ?? productsResponse
        if (Array.isArray(raw)) return raw as Product[]
        if (Array.isArray((raw as any).data)) return (raw as any).data as Product[]
        return [] as Product[]
    }, [productsResponse])

    const handleEdit = () => {
        if (bom) {
            setEditData({
                name: bom.name || '',
                description: bom.description || '',
                version: bom.version || '',
            })
        }
        setIsEditing(true)
    }

    const handleSave = async () => {
        try {
            const itemsPayload = components.map((c) => ({
                materialId: c.productId,
                quantity: c.quantity,
                unit: c.unit || undefined,
                notes: c.notes || undefined,
            }))

            const updatePayload: any = {
                name: editData.name.trim(),
            }

            if (editData.description?.trim()) {
                updatePayload.description = editData.description.trim()
            }

            if (itemsPayload.length > 0) {
                updatePayload.items = itemsPayload
            }

            await updateMutation.mutateAsync({
                id: bomId,
                data: updatePayload,
            })
            toast.success('BOM updated successfully')
            setIsEditing(false)
        } catch (error: any) {
            console.error('Failed to update BOM', error)
            toast.error(error?.response?.data?.message || 'Failed to update BOM')
        }
    }

    // Note: Status changes (DRAFT/ACTIVE) are handled through the backend's isActive field
    // which is automatically derived from the status property during transformation

    const handleArchive = async () => {
        try {
            await deleteMutation.mutateAsync(bomId)
            toast.success('BOM archived')
            router.push('/dashboard/bom')
        } catch (error) {
            console.error('Failed to archive BOM', error)
            toast.error('Failed to archive BOM')
        }
    }

    const handleAddComponent = async () => {
        if (!newComponent.productId || newComponent.quantity <= 0) {
            toast.error('Please select a component and quantity')
            return
        }

        const selected = products.find((p) => p.id === newComponent.productId)
        if (!selected) {
            toast.error('Selected component not found')
            return
        }

        const updatedComponents: BomComponent[] = [
            ...components,
            {
                id: `temp-${Date.now()}`,
                bomId,
                productId: selected.id,
                productName: selected.name,
                productCode: selected.code || selected.id,
                quantity: newComponent.quantity,
                unit: newComponent.unit,
                notes: newComponent.notes || undefined,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            },
        ]

        try {
            const itemsPayload = updatedComponents.map((c) => ({
                materialId: c.productId,
                quantity: c.quantity,
                unit: c.unit || undefined,
                notes: c.notes || undefined,
            }))

            await updateMutation.mutateAsync({
                id: bomId,
                data: { items: itemsPayload } as any,
            })

            setComponents(updatedComponents)
            toast.success('Component added successfully')
            setAddComponentDialogOpen(false)
            setNewComponent({
                productId: '',
                quantity: 1,
                unit: 'pcs',
                notes: '',
            })
        } catch (error: any) {
            console.error('Failed to add component', error)
            toast.error(error?.response?.data?.message || 'Failed to add component')
        }
    }

    const handleRemoveComponent = async (componentId: string) => {
        const updatedComponents = components.filter((c) => c.id !== componentId)

        try {
            const itemsPayload = updatedComponents.map((c) => ({
                materialId: c.productId,
                quantity: c.quantity,
                unit: c.unit || undefined,
                notes: c.notes || undefined,
            }))

            await updateMutation.mutateAsync({
                id: bomId,
                data: { items: itemsPayload } as any,
            })

            setComponents(updatedComponents)
            toast.success('Component removed successfully')
        } catch (error: any) {
            console.error('Failed to remove component', error)
            toast.error(error?.response?.data?.message || 'Failed to remove component')
        }
    }

    const getStatusBadge = (status: string) => {
        const styles: Record<string, { className: string; label: string }> = {
            DRAFT: { className: 'bg-gray-100 text-gray-700 border-gray-200', label: 'Draft' },
            ACTIVE: { className: 'bg-green-100 text-green-700 border-green-200', label: 'Active' },
            ARCHIVED: { className: 'bg-orange-100 text-orange-700 border-orange-200', label: 'Archived' },
        }
        const style = styles[status] || styles.DRAFT
        return <Badge variant="outline" className={style.className}>{style.label}</Badge>
    }

    if (isLoading) {
        return (
            <ProtectedRoute requiredPermission="bom.view">
                <div className="flex items-center justify-center h-screen">
                    <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                </div>
            </ProtectedRoute>
        )
    }

    if (!bom) {
        return (
            <ProtectedRoute requiredPermission="bom.view">
                <div className="factory-section">
                    <div className="factory-page-container">
                        <div className="text-center py-12">
                            <p className="text-gray-600">BOM not found</p>
                            <Link href="/dashboard/bom">
                                <Button className="mt-4">Back to BOMs</Button>
                            </Link>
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
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <Link href="/dashboard/bom">
                                    <Button variant="outline" size="icon">
                                        <ArrowLeft className="h-4 w-4" />
                                    </Button>
                                </Link>
                                <div>
                                    <h1 className="text-2xl font-bold text-gray-900">{bom.name}</h1>
                                    <p className="text-gray-500 mt-1">BOM Code: {bom.code}</p>
                                </div>
                            </div>
                            {!isEditing ? (
                                <Button onClick={handleEdit} variant="outline">
                                    <Edit className="mr-2 h-4 w-4" />
                                    Edit
                                </Button>
                            ) : (
                                <div className="flex gap-2">
                                    <Button onClick={() => setIsEditing(false)} variant="outline">
                                        Cancel
                                    </Button>
                                    <Button onClick={handleSave} className="bg-green-600 hover:bg-green-700">
                                        <Save className="mr-2 h-4 w-4" />
                                        Save
                                    </Button>
                                </div>
                            )}
                        </div>

                        {/* BOM Details */}
                        <Card className="bg-white border border-gray-200 shadow-sm">
                            <CardHeader>
                                <CardTitle>BOM Information</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <Label>Name</Label>
                                        {isEditing ? (
                                            <Input
                                                value={editData.name}
                                                onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                                            />
                                        ) : (
                                            <p className="text-gray-900 font-medium mt-1">{bom.name}</p>
                                        )}
                                    </div>
                                    <div>
                                        <Label>Version</Label>
                                        {isEditing ? (
                                            <Input
                                                value={editData.version}
                                                onChange={(e) => setEditData({ ...editData, version: e.target.value })}
                                            />
                                        ) : (
                                            <p className="text-gray-900 font-medium mt-1">{bom.version}</p>
                                        )}
                                    </div>
                                    <div>
                                        <Label>Product</Label>
                                        <p className="text-gray-900 font-medium mt-1">{bom.productName}</p>
                                        <p className="text-sm text-gray-500">{bom.productCode}</p>
                                    </div>
                                    <div>
                                        <Label>Status</Label>
                                        <div className="mt-1 flex items-center gap-3">
                                            {getStatusBadge(bom.status)}
                                            {!isEditing && bom.status !== 'ARCHIVED' && (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="text-red-600 hover:text-red-700"
                                                    onClick={handleArchive}
                                                    disabled={deleteMutation.isPending}
                                                >
                                                    Archive
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                    <div>
                                        <Label>Created</Label>
                                        <p className="text-gray-900 mt-1">{format(new Date(bom.createdAt), 'PPP')}</p>
                                    </div>
                                    <div>
                                        <Label>Last Updated</Label>
                                        <p className="text-gray-900 mt-1">{format(new Date(bom.updatedAt), 'PPP')}</p>
                                    </div>
                                </div>
                                {bom.description && (
                                    <div>
                                        <Label>Description</Label>
                                        <p className="text-gray-700 mt-1">{bom.description}</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Components */}
                        <Card className="bg-white border border-gray-200 shadow-sm">
                            <CardHeader className="flex flex-row items-center justify-between">
                                <CardTitle>Components ({components?.length || 0})</CardTitle>
                                <Button
                                    onClick={() => setAddComponentDialogOpen(true)}
                                    size="sm"
                                    className="bg-green-600 hover:bg-green-700"
                                >
                                    <Plus className="mr-2 h-4 w-4" />
                                    Add Component
                                </Button>
                            </CardHeader>
                            <CardContent>
                                {components && components.length > 0 ? (
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="border-gray-200 bg-gray-50">
                                                <TableHead className="text-gray-700 font-semibold">Product</TableHead>
                                                <TableHead className="text-gray-700 font-semibold">Code</TableHead>
                                                <TableHead className="text-gray-700 font-semibold">Quantity</TableHead>
                                                <TableHead className="text-gray-700 font-semibold">Unit</TableHead>
                                                <TableHead className="text-gray-700 font-semibold">Notes</TableHead>
                                                <TableHead className="text-gray-700 font-semibold text-right">Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {Array.isArray(components) && components.map((component: BomComponent) => (
                                                <TableRow key={component.id} className="border-gray-200">
                                                    <TableCell className="font-medium">{component.productName}</TableCell>
                                                    <TableCell className="text-gray-600">{component.productCode}</TableCell>
                                                    <TableCell className="text-gray-900">{component.quantity}</TableCell>
                                                    <TableCell className="text-gray-600">{component.unit}</TableCell>
                                                    <TableCell className="text-gray-600">{component.notes || '-'}</TableCell>
                                                    <TableCell className="text-right">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => handleRemoveComponent(component.id)}
                                                            className="text-red-600 hover:text-red-700"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                ) : (
                                    <div className="text-center py-12">
                                        <Package className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                                        <p className="text-gray-600 font-medium">No components added yet</p>
                                        <p className="text-sm text-gray-500 mt-2">Add components to define this BOM</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>

            {/* Add Component Dialog */}
            <Dialog open={addComponentDialogOpen} onOpenChange={setAddComponentDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Add Component</DialogTitle>
                        <DialogDescription>Add a new component to this BOM</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="componentProduct">Component *</Label>
                            <Select
                                value={newComponent.productId}
                                onValueChange={(value) =>
                                    setNewComponent((prev) => ({
                                        ...prev,
                                        productId: value,
                                    }))
                                }
                            >
                                <SelectTrigger id="componentProduct">
                                    <SelectValue placeholder="Select material / component" />
                                </SelectTrigger>
                                <SelectContent>
                                    {products.map((product) => (
                                        <SelectItem key={product.id} value={product.id}>
                                            {product.name} ({product.code || product.id})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="quantity">Quantity *</Label>
                                <Input
                                    id="quantity"
                                    type="number"
                                    min="1"
                                    value={newComponent.quantity}
                                    onChange={(e) => setNewComponent({ ...newComponent, quantity: parseInt(e.target.value) || 1 })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="unit">Unit</Label>
                                <Input
                                    id="unit"
                                    value={newComponent.unit}
                                    onChange={(e) => setNewComponent({ ...newComponent, unit: e.target.value })}
                                    placeholder="e.g., pcs, kg"
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="notes">Notes</Label>
                            <Input
                                id="notes"
                                value={newComponent.notes}
                                onChange={(e) => setNewComponent({ ...newComponent, notes: e.target.value })}
                                placeholder="Optional notes"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setAddComponentDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleAddComponent} className="bg-green-600 hover:bg-green-700">
                            Add Component
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </ProtectedRoute>
    )
}
