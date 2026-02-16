'use client'

import { useState } from 'react'
import {
  Plus,
  Search,
  MapPin,
  MoreVertical,
  Trash2,
  Edit
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { toast } from 'react-hot-toast'
import { useForm } from 'react-hook-form'
import { Loader2 } from 'lucide-react'

// Locations Hook (Inline for simplicity as it's single usage here)
const USE_DUMMY_DATA = process.env.NEXT_PUBLIC_USE_DUMMY_DATA === 'true'

function useLocations() {
  return useQuery({
    queryKey: ['master-locations'],
    queryFn: async () => {
      if (USE_DUMMY_DATA) {
        return [
          { id: 'loc-1', name: 'Main Warehouse', address: '123 Main St' },
          { id: 'loc-2', name: 'Production Floor A', address: '456 Production Ave' },
          { id: 'loc-3', name: 'Dispatch Dock', address: '789 Dispatch Rd' },
        ]
      }
      const { data: response } = await apiClient.get('/locations')
      // Backend ResponseInterceptor wraps: { success: true, data: { data: [...], meta: {...} }, message: "..." }
      // Extract the actual data from the wrapped response
      const responseData = response?.data || response
      // Backend returns paginated response, extract data array
      if (responseData && Array.isArray(responseData)) {
        return responseData
      } else if (responseData?.data && Array.isArray(responseData.data)) {
        return responseData.data
      }
      return []
    }
  })
}

function useCreateLocation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: any) => {
      if (USE_DUMMY_DATA) return { ...data, id: `loc-${Date.now()}` }
      // Backend only expects name and address (optional)
      const backendPayload = {
        name: data.name,
        address: data.address || undefined
      }
      const { data: response } = await apiClient.post('/locations', backendPayload)
      // Extract data from wrapped response: { success: true, data: {...}, message: "..." }
      return response?.data || response
    },
    onSuccess: async (newLocation) => {
      // Optimistically update all location queries with the new location
      queryClient.setQueriesData({ queryKey: ['master-locations'] }, (oldData: any) => {
        if (!oldData) return oldData
        
        // Handle different response structures
        const dataArray = Array.isArray(oldData) ? oldData : []
        
        // Check if location already exists (avoid duplicates)
        if (dataArray.some((l: any) => l.id === newLocation?.id)) {
          return oldData
        }
        
        // Add new location to the beginning of the array
        return [newLocation, ...dataArray]
      })
      
      // Invalidate and refetch all location queries
      await queryClient.invalidateQueries({ queryKey: ['master-locations'] })
      // Explicitly refetch to ensure UI updates
      await queryClient.refetchQueries({ queryKey: ['master-locations'] })
      toast.success('Location created')
    },
    onError: (error: any) => {
      const message = error?.response?.data?.message || error?.message || 'Failed to create location'
      toast.error(Array.isArray(message) ? message[0] : message)
    }
  })
}

function useDeleteLocation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      if (USE_DUMMY_DATA) return true
      await apiClient.delete(`/locations/${id}`)
    },
    onSuccess: async () => {
      // Invalidate and refetch all location queries
      await queryClient.invalidateQueries({ queryKey: ['master-locations'] })
      // Explicitly refetch to ensure UI updates
      await queryClient.refetchQueries({ queryKey: ['master-locations'] })
      toast.success('Location deleted')
    },
    onError: (error: any) => {
      const message = error?.response?.data?.message || error?.message || 'Failed to delete location'
      toast.error(Array.isArray(message) ? message[0] : message)
    }
  })
}

interface CreateLocationForm {
  name: string
  address?: string
}

export default function LocationsPage() {
  const [search, setSearch] = useState('')
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const { data: locations, isLoading } = useLocations()
  const createMutation = useCreateLocation()
  const deleteMutation = useDeleteLocation()

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CreateLocationForm>()

  const filteredLocations = locations?.filter((l: any) =>
    l.name.toLowerCase().includes(search.toLowerCase()) ||
    (l.address && l.address.toLowerCase().includes(search.toLowerCase()))
  ) || []

  const onSubmit = async (data: CreateLocationForm) => {
    try {
      await createMutation.mutateAsync(data)
      setIsCreateOpen(false)
      reset()
    } catch (error) {
      console.error('Failed to create location', error)
    }
  }

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this location?')) {
      await deleteMutation.mutateAsync(id)
    }
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Locations</h2>
          <p className="text-gray-500">Master list of physical facility zones.</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="bg-green-600 hover:bg-green-700 text-white">
              <Plus className="mr-2 h-4 w-4" /> Add Location
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Add Location</DialogTitle>
              <DialogDescription>
                Define a new physical area.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name <span className="text-red-500">*</span></Label>
                <Input
                  id="name"
                  {...register('name', { required: 'Name is required' })}
                  placeholder="e.g. Main Warehouse"
                />
                {errors.name && <span className="text-sm text-red-500">{errors.name.message}</span>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  {...register('address')}
                  placeholder="e.g. 123 Main St, City, State"
                />
                {errors.address && <span className="text-sm text-red-500">{errors.address.message}</span>}
              </div>
              <DialogFooter>
                <Button type="submit" disabled={createMutation.isPending} className="bg-green-600 hover:bg-green-700 text-white">
                  {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Create
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2 max-w-sm">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
              <Input
                placeholder="Search locations..."
                className="pl-8 bg-gray-50 border-gray-200"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-gray-200 overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead className="font-semibold text-gray-900">Name</TableHead>
                  <TableHead className="font-semibold text-gray-900">Address</TableHead>
                  <TableHead className="text-right font-semibold text-gray-900">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={3} className="h-24 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-green-600 border-t-transparent"></div>
                        <span>Loading locations...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredLocations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="h-24 text-center text-gray-500">
                      No locations found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredLocations.map((loc: any) => (
                    <TableRow key={loc.id} className="hover:bg-gray-50 transition-colors">
                      <TableCell className="font-medium text-gray-900 flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-gray-400" />
                        {loc.name}
                      </TableCell>
                      <TableCell className="text-gray-600">
                        {loc.address || '-'}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreVertical className="h-4 w-4 text-gray-500" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="bg-white border-gray-200">
                            <DropdownMenuItem
                              onClick={() => handleDelete(loc.id)}
                              className="cursor-pointer text-red-600 focus:text-red-700 focus:bg-red-50"
                            >
                              <Trash2 className="mr-2 h-4 w-4" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
