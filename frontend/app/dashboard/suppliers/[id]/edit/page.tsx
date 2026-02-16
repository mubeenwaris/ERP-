'use client'

import { useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { toast } from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { useSupplier, useUpdateSupplier } from '@/hooks/useSuppliers'
import { ArrowLeft, Loader2, Save, Truck } from 'lucide-react'

interface SupplierFormData {
    name: string
    contactPerson?: string
    email?: string
    phone?: string
    address?: string
    isActive: boolean
}

export default function EditSupplierPage() {
    const router = useRouter()
    const params = useParams()
    const supplierId = params?.id as string
    const { data: supplier, isLoading: isLoadingSupplier } = useSupplier(supplierId)
    const updateMutation = useUpdateSupplier()

    const {
        register,
        handleSubmit,
        watch,
        setValue,
        reset,
        formState: { errors },
    } = useForm<SupplierFormData>({
        defaultValues: {
            name: '',
            contactPerson: '',
            email: '',
            phone: '',
            address: '',
            isActive: true
        },
    })

    // Populate form when supplier data loads
    useEffect(() => {
        if (supplier) {
            // Handle both isActive (boolean) and status (string) from backend
            const isActive = (supplier as any).isActive !== undefined 
                ? (supplier as any).isActive 
                : supplier.status === 'ACTIVE'
            
            reset({
                name: supplier.name || '',
                contactPerson: (supplier as any).contactPerson || '',
                email: supplier.email || '',
                phone: (supplier as any).phone || '',
                address: (supplier as any).address || '',
                isActive: isActive
            })
        }
    }, [supplier, reset])

    const onSubmit = async (data: SupplierFormData) => {
        try {
            // Build payload matching backend DTO - only include fields with values
            const payload: any = {
                name: data.name.trim(),
                isActive: data.isActive,
            }

            // Add optional fields only if they have values
            if (data.contactPerson && data.contactPerson.trim() !== '') {
                payload.contactPerson = data.contactPerson.trim()
            }
            if (data.email && data.email.trim() !== '') {
                payload.email = data.email.trim()
            }
            if (data.phone && data.phone.trim() !== '') {
                payload.phone = data.phone.trim()
            }
            if (data.address && data.address.trim() !== '') {
                payload.address = data.address.trim()
            }

            await updateMutation.mutateAsync({ id: supplierId, data: payload })
            toast.success('Supplier updated successfully')
            router.push('/dashboard/suppliers')
        } catch (error: any) {
            console.error('Error updating supplier:', error)
            toast.error(error.response?.data?.message || error.message || 'Failed to update supplier')
        }
    }

    const isLoading = updateMutation.isPending || isLoadingSupplier

    if (isLoadingSupplier) {
        return (
            <ProtectedRoute requiredPermission="suppliers.update">
                <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
                    <div className="flex items-center justify-center h-64">
                        <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                    </div>
                </div>
            </ProtectedRoute>
        )
    }

    if (!supplier) {
        return (
            <ProtectedRoute requiredPermission="suppliers.update">
                <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
                    <div className="text-center text-red-500">
                        <p>Supplier not found</p>
                        <Button
                            variant="outline"
                            onClick={() => router.push('/dashboard/suppliers')}
                            className="mt-4"
                        >
                            Back to Suppliers
                        </Button>
                    </div>
                </div>
            </ProtectedRoute>
        )
    }

    return (
        <ProtectedRoute requiredPermission="suppliers.update">
            <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
            <div className="flex items-center gap-4">
                <Button
                    variant="ghost"
                    onClick={() => router.push('/dashboard/suppliers')}
                    className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                </Button>
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                        <Truck className="h-8 w-8 text-green-600" />
                        Edit Supplier
                    </h1>
                    <p className="text-gray-600 mt-1">Update supplier information.</p>
                </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-2xl">
                <Card className="bg-white border-gray-200 shadow-sm">
                    <CardHeader>
                        <CardTitle className="text-gray-900">Supplier Details</CardTitle>
                        <CardDescription>Update the supplier's contact and billing information.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <Label htmlFor="name" className="text-gray-700 font-medium">
                                Supplier Name <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="name"
                                {...register('name', { required: 'Name is required' })}
                                placeholder="e.g. MetalCorp Inc."
                                className="mt-1.5 h-11 border-gray-300"
                            />
                            {errors.name && <p className="text-sm text-red-600 mt-1">{errors.name.message}</p>}
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="contactPerson" className="text-gray-700 font-medium">
                                    Contact Person
                                </Label>
                                <Input
                                    id="contactPerson"
                                    {...register('contactPerson')}
                                    placeholder="e.g. John Smith"
                                    className="mt-1.5 h-11 border-gray-300"
                                />
                            </div>
                            <div>
                                <Label htmlFor="phone" className="text-gray-700 font-medium">
                                    Phone Number
                                </Label>
                                <Input
                                    id="phone"
                                    {...register('phone')}
                                    placeholder="+1 555-0123"
                                    className="mt-1.5 h-11 border-gray-300"
                                />
                            </div>
                        </div>

                        <div>
                            <Label htmlFor="email" className="text-gray-700 font-medium">
                                Email Address
                            </Label>
                            <Input
                                id="email"
                                type="email"
                                {...register('email', {
                                    pattern: {
                                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                                        message: 'Invalid email address'
                                    }
                                })}
                                placeholder="sales@company.com"
                                className="mt-1.5 h-11 border-gray-300"
                            />
                            {errors.email && <p className="text-sm text-red-600 mt-1">{errors.email.message}</p>}
                        </div>

                        <div>
                            <Label htmlFor="address" className="text-gray-700 font-medium">
                                Billing Address
                            </Label>
                            <Textarea
                                id="address"
                                {...register('address')}
                                rows={3}
                                className="mt-1.5 border-gray-300"
                            />
                        </div>

                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="isActive"
                                checked={watch('isActive')}
                                onCheckedChange={(checked) => setValue('isActive', checked === true)}
                            />
                            <Label htmlFor="isActive" className="text-gray-700 font-medium cursor-pointer">
                                Active Supplier
                            </Label>
                        </div>
                    </CardContent>
                </Card>

                <div className="flex items-center justify-end gap-4">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => router.push('/dashboard/suppliers')}
                        disabled={isLoading}
                        className="border-gray-300 text-gray-700 hover:bg-gray-50"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        disabled={isLoading}
                        className="bg-green-600 hover:bg-green-700 text-white min-w-[120px]"
                    >
                        {isLoading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Saving...
                            </>
                        ) : (
                            <>
                                <Save className="mr-2 h-4 w-4" />
                                Save Changes
                            </>
                        )}
                    </Button>
                </div>
            </form>
            </div>
        </ProtectedRoute>
    )
}

