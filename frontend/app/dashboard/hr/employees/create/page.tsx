'use client'

import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { apiClient } from '@/lib/api-client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export default function CreateEmployeePage() {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)
  const [managers, setManagers] = useState([])
  const [form, setForm] = useState<{
    employeeCode: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    dateOfJoining: string;
    managerId: string | null;
  }>({
    employeeCode: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dateOfJoining: new Date().toISOString().slice(0, 10),
    managerId: null,
  })

  // Fetch managers on component mount
  useEffect(() => {
    const fetchManagers = async () => {
      try {
        const response = await apiClient.get('/hr/core/employees/managers')
        console.log('Raw managers response:', response)
        console.log('Response data:', response.data)
        console.log('Response type:', typeof response.data)
        console.log('Is array?', Array.isArray(response.data))
        
        // Handle different response formats
        let managersData = response.data;
        if (response.data?.data) {
          managersData = response.data.data;
        }
        
        console.log('Final managers data:', managersData)
        console.log('Final managers type:', typeof managersData)
        console.log('Final managers is array?', Array.isArray(managersData))
        
        setManagers(managersData || [])
      } catch (error) {
        console.error('Failed to fetch managers:', error)
      }
    }
    fetchManagers()
  }, [])

  const handleChange = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }))
  }

  const handleManagerChange = (value: string | null) => {
    setForm((prev) => ({ ...prev, managerId: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    console.log('Submitting form:', form)
    try {
      const response = await apiClient.post('/hr/core/employees', {
        ...form,
        managerId: form.managerId, // Already null if not selected
        dateOfJoining: new Date(form.dateOfJoining).toISOString(),
      })
      console.log('Employee created successfully:', response.data)
      router.push('/dashboard/hr/employees')
    } catch (error) {
      const err = error as any
      console.error('Failed to create employee', err)
      if (err.response?.data?.message) {
        console.error('Error message:', err.response.data.message)
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <h2 className="text-3xl font-bold tracking-tight text-gray-900">Add Employee</h2>
      <Card className="bg-white border-gray-200 shadow-sm max-w-2xl">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-900">
            Basic Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="employeeCode">Employee Code</Label>
                <Input
                  id="employeeCode"
                  value={form.employeeCode}
                  onChange={handleChange('employeeCode')}
                  required
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="dateOfJoining">Date of Joining</Label>
                <Input
                  id="dateOfJoining"
                  type="date"
                  value={form.dateOfJoining}
                  onChange={handleChange('dateOfJoining')}
                  required
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  value={form.firstName}
                  onChange={handleChange('firstName')}
                  required
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  value={form.lastName}
                  onChange={handleChange('lastName')}
                  required
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange('email')}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={form.phone}
                  onChange={handleChange('phone')}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="managerId">Manager</Label>
                <Select
                  value={form.managerId || undefined}
                  onValueChange={handleManagerChange}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select Manager" />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.isArray(managers) && managers.map((manager: any) => (
                      <SelectItem key={manager.id} value={manager.id}>
                        {manager.firstName} {manager.lastName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push('/dashboard/hr/employees')}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-green-600 hover:bg-green-700 text-white"
                disabled={submitting}
              >
                {submitting ? 'Saving...' : 'Save Employee'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

