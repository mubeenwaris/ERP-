'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { toast } from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { useCreateSupplier } from '@/hooks/useSuppliers'
import { ArrowLeft, Loader2, Save, Truck } from 'lucide-react'

interface SupplierFormData {
    name: string
    contactPerson?: string
    email?: string
    phone?: string
    address?: string
    isActive: boolean
}

export default function CreateSupplierPage() {
    const router = useRouter()
    const createMutation = useCreateSupplier()

    const {
        register,
        handleSubmit,
        watch,
        setValue,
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

            await createMutation.mutateAsync(payload)
            toast.success('Supplier created successfully')
            router.push('/dashboard/suppliers')
        } catch (error: any) {
            console.error('Error creating supplier:', error)
            toast.error(error.response?.data?.message || error.message || 'Failed to create supplier')
        }
    }

    const isLoading = createMutation.isPending

    return (
        <ProtectedRoute requiredPermission="suppliers.create">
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
                        Add Supplier
                    </h1>
                    <p className="text-gray-600 mt-1">Register a new vendor.</p>
                </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-2xl">
                <Card className="bg-white border-gray-200 shadow-sm">
                    <CardHeader>
                        <CardTitle className="text-gray-900">Supplier Details</CardTitle>
                        <CardDescription>Enter the supplier's contact and billing information.</CardDescription>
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
                                Save Supplier
                            </>
                        )}
                    </Button>
                </div>
            </form>
            </div>
        </ProtectedRoute>
    )
}
