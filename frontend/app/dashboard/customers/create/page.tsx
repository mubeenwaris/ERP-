'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ArrowLeft, Loader2, Save, Users, MapPin } from 'lucide-react'
import { apiClient } from '@/lib/api-client'
import { toast } from 'react-hot-toast'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { useQuery } from '@tanstack/react-query'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'

interface CustomerFormData {
    code: string
    name: string
    contactPerson: string
    email: string
    phone: string
    address: string
    status: 'ACTIVE' | 'INACTIVE' | 'BLOCKED'
    defaultBrokerId?: string
    territory?: string
}

export default function CreateCustomerPage() {
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(false)

    const {
        register,
        handleSubmit,
        setValue,
        watch,
        formState: { errors },
    } = useForm<CustomerFormData>({
        defaultValues: {
            code: '',
            name: '',
            contactPerson: '',
            email: '',
            phone: '',
            address: '',
            status: 'ACTIVE',
            defaultBrokerId: '',
            territory: ''
        },
    })

    // Fetch brokers
    const { data: brokersResponse } = useQuery({
        queryKey: ['brokers', { status: 'ACTIVE' }],
        queryFn: async () => {
            const { data } = await apiClient.get('/brokers?status=ACTIVE')
            // Handle response structure { data: [...] } or [...]
            return Array.isArray(data) ? data : (data?.data || [])
        },
        staleTime: 5 * 60 * 1000,
    })

    const onSubmit = async (data: CustomerFormData) => {
        setIsLoading(true)
        try {
            // Map form data to backend DTO shape
            // Backend will auto-generate customerNumber; extra fields are forbidden by ValidationPipe
            const payload = {
                name: data.name,
                email: data.email || undefined,
                phone: data.phone || undefined,
                address: data.address || undefined,
                defaultBrokerId: data.defaultBrokerId && data.defaultBrokerId !== 'no-broker' ? data.defaultBrokerId : undefined,
                territory: data.territory || undefined,
                // Optionally, we could map code into notes or a metadata field in the future
            }

            const { data: response } = await apiClient.post('/customers', payload)
            const created = response?.data || response

            if (!created?.id) {
                console.warn('Customer created but response had no id', created)
            }

            toast.success('Customer created successfully')
            router.push('/dashboard/customers')
        } catch (error: any) {
            console.error('Error creating customer:', error)
            const message = error?.response?.data?.message || 'Failed to create customer'
            toast.error(Array.isArray(message) ? message[0] : message)
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <ProtectedRoute>
            <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
                <div className="flex items-center gap-4">
                    <Button
                        variant="ghost"
                        onClick={() => router.push('/dashboard/customers')}
                        className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                    >
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                            <Users className="h-8 w-8 text-green-600" />
                            Add Customer
                        </h1>
                        <p className="text-gray-600 mt-1">Register a new customer account.</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-2xl">
                    <Card className="bg-white border-gray-200 shadow-sm">
                        <CardHeader>
                            <CardTitle className="text-gray-900">Customer Details</CardTitle>
                            <CardDescription>Enter the customer's contact and billing information.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <Label htmlFor="code" className="text-gray-700 font-medium">
                                        Customer Code <span className="text-red-500">*</span>
                                    </Label>
                                    <Input
                                        id="code"
                                        {...register('code', { required: 'Code is required' })}
                                        placeholder="e.g. CUST-005"
                                        className="mt-1.5 h-11 border-gray-300"
                                    />
                                    {errors.code && <p className="text-sm text-red-600 mt-1">{errors.code.message}</p>}
                                </div>
                                <div>
                                    <Label htmlFor="name" className="text-gray-700 font-medium">
                                        Customer Name <span className="text-red-500">*</span>
                                    </Label>
                                    <Input
                                        id="name"
                                        {...register('name', { required: 'Name is required' })}
                                        placeholder="e.g. Acme Corp"
                                        className="mt-1.5 h-11 border-gray-300"
                                    />
                                    {errors.name && <p className="text-sm text-red-600 mt-1">{errors.name.message}</p>}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <Label htmlFor="contactPerson" className="text-gray-700 font-medium">
                                        Contact Person
                                    </Label>
                                    <Input
                                        id="contactPerson"
                                        {...register('contactPerson')}
                                        placeholder="e.g. Jane Doe"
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
                                    Email Address <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    {...register('email', { required: 'Email is required' })}
                                    placeholder="contact@company.com"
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

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <Label htmlFor="defaultBrokerId" className="text-gray-700 font-medium">
                                        Default Broker (Optional)
                                    </Label>
                                    <div className="mt-1.5">
                                        <Select
                                            onValueChange={(value) => setValue('defaultBrokerId', value)}
                                            value={watch('defaultBrokerId')}
                                        >
                                            <SelectTrigger className="h-11 border-gray-300">
                                                <SelectValue placeholder="Select Broker" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="no-broker">No Broker</SelectItem>
                                                {brokersResponse?.map((broker: any) => (
                                                    <SelectItem key={broker.id} value={broker.id}>
                                                        {broker.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                <div>
                                    <Label htmlFor="territory" className="text-gray-700 font-medium">
                                        Territory / Area
                                    </Label>
                                    <div className="mt-1.5 relative">
                                        <MapPin className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                                        <Input
                                            id="territory"
                                            {...register('territory')}
                                            placeholder="e.g. North Zone"
                                            className="h-11 border-gray-300 pl-10"
                                        />
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="flex items-center justify-end gap-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => router.push('/dashboard/customers')}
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
                                    Save Customer
                                </>
                            )}
                        </Button>
                    </div>
                </form>
            </div>
        </ProtectedRoute>
    )
}
