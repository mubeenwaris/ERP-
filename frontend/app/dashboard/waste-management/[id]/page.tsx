'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams, useSearchParams } from 'next/navigation'
import { ArrowLeft, Save, Trash2, Edit, DollarSign } from 'lucide-react'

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
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'

import { useWasteRecord, useUpdateWasteRecord, useDeleteWasteRecord, WasteType } from '@/hooks/useWasteManagement'
import { format } from 'date-fns'

export default function WasteRecordDetailPage() {
    const router = useRouter()
    const params = useParams()
    const searchParams = useSearchParams()
    const recordId = params?.id as string
    const isEditMode = searchParams.get('edit') === 'true'

    const { data: record, isLoading } = useWasteRecord(recordId)
    const updateMutation = useUpdateWasteRecord()
    const deleteMutation = useDeleteWasteRecord()

    const [isEditing, setIsEditing] = useState(isEditMode)
    const [showDeleteDialog, setShowDeleteDialog] = useState(false)

    const [formData, setFormData] = useState({
        wasteType: 'PRODUCTION' as WasteType,
        quantity: '',
        cost: '',
        reason: '',
    })

    useEffect(() => {
        if (record) {
            setFormData({
                wasteType: record.wasteType,
                quantity: record.quantity.toString(),
                cost: record.cost?.toString() || '',
                reason: record.reason || '',
            })
        }
    }, [record])

    const handleSave = async () => {
        try {
            await updateMutation.mutateAsync({
                id: recordId,
                data: {
                    wasteType: formData.wasteType,
                    quantity: parseFloat(formData.quantity),
                    cost: formData.cost ? parseFloat(formData.cost) : undefined,
                    reason: formData.reason,
                },
            })
            setIsEditing(false)
            router.replace(`/dashboard/waste-management/${recordId}`)
        } catch {
            // Error handled by hook
        }
    }

    const handleDelete = async () => {
        try {
            await deleteMutation.mutateAsync(recordId)
            router.push('/dashboard/waste-management')
        } catch {
            // Error handled by hook
        }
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
            <Badge className={`${style.className}`}>
                {style.label}
            </Badge>
        )
    }

    const getSourceTypeLabel = (sourceType: string) => {
        const labels: Record<string, string> = {
            PRODUCTION_ORDER: 'Production Order',
            QUALITY_INSPECTION: 'Quality Inspection',
            WAREHOUSE: 'Warehouse',
            PLANT: 'Plant',
            MANUAL: 'Manual',
        }
        return labels[sourceType] || sourceType
    }

    if (isLoading) {
        return (
            <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
                <div className="flex items-center justify-center h-64">
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-green-600 border-t-transparent"></div>
                </div>
            </div>
        )
    }

    if (!record) {
        return (
            <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
                <div className="text-center py-12">
                    <p className="text-gray-500">Waste record not found</p>
                    <Button
                        variant="outline"
                        onClick={() => router.push('/dashboard/waste-management')}
                        className="mt-4"
                    >
                        Back to Waste Management
                    </Button>
                </div>
            </div>
        )
    }

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
            <div className="flex items-center gap-2">
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => router.back()}
                    className="text-gray-500 hover:text-green-600"
                >
                    <ArrowLeft className="h-5 w-5" />
                </Button>
                <div className="flex-1">
                    <h2 className="text-3xl font-bold text-gray-900">
                        {isEditing ? 'Edit Waste Record' : 'Waste Record Details'}
                    </h2>
                    <p className="text-gray-500">
                        {record.wasteNumber || record.recordNumber}
                    </p>
                </div>
                {!isEditing && (
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            onClick={() => setIsEditing(true)}
                        >
                            <Edit className="mr-2 h-4 w-4" />
                            Edit
                        </Button>
                        <Button
                            variant="outline"
                            onClick={() => setShowDeleteDialog(true)}
                            className="text-red-600 hover:text-red-700"
                        >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                        </Button>
                    </div>
                )}
            </div>

            <div className="mx-auto max-w-4xl space-y-6">
                {/* Basic Information */}
                <Card className="bg-white border-gray-200 shadow-sm">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-gray-900">
                            <Trash2 className="h-5 w-5 text-red-600" />
                            Basic Information
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <Label className="text-gray-500">Product</Label>
                                <p className="font-medium">{record.productName || 'N/A'}</p>
                                {record.productCode && (
                                    <p className="text-sm text-gray-500">{record.productCode}</p>
                                )}
                            </div>
                            <div>
                                <Label className="text-gray-500">Waste Type</Label>
                                {isEditing ? (
                                    <Select
                                        value={formData.wasteType}
                                        onValueChange={(value: any) =>
                                            setFormData({ ...formData, wasteType: value })
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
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
                                ) : (
                                    <div className="mt-1">{getWasteTypeBadge(record.wasteType)}</div>
                                )}
                            </div>
                            <div>
                                <Label className="text-gray-500">Source Type</Label>
                                <p className="font-medium">{getSourceTypeLabel(record.sourceType)}</p>
                            </div>
                            <div>
                                <Label className="text-gray-500">Batch</Label>
                                <p className="font-medium">{record.batchNumber || 'N/A'}</p>
                            </div>
                            <div>
                                <Label className="text-gray-500">Quantity</Label>
                                {isEditing ? (
                                    <Input
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        value={formData.quantity}
                                        onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                                    />
                                ) : (
                                    <p className="font-medium">{record.quantity}</p>
                                )}
                            </div>
                            <div>
                                <Label className="text-gray-500">Cost</Label>
                                {isEditing ? (
                                    <Input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={formData.cost}
                                        onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                                    />
                                ) : (
                                    <p className="font-medium">
                                        {record.cost != null && !isNaN(Number(record.cost)) ? `$${Number(record.cost).toFixed(2)}` : 'N/A'}
                                    </p>
                                )}
                            </div>
                            <div>
                                <Label className="text-gray-500">Plant</Label>
                                <p className="font-medium">{record.plantName || 'N/A'}</p>
                            </div>
                            <div>
                                <Label className="text-gray-500">Warehouse</Label>
                                <p className="font-medium">{record.warehouseName || 'N/A'}</p>
                            </div>
                            <div>
                                <Label className="text-gray-500">Recorded By</Label>
                                <p className="font-medium">{record.recordedByName || 'N/A'}</p>
                            </div>
                            <div>
                                <Label className="text-gray-500">Date</Label>
                                <p className="font-medium">
                                    {format(new Date(record.createdAt), 'MMM dd, yyyy HH:mm')}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Reason */}
                <Card className="bg-white border-gray-200 shadow-sm">
                    <CardHeader>
                        <CardTitle className="text-gray-900">Reason</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {isEditing ? (
                            <Textarea
                                value={formData.reason}
                                onChange={(e) =>
                                    setFormData({ ...formData, reason: e.target.value })
                                }
                                placeholder="Enter reason for waste..."
                                rows={4}
                            />
                        ) : (
                            <p className="whitespace-pre-wrap text-gray-700">
                                {record.reason || 'No reason provided'}
                            </p>
                        )}
                    </CardContent>
                </Card>

                {/* Actions */}
                {isEditing && (
                    <div className="flex justify-end gap-3 pt-4 border-t">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                setIsEditing(false)
                                if (record) {
                                    setFormData({
                                        wasteType: record.wasteType,
                                        quantity: record.quantity.toString(),
                                        cost: record.cost?.toString() || '',
                                        reason: record.reason || '',
                                    })
                                }
                            }}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            onClick={handleSave}
                            disabled={updateMutation.isPending}
                            className="bg-red-600 hover:bg-red-700 text-white"
                        >
                            {updateMutation.isPending ? (
                                'Saving...'
                            ) : (
                                <>
                                    <Save className="mr-2 h-4 w-4" />
                                    Save Changes
                                </>
                            )}
                        </Button>
                    </div>
                )}
            </div>

            <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Waste Record</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete this waste record? This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            className="bg-red-600 hover:bg-red-700"
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}

