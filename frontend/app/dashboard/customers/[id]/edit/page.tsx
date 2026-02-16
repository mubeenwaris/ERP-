'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ArrowLeft, Loader2, Save, Users } from 'lucide-react'
import { apiClient } from '@/lib/api-client'
import { toast } from 'react-hot-toast'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'

interface CustomerFormData {
  code: string
  name: string
  contactPerson: string
  email: string
  phone: string
  address: string
}

export default function EditCustomerPage() {
  const router = useRouter()
  const params = useParams<{ id: string }>()
  const id = params.id
  const [isLoading, setIsLoading] = useState(false)
  const [isInitialLoading, setIsInitialLoading] = useState(true)

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<CustomerFormData>({
    defaultValues: {
      code: '',
      name: '',
      contactPerson: '',
      email: '',
      phone: '',
      address: '',
    },
  })

  useEffect(() => {
    const loadCustomer = async () => {
      try {
        const { data: response } = await apiClient.get(`/customers/${id}`)
        const customer = response?.data || response

        reset({
          code: customer.customerNumber || '',
          name: customer.name || '',
          contactPerson: customer.contactPerson || '',
          email: customer.email || '',
          phone: customer.phone || '',
          address: customer.address || '',
        })
      } catch (error: any) {
        console.error('Error loading customer:', error)
        const message = error?.response?.data?.message || 'Failed to load customer details'
        toast.error(Array.isArray(message) ? message[0] : message)
      } finally {
        setIsInitialLoading(false)
      }
    }

    loadCustomer()
  }, [id, reset])

  const onSubmit = async (data: CustomerFormData) => {
    setIsLoading(true)
    try {
      // Map form data to backend DTO shape (UpdateCustomerDto)
      const payload = {
        name: data.name,
        email: data.email || undefined,
        phone: data.phone || undefined,
        address: data.address || undefined,
        // Optionally we could map code into notes/metadata; backend manages customerNumber
      }
      const { data: response } = await apiClient.patch(`/customers/${id}`, payload)
      const updated = response?.data || response

      if (!updated?.id) {
        console.warn('Customer updated but response had no id', updated)
      }

      toast.success('Customer updated successfully')
      router.push('/dashboard/customers')
    } catch (error: any) {
      console.error('Error updating customer:', error)
      const message = error?.response?.data?.message || 'Failed to update customer'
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
              Edit Customer
            </h1>
            <p className="text-gray-600 mt-1">Update customer account information.</p>
          </div>
        </div>

        {isInitialLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="flex items-center gap-2 text-gray-500">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Loading customer details...</span>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-2xl">
            <Card className="bg-white border-gray-200 shadow-sm">
              <CardHeader>
                <CardTitle className="text-gray-900">Customer Details</CardTitle>
                <CardDescription>Update the customer's contact and billing information.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="code" className="text-gray-700 font-medium">
                      Customer Code
                    </Label>
                    <Input
                      id="code"
                      {...register('code')}
                      placeholder="e.g. CUST-005"
                      className="mt-1.5 h-11 border-gray-300"
                    />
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
                    Email Address
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    {...register('email')}
                    placeholder="contact@company.com"
                    className="mt-1.5 h-11 border-gray-300"
                  />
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
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </form>
        )}
      </div>
    </ProtectedRoute>
  )
}


