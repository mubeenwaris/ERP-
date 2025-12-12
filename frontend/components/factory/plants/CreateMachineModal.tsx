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
import { useCreateMachine, useUpdateMachine, type CreateMachineDto, type Machine, type MachineStatus, type ProductionLine } from '@/hooks/usePlants'
import { useProductionLines } from '@/hooks/usePlants'
import { Loader2 } from 'lucide-react'

interface CreateMachineModalProps {
  isOpen: boolean
  onClose: () => void
  machine?: Machine | null
  plantId: string
}

export function CreateMachineModal({
  isOpen,
  onClose,
  machine,
  plantId,
}: CreateMachineModalProps) {
  const isEdit = !!machine
  const queryClient = useQueryClient()
  const createMutation = useCreateMachine()
  const updateMutation = useUpdateMachine()

  // Get production lines for this plant
  const { data: productionLinesData } = useProductionLines({ plantId, limit: 100 })
  const productionLines = productionLinesData?.data || []

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CreateMachineDto & { maintenanceInterval?: number }>({
    defaultValues: {
      plantId: plantId,
      productionLineId: undefined,
      name: '',
      code: '',
      type: '',
      manufacturer: '',
      model: '',
      serialNumber: '',
      status: 'OPERATIONAL',
      maintenanceInterval: undefined,
      description: '',
    },
  })

  useEffect(() => {
    if (machine) {
      reset({
        plantId: machine.plantId,
        productionLineId: machine.productionLineId || undefined,
        name: machine.name,
        code: machine.code,
        type: machine.type,
        manufacturer: machine.manufacturer || '',
        model: machine.model || '',
        serialNumber: machine.serialNumber || '',
        status: machine.status,
        lastMaintenanceDate: machine.lastMaintenanceDate || undefined,
        nextMaintenanceDate: machine.nextMaintenanceDate || undefined,
        maintenanceInterval: machine.maintenanceInterval || undefined,
        description: machine.description || '',
      })
    } else {
      reset({
        plantId: plantId,
        productionLineId: undefined,
        name: '',
        code: '',
        type: '',
        manufacturer: '',
        model: '',
        serialNumber: '',
        status: 'OPERATIONAL',
        maintenanceInterval: undefined,
        description: '',
      })
    }
  }, [machine, plantId, reset])

  const onSubmit = async (data: CreateMachineDto & { maintenanceInterval?: number }) => {
    try {
      const cleanedData: CreateMachineDto = {
        ...data,
        productionLineId: data.productionLineId || undefined,
        manufacturer: data.manufacturer?.trim() || undefined,
        model: data.model?.trim() || undefined,
        serialNumber: data.serialNumber?.trim() || undefined,
        description: data.description?.trim() || undefined,
        lastMaintenanceDate: data.lastMaintenanceDate || undefined,
        nextMaintenanceDate: data.nextMaintenanceDate || undefined,
        maintenanceInterval: data.maintenanceInterval || undefined,
      }

      if (isEdit && machine) {
        await updateMutation.mutateAsync({ id: machine.id, data: cleanedData })
        toast.success('Machine updated successfully')
      } else {
        await createMutation.mutateAsync(cleanedData)
        toast.success('Machine created successfully')
      }
      queryClient.invalidateQueries({ queryKey: ['machines'] })
      queryClient.invalidateQueries({ queryKey: ['plants', plantId] })
      onClose()
      reset()
    } catch (error: any) {
      console.error('Error saving machine:', error)
      toast.error(error.response?.data?.message || `Failed to ${isEdit ? 'update' : 'create'} machine`)
    }
  }

  const isLoading = createMutation.isPending || updateMutation.isPending

  const machineTypes = [
    'CNC Machine',
    'Assembly Machine',
    'Packaging Machine',
    'Quality Control',
    'Testing Equipment',
    'Cutting Machine',
    'Welding Machine',
    'Painting Machine',
    'Inspection Equipment',
    'Other',
  ]

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-white">
        <DialogHeader>
          <DialogTitle className="text-gray-900 text-xl font-semibold">
            {isEdit ? 'Edit Machine' : 'Add New Machine'}
          </DialogTitle>
          <DialogDescription className="text-gray-600">
            {isEdit ? 'Update machine information' : 'Create a new machine for this plant'}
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
                {...register('name', { required: 'Machine name is required' })}
                placeholder="Enter machine name"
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
                {...register('code', { required: 'Machine code is required' })}
                placeholder="MACHINE-001"
                className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500 font-mono"
              />
              {errors.code && (
                <p className="text-sm text-red-600 mt-1">{errors.code.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="type" className="text-gray-700 font-medium">
                Type <span className="text-red-500">*</span>
              </Label>
              <Select
                value={watch('type') || ''}
                onValueChange={(value) => setValue('type', value, { shouldValidate: true })}
              >
                <SelectTrigger className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500">
                  <SelectValue placeholder="Select machine type" />
                </SelectTrigger>
                <SelectContent>
                  {machineTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.type && (
                <p className="text-sm text-red-600 mt-1">{errors.type.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="status" className="text-gray-700 font-medium">
                Status <span className="text-red-500">*</span>
              </Label>
              <Select
                value={watch('status') || 'OPERATIONAL'}
                onValueChange={(value) => setValue('status', value as MachineStatus, { shouldValidate: true })}
              >
                <SelectTrigger className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="OPERATIONAL">Operational</SelectItem>
                  <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                  <SelectItem value="IDLE">Idle</SelectItem>
                  <SelectItem value="BREAKDOWN">Breakdown</SelectItem>
                </SelectContent>
              </Select>
              {errors.status && (
                <p className="text-sm text-red-600 mt-1">{errors.status.message}</p>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="productionLineId" className="text-gray-700 font-medium">
              Production Line
            </Label>
            <Select
              value={watch('productionLineId') || 'none'}
              onValueChange={(value) => setValue('productionLineId', value === 'none' ? undefined : value, { shouldValidate: true })}
            >
              <SelectTrigger className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500">
                <SelectValue placeholder="Select production line" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No Production Line</SelectItem>
                {productionLines.map((line: ProductionLine) => (
                  <SelectItem key={line.id} value={line.id}>
                    {line.name} ({line.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="manufacturer" className="text-gray-700 font-medium">
                Manufacturer
              </Label>
              <Input
                id="manufacturer"
                {...register('manufacturer')}
                placeholder="Enter manufacturer"
                className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
            </div>
            <div>
              <Label htmlFor="model" className="text-gray-700 font-medium">
                Model
              </Label>
              <Input
                id="model"
                {...register('model')}
                placeholder="Enter model"
                className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
            </div>
            <div>
              <Label htmlFor="serialNumber" className="text-gray-700 font-medium">
                Serial Number
              </Label>
              <Input
                id="serialNumber"
                {...register('serialNumber')}
                placeholder="Enter serial number"
                className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="lastMaintenanceDate" className="text-gray-700 font-medium">
                Last Maintenance
              </Label>
              <Input
                id="lastMaintenanceDate"
                type="date"
                {...register('lastMaintenanceDate')}
                className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
            </div>
            <div>
              <Label htmlFor="nextMaintenanceDate" className="text-gray-700 font-medium">
                Next Maintenance
              </Label>
              <Input
                id="nextMaintenanceDate"
                type="date"
                {...register('nextMaintenanceDate')}
                className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
            </div>
            <div>
              <Label htmlFor="maintenanceInterval" className="text-gray-700 font-medium">
                Maintenance Interval (days)
              </Label>
              <Input
                id="maintenanceInterval"
                type="number"
                {...register('maintenanceInterval', { 
                  min: { value: 1, message: 'Interval must be at least 1 day' },
                  valueAsNumber: true,
                })}
                placeholder="30"
                className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
              {errors.maintenanceInterval && (
                <p className="text-sm text-red-600 mt-1">{errors.maintenanceInterval.message}</p>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="description" className="text-gray-700 font-medium">
              Description
            </Label>
            <Textarea
              id="description"
              {...register('description')}
              placeholder="Enter machine description..."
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
                isEdit ? 'Update Machine' : 'Create Machine'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

