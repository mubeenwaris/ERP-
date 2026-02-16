'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { toast } from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useCreateProduct } from '@/hooks/useProducts'
import { useCategories, useUOMs } from '@/hooks/useMasterData'
import { ArrowLeft, Loader2, Save, Package } from 'lucide-react'

// Temp dummy suppliers until Supplier module is fully integrated
const dummySuppliers = [
  { id: 'sup-1', name: 'MetalCorp Inc.' },
  { id: 'sup-2', name: 'ElectroParts Ltd.' },
  { id: 'sup-3', name: 'Polymer Solutions' },
]

interface ProductFormData {
  code: string
  name: string
  description?: string
  categoryId: string
  uom: string
  unitCost: number
  unitPrice: number
  reorderLevel: number
  supplierId?: string
}

export default function AddProductPage() {
  const router = useRouter()
  const createMutation = useCreateProduct()
  const { data: categories } = useCategories()
  const { data: uoms } = useUOMs()

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ProductFormData>({
    defaultValues: {
      code: '',
      name: '',
      description: '',
      categoryId: '',
      uom: '', // Will be set to UOM ID when selected
      unitCost: 0,
      unitPrice: 0,
      reorderLevel: 10,
      supplierId: 'none',
    },
  })

  const onSubmit = async (data: ProductFormData) => {
    try {
      // Find UOM by name or ID to get the actual UOM ID
      const selectedUOM = (uoms as any[])?.find((u: any) => u.id === data.uom || u.name === data.uom)
      if (!selectedUOM) {
        toast.error('Please select a valid Unit of Measure')
        return
      }

      // Map frontend form data to backend DTO format
      const backendPayload = {
        sku: data.code, // Frontend uses 'code', backend expects 'sku'
        name: data.name,
        categoryId: data.categoryId || undefined,
        uomId: selectedUOM.id, // Backend expects UOM ID, not name
        description: data.description || undefined,
        costPrice: data.unitCost || 0, // Frontend uses 'unitCost', backend expects 'costPrice'
        sellingPrice: data.unitPrice || 0, // Frontend uses 'unitPrice', backend expects 'sellingPrice'
        reorderLevel: data.reorderLevel || 0,
        minStock: 0, // Default min stock
        supplierId: data.supplierId === 'none' ? undefined : data.supplierId,
        supplierName: dummySuppliers.find(s => s.id === data.supplierId)?.name || undefined,
        isActive: true,
      }

      await createMutation.mutateAsync(backendPayload)
      // Small delay to ensure toast and cache updates are visible
      await new Promise(resolve => setTimeout(resolve, 500))
      router.push('/dashboard/products')
    } catch (error: any) {
      console.error('Error creating product:', error)
      // Error handling is managed by the hook
    }
  }

  const isLoading = createMutation.isPending

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          onClick={() => router.push('/dashboard/products')}
          className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <Package className="h-8 w-8 text-green-600" />
            Add Product
          </h1>
          <p className="text-gray-600 mt-1">Create a new item in the master catalog</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column: Basic Info */}
          <div className="space-y-6">
            <Card className="bg-white border-gray-200 shadow-sm">
              <CardHeader>
                <CardTitle className="text-gray-900">Basic Information</CardTitle>
                <CardDescription>Identification details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="code" className="text-gray-700 font-medium">
                    Product Code <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="code"
                    {...register('code', { required: 'Product Code is required' })}
                    placeholder="e.g. P-1001"
                    className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  />
                  {errors.code && (
                    <p className="text-sm text-red-600 mt-1">{errors.code.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="name" className="text-gray-700 font-medium">
                    Product Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="name"
                    {...register('name', { required: 'Product Name is required' })}
                    placeholder="e.g. Steel Component A"
                    className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  />
                  {errors.name && (
                    <p className="text-sm text-red-600 mt-1">{errors.name.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="category" className="text-gray-700 font-medium">
                    Category <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={watch('categoryId')}
                    onValueChange={(value) => setValue('categoryId', value, { shouldValidate: true })}
                  >
                    <SelectTrigger className="mt-1.5 h-11 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories?.map((cat: any) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.name} ({cat.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <input
                    type="hidden"
                    {...register('categoryId', { required: 'Category is required' })}
                  />
                  {errors.categoryId && (
                    <p className="text-sm text-red-600 mt-1">{errors.categoryId.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="description" className="text-gray-700 font-medium">
                    Description
                  </Label>
                  <Textarea
                    id="description"
                    {...register('description')}
                    placeholder="Product specifications..."
                    rows={4}
                    className="mt-1.5 border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Details */}
          <div className="space-y-6">
            <Card className="bg-white border-gray-200 shadow-sm">
              <CardHeader>
                <CardTitle className="text-gray-900">Commercial & Inventory</CardTitle>
                <CardDescription>Pricing and stock settings</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="uom" className="text-gray-700 font-medium">
                      Unit of Measure <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={watch('uom')}
                      onValueChange={(value) => setValue('uom', value)}
                    >
                      <SelectTrigger className="mt-1.5 h-11 border-gray-300">
                        <SelectValue placeholder="Select UOM" />
                      </SelectTrigger>
                      <SelectContent>
                        {(uoms as any[])?.filter((u: any, index: number, self: any[]) =>
                          // Remove duplicates based on name+code combination
                          index === self.findIndex((u2: any) => u2.name === u.name && u2.code === u.code)
                        ).map((u: any, index: number) => (
                          <SelectItem key={`uom-${u.id || `${u.code}-${u.name}`}-${index}`} value={u.id}>
                            {u.name} ({u.code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="reorderLevel" className="text-gray-700 font-medium">
                      Reorder Level
                    </Label>
                    <Input
                      id="reorderLevel"
                      type="number"
                      {...register('reorderLevel', { valueAsNumber: true })}
                      className="mt-1.5 h-11 border-gray-300"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="unitCost" className="text-gray-700 font-medium">
                      Cost Price ($)
                    </Label>
                    <Input
                      id="unitCost"
                      type="number"
                      step="0.01"
                      {...register('unitCost', { valueAsNumber: true, min: 0 })}
                      className="mt-1.5 h-11 border-gray-300"
                    />
                  </div>
                  <div>
                    <Label htmlFor="unitPrice" className="text-gray-700 font-medium">
                      Selling Price ($)
                    </Label>
                    <Input
                      id="unitPrice"
                      type="number"
                      step="0.01"
                      {...register('unitPrice', { valueAsNumber: true, min: 0 })}
                      className="mt-1.5 h-11 border-gray-300"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="supplierId" className="text-gray-700 font-medium">
                    Preferred Supplier
                  </Label>
                  <Select
                    value={watch('supplierId') || 'none'}
                    onValueChange={(value) => setValue('supplierId', value === 'none' ? undefined : value)}
                  >
                    <SelectTrigger className="mt-1.5 h-11 border-gray-300">
                      <SelectValue placeholder="No supplier selected" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No supplier selected</SelectItem>
                      {dummySuppliers.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="flex items-center justify-end gap-4 pt-6 border-t border-gray-200 mt-6">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push('/dashboard/products')}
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
                Save Product
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  )
}
