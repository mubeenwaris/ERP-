'use client'

import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { useCreatePlant, type CreatePlantDto, type PlantStatus } from '@/hooks/usePlants'
import { ArrowLeft, Loader2, Factory, Save } from 'lucide-react'
import { dummyLocations, dummyUsers } from '@/data/dummy/factory/warehouses'

interface PlantFormData {
  name: string
  code: string
  locationId: string
  managerId?: string
  status: PlantStatus
  description?: string
}

export default function CreatePlantPage() {
  const router = useRouter()
  const createMutation = useCreatePlant()

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PlantFormData>({
    defaultValues: {
      name: '',
      code: '',
      locationId: '',
      managerId: undefined,
      status: 'ACTIVE',
      description: '',
    },
  })

  // Use dummy data for locations and users
  const locations = dummyLocations
  const users = dummyUsers

  const onSubmit = async (data: PlantFormData) => {
    try {
      const plantData: CreatePlantDto = {
        name: data.name.trim(),
        code: data.code.trim(),
        locationId: data.locationId,
        managerId: data.managerId === 'none' ? undefined : data.managerId,
        status: data.status,
        description: data.description?.trim() || undefined,
      }

      await createMutation.mutateAsync(plantData)
      toast.success('Plant created successfully')
      router.push('/dashboard/plants')
    } catch (error: any) {
      console.error('Error creating plant:', error)
      toast.error(error.response?.data?.message || 'Failed to create plant')
    }
  }

  const isLoading = createMutation.isPending

  return (
    <ProtectedRoute requiredPermission="plants.create">
      <div className="factory-section">
        <div className="factory-page-container">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                onClick={() => router.push('/dashboard/plants')}
                className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                  <Factory className="h-8 w-8 text-green-600" />
                  Create Plant
                </h1>
                <p className="text-gray-600 mt-1">Add a new production plant to the system</p>
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left Column */}
                <div className="space-y-6">
                  {/* Basic Information */}
                  <Card className="bg-white border border-gray-200 shadow-sm">
                    <CardHeader>
                      <CardTitle className="text-gray-900">Basic Information</CardTitle>
                      <CardDescription>Enter the basic details of the plant</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <Label htmlFor="name" className="text-gray-700 font-medium">
                          Plant Name <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="name"
                          {...register('name', { 
                            required: 'Plant name is required',
                            minLength: {
                              value: 2,
                              message: 'Plant name must be at least 2 characters',
                            },
                          })}
                          placeholder="e.g., Main Production Plant"
                          className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
                        />
                        {errors.name && (
                          <p className="text-sm text-red-600 mt-1">{errors.name.message}</p>
                        )}
                      </div>

                      <div>
                        <Label htmlFor="code" className="text-gray-700 font-medium">
                          Plant Code <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="code"
                          {...register('code', { 
                            required: 'Plant code is required',
                            pattern: {
                              value: /^[A-Z0-9-]+$/,
                              message: 'Code must contain only uppercase letters, numbers, and hyphens',
                            },
                          })}
                          placeholder="e.g., PLANT-001"
                          className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500 font-mono"
                        />
                        {errors.code && (
                          <p className="text-sm text-red-600 mt-1">{errors.code.message}</p>
                        )}
                      </div>

                      <div>
                        <Label htmlFor="locationId" className="text-gray-700 font-medium">
                          Location <span className="text-red-500">*</span>
                        </Label>
                        <Select
                          value={watch('locationId') || ''}
                          onValueChange={(value) => setValue('locationId', value, { shouldValidate: true })}
                        >
                          <SelectTrigger className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500">
                            <SelectValue placeholder="Select location" />
                          </SelectTrigger>
                          <SelectContent>
                            {locations.map((location) => (
                              <SelectItem key={location.id} value={location.id}>
                                {location.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {errors.locationId && (
                          <p className="text-sm text-red-600 mt-1">{errors.locationId.message}</p>
                        )}
                      </div>

                      <div>
                        <Label htmlFor="status" className="text-gray-700 font-medium">
                          Status <span className="text-red-500">*</span>
                        </Label>
                        <Select
                          value={watch('status') || 'ACTIVE'}
                          onValueChange={(value) => setValue('status', value as PlantStatus, { shouldValidate: true })}
                        >
                          <SelectTrigger className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500">
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="ACTIVE">Active</SelectItem>
                            <SelectItem value="INACTIVE">Inactive</SelectItem>
                            <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                          </SelectContent>
                        </Select>
                        {errors.status && (
                          <p className="text-sm text-red-600 mt-1">{errors.status.message}</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Manager Assignment */}
                  <Card className="bg-white border border-gray-200 shadow-sm">
                    <CardHeader>
                      <CardTitle className="text-gray-900">Manager Assignment</CardTitle>
                      <CardDescription>Assign a manager to this plant (optional)</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div>
                        <Label htmlFor="managerId" className="text-gray-700 font-medium">
                          Manager
                        </Label>
                        <Select
                          value={watch('managerId') || 'none'}
                          onValueChange={(value) => setValue('managerId', value === 'none' ? undefined : value, { shouldValidate: true })}
                        >
                          <SelectTrigger className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500">
                            <SelectValue placeholder="Select manager" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">No Manager</SelectItem>
                            {users.map((user) => (
                              <SelectItem key={user.id} value={user.id}>
                                {user.name} ({user.email})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Right Column */}
                <div className="space-y-6">
                  {/* Description */}
                  <Card className="bg-white border border-gray-200 shadow-sm">
                    <CardHeader>
                      <CardTitle className="text-gray-900">Additional Information</CardTitle>
                      <CardDescription>Provide additional details about the plant</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div>
                        <Label htmlFor="description" className="text-gray-700 font-medium">
                          Description
                        </Label>
                        <Textarea
                          id="description"
                          {...register('description')}
                          placeholder="Enter plant description, facilities, or any additional notes..."
                          rows={8}
                          className="mt-1.5 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
                        />
                      </div>
                    </CardContent>
                  </Card>

                  {/* Summary Card */}
                  <Card className="bg-green-50 border border-green-200 shadow-sm">
                    <CardHeader>
                      <CardTitle className="text-gray-900">Summary</CardTitle>
                      <CardDescription>Review the information before creating</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Plant Name:</span>
                        <span className="font-medium text-gray-900">{watch('name') || 'Not set'}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Plant Code:</span>
                        <span className="font-medium text-gray-900 font-mono">{watch('code') || 'Not set'}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Location:</span>
                        <span className="font-medium text-gray-900">
                          {locations.find(l => l.id === watch('locationId'))?.name || 'Not selected'}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Status:</span>
                        <span className="font-medium text-gray-900">{watch('status') || 'Not set'}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Manager:</span>
                        <span className="font-medium text-gray-900">
                          {watch('managerId') && watch('managerId') !== 'none'
                            ? users.find(u => u.id === watch('managerId'))?.name || 'Not found'
                            : 'Not assigned'}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* Form Actions */}
              <div className="flex items-center justify-end gap-4 pt-6 border-t border-gray-200">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push('/dashboard/plants')}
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
                      Creating...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Create Plant
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  )
}
