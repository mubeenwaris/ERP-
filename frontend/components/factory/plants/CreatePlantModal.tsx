'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-hot-toast'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useCreatePlant, useUpdatePlant, type CreatePlantDto, type Plant } from '@/hooks/usePlants'
import { Loader2 } from 'lucide-react'

interface CreatePlantModalProps {
  isOpen: boolean
  onClose: () => void
  plant?: Plant | null
  locations: Array<{ id: string; name: string }>
  users: Array<{ id: string; name: string; email: string }>
}

export function CreatePlantModal({
  isOpen,
  onClose,
  plant,
  locations,
  users,
}: CreatePlantModalProps) {
  const isEdit = !!plant
  const queryClient = useQueryClient()
  const createMutation = useCreatePlant()
  const updateMutation = useUpdatePlant()

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CreatePlantDto & { locationId: string; managerId?: string }>({
    defaultValues: {
      name: '',
      code: '',
      locationId: '',
      managerId: undefined,
      status: 'ACTIVE',
      description: '',
    },
  })

  useEffect(() => {
    if (plant) {
      reset({
        name: plant.name,
        code: plant.code,
        locationId: plant.locationId,
        managerId: plant.managerId || undefined,
        status: plant.status,
        description: plant.description || '',
      })
    } else {
      reset({
        name: '',
        code: '',
        locationId: '',
        managerId: undefined,
        status: 'ACTIVE',
        description: '',
      })
    }
  }, [plant, reset])

  const onSubmit = async (data: CreatePlantDto & { locationId: string; managerId?: string }) => {
    try {
      const cleanedData: CreatePlantDto = {
        ...data,
        description: data.description?.trim() || undefined,
        managerId: data.managerId === 'none' ? undefined : data.managerId,
      }

      if (isEdit && plant) {
        await updateMutation.mutateAsync({ id: plant.id, data: cleanedData })
        toast.success('Plant updated successfully')
      } else {
        await createMutation.mutateAsync(cleanedData)
        toast.success('Plant created successfully')
      }
      queryClient.invalidateQueries({ queryKey: ['plants'] })
      queryClient.invalidateQueries({ queryKey: ['plant', plant?.id] })
      onClose()
      reset()
    } catch (error: any) {
      console.error('Error saving plant:', error)
      toast.error(error.response?.data?.message || `Failed to ${isEdit ? 'update' : 'create'} plant`)
    }
  }

  const isLoading = createMutation.isPending || updateMutation.isPending

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white">
        <DialogHeader>
          <DialogTitle className="text-gray-900 text-xl font-semibold">
            {isEdit ? 'Edit Plant' : 'Add New Plant'}
          </DialogTitle>
          <DialogDescription className="text-gray-600">
            {isEdit ? 'Update plant information' : 'Create a new production plant'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name" className="text-gray-700 font-medium">
                Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                {...register('name', { required: 'Plant name is required' })}
                placeholder="Enter plant name"
                className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
              {errors.name && (
                <p className="text-sm text-red-600 mt-1">{errors.name.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="code" className="text-gray-700 font-medium">
                Code <span className="text-red-500">*</span>
              </Label>
              <Input
                id="code"
                {...register('code', { required: 'Plant code is required' })}
                placeholder="PLANT-001"
                className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
              {errors.code && (
                <p className="text-sm text-red-600 mt-1">{errors.code.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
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
                onValueChange={(value) => setValue('status', value as 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE', { shouldValidate: true })}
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
          </div>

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

          <div>
            <Label htmlFor="description" className="text-gray-700 font-medium">
              Description
            </Label>
            <Textarea
              id="description"
              {...register('description')}
              placeholder="Enter plant description"
              rows={3}
              className="mt-1.5 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
            />
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
              className="border-gray-300 text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? 'Update Plant' : 'Create Plant'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

