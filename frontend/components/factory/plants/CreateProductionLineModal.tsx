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
import { useCreateProductionLine, useUpdateProductionLine, type CreateProductionLineDto, type ProductionLine, type ProductionLineStatus } from '@/hooks/usePlants'
import { Loader2 } from 'lucide-react'

interface CreateProductionLineModalProps {
  isOpen: boolean
  onClose: () => void
  line?: ProductionLine | null
  plantId: string
}

export function CreateProductionLineModal({
  isOpen,
  onClose,
  line,
  plantId,
}: CreateProductionLineModalProps) {
  const isEdit = !!line
  const queryClient = useQueryClient()
  const createMutation = useCreateProductionLine()
  const updateMutation = useUpdateProductionLine()

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CreateProductionLineDto & { capacity: number; currentUtilization: number }>({
    defaultValues: {
      plantId: plantId,
      name: '',
      code: '',
      status: 'ACTIVE',
      capacity: 100,
      currentUtilization: 0,
      description: '',
    },
  })

  useEffect(() => {
    if (line) {
      reset({
        plantId: line.plantId,
        name: line.name,
        code: line.code,
        status: line.status,
        capacity: line.capacity,
        currentUtilization: line.currentUtilization,
        description: line.description || '',
      })
    } else {
      reset({
        plantId: plantId,
        name: '',
        code: '',
        status: 'ACTIVE',
        capacity: 100,
        currentUtilization: 0,
        description: '',
      })
    }
  }, [line, plantId, reset])

  const onSubmit = async (data: CreateProductionLineDto & { capacity: number; currentUtilization: number }) => {
    try {
      const cleanedData: CreateProductionLineDto = {
        ...data,
        description: data.description?.trim() || undefined,
      }

      if (isEdit && line) {
        await updateMutation.mutateAsync({ id: line.id, data: cleanedData })
        toast.success('Production line updated successfully')
      } else {
        await createMutation.mutateAsync(cleanedData)
        toast.success('Production line created successfully')
      }
      queryClient.invalidateQueries({ queryKey: ['production-lines'] })
      queryClient.invalidateQueries({ queryKey: ['plants', plantId] })
      onClose()
      reset()
    } catch (error: any) {
      console.error('Error saving production line:', error)
      toast.error(error.response?.data?.message || `Failed to ${isEdit ? 'update' : 'create'} production line`)
    }
  }

  const isLoading = createMutation.isPending || updateMutation.isPending

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white">
        <DialogHeader>
          <DialogTitle className="text-gray-900 text-xl font-semibold">
            {isEdit ? 'Edit Production Line' : 'Add New Production Line'}
          </DialogTitle>
          <DialogDescription className="text-gray-600">
            {isEdit ? 'Update production line information' : 'Create a new production line for this plant'}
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
                {...register('name', { required: 'Production line name is required' })}
                placeholder="Enter production line name"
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
                {...register('code', { required: 'Production line code is required' })}
                placeholder="LINE-001"
                className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500 font-mono"
              />
              {errors.code && (
                <p className="text-sm text-red-600 mt-1">{errors.code.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="status" className="text-gray-700 font-medium">
                Status <span className="text-red-500">*</span>
              </Label>
              <Select
                value={watch('status') || 'ACTIVE'}
                onValueChange={(value) => setValue('status', value as ProductionLineStatus, { shouldValidate: true })}
              >
                <SelectTrigger className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="INACTIVE">Inactive</SelectItem>
                  <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                  <SelectItem value="IDLE">Idle</SelectItem>
                </SelectContent>
              </Select>
              {errors.status && (
                <p className="text-sm text-red-600 mt-1">{errors.status.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="capacity" className="text-gray-700 font-medium">
                Capacity (units/hr) <span className="text-red-500">*</span>
              </Label>
              <Input
                id="capacity"
                type="number"
                {...register('capacity', { 
                  required: 'Capacity is required',
                  min: { value: 1, message: 'Capacity must be greater than 0' },
                  valueAsNumber: true,
                })}
                placeholder="100"
                className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
              {errors.capacity && (
                <p className="text-sm text-red-600 mt-1">{errors.capacity.message}</p>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="currentUtilization" className="text-gray-700 font-medium">
              Current Utilization (%)
            </Label>
            <Input
              id="currentUtilization"
              type="number"
              {...register('currentUtilization', { 
                min: { value: 0, message: 'Utilization must be 0 or greater' },
                max: { value: 100, message: 'Utilization cannot exceed 100%' },
                valueAsNumber: true,
              })}
              placeholder="0"
              className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
            />
            {errors.currentUtilization && (
              <p className="text-sm text-red-600 mt-1">{errors.currentUtilization.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="description" className="text-gray-700 font-medium">
              Description
            </Label>
            <Textarea
              id="description"
              {...register('description')}
              placeholder="Enter production line description..."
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
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {isEdit ? 'Updating...' : 'Creating...'}
                </>
              ) : (
                isEdit ? 'Update Line' : 'Create Line'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

