"use client"

import { useEffect, useState } from 'react'
import { toast } from 'react-hot-toast'
import { apiClient } from '@/lib/api-client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

type Manager = {
  id: string
  employeeCode: string
  firstName: string
  lastName: string
  email?: string
  department?: { id: string; name: string } | null
  position?: { id: string; title: string } | null
  status: string
  assignedEmployeesCount?: number
}

type Employee = {
  id: string
  employeeCode: string
  firstName: string
  lastName: string
}

export default function ManagersPage() {
  const [managers, setManagers] = useState<Manager[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingManager, setEditingManager] = useState<Manager | null>(null)
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState({
    employeeId: '',
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      
      // Load all employees and filter managers on frontend (temporary workaround)
      const employeesRes = await apiClient.get(`/hr/core/employees?t=${Date.now()}`)
      console.log('Raw employees response:', employeesRes.data)
      
      const employeesData = Array.isArray(employeesRes.data) ? employeesRes.data : 
                           Array.isArray(employeesRes.data?.data) ? employeesRes.data.data :
                           Array.isArray(employeesRes.data?.data?.data) ? employeesRes.data.data.data : []
      
      console.log('Processed employees data:', employeesData)
      setEmployees(employeesData)
      
      // Filter to only show employees who are assigned as managers to others
      const managersData = employeesData.filter((emp: any) => 
        employeesData.some((other: any) => other.managerId === emp.id)
      )
      
      console.log('Filtered managers data:', managersData)
      
      // Count assigned employees for each manager
      const managersWithCount = managersData.map((manager: any) => ({
        ...manager,
        assignedEmployeesCount: employeesData.filter((emp: any) => emp.managerId === manager.id).length
      }))
      
      console.log('Managers with count:', managersWithCount)
      setManagers(managersWithCount)
    } catch (error) {
      console.error('Failed to load data', error)
      toast.error('Failed to load managers')
    } finally {
      setLoading(false)
    }
  }

  const handleOpenDialog = (manager?: Manager) => {
    if (manager) {
      setEditingManager(manager)
      setFormData({ employeeId: manager.id })
    } else {
      setEditingManager(null)
      setFormData({ employeeId: '' })
    }
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!formData.employeeId) {
      toast.error('Please select an employee')
      return
    }

    setSaving(true)
    try {
      // To make someone a manager, we need to assign them as manager to at least one employee
      // For now, let's assign them to the first employee that doesn't have a manager
      const employeesRes = await apiClient.get(`/hr/core/employees?t=${Date.now()}`)
      const employeesData = Array.isArray(employeesRes.data) ? employeesRes.data : 
                           Array.isArray(employeesRes.data?.data) ? employeesRes.data.data :
                           Array.isArray(employeesRes.data?.data?.data) ? employeesRes.data.data.data : []
      
      // Find an employee without a manager (and not the selected employee)
      const employeeWithoutManager = employeesData.find((emp: any) => 
        !emp.managerId && emp.id !== formData.employeeId
      )
      
      if (!employeeWithoutManager) {
        toast.error('No available employees found to assign this manager to')
        return
      }
      
      // Assign the selected employee as manager to this employee
      await apiClient.post(`/hr/core/employees/${employeeWithoutManager.id}/assign-manager`, {
        managerId: formData.employeeId
      })
      
      const selectedEmployee = employees.find(emp => emp.id === formData.employeeId)
      toast.success(`${selectedEmployee?.firstName} ${selectedEmployee?.lastName} is now designated as a manager`)
      
      setDialogOpen(false)
      loadData() // Reload data to update the list
    } catch (error) {
      console.error('Failed to save manager', error)
      toast.error('Failed to save manager')
    } finally {
      setSaving(false)
    }
  }

  const handleRemoveManager = async (manager: Manager) => {
    if (!confirm(`Are you sure you want to remove ${manager.firstName} ${manager.lastName} as a manager?`)) {
      return
    }

    try {
      // To remove someone as a manager, we need to remove their manager assignment from all employees
      const employeesRes = await apiClient.get(`/hr/core/employees?t=${Date.now()}`)
      const employeesData = Array.isArray(employeesRes.data) ? employeesRes.data : 
                           Array.isArray(employeesRes.data?.data) ? employeesRes.data.data :
                           Array.isArray(employeesRes.data?.data?.data) ? employeesRes.data.data.data : []
      
      // Find all employees that have this manager
      const employeesWithThisManager = employeesData.filter((emp: any) => 
        emp.managerId === manager.id
      )
      
      // Remove manager assignment from all these employees
      await Promise.all(employeesWithThisManager.map(async (emp: any) => {
        await apiClient.post(`/hr/core/employees/${emp.id}/assign-manager`, {
          managerId: null
        })
      }))
      
      toast.success(`${manager.firstName} ${manager.lastName} is no longer designated as a manager`)
      loadData()
    } catch (error) {
      console.error('Failed to remove manager', error)
      toast.error('Failed to remove manager')
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return <Badge className="bg-green-100 text-green-800">Active</Badge>
      case 'INACTIVE':
        return <Badge className="bg-gray-100 text-gray-800">Inactive</Badge>
      default:
        return <Badge className="bg-gray-100 text-gray-800">{status}</Badge>
    }
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Managers</h2>
        <Button onClick={() => handleOpenDialog()}>
          Add Manager
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Manager List</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-8 text-center text-gray-500">
              Loading managers...
            </div>
          ) : managers.length === 0 ? (
            <div className="py-8 text-center text-gray-500">
              No managers found. Click "Add Manager" to designate an employee as a manager.
            </div>
          ) : (
            <div className="space-y-4">
              {managers.map((manager) => (
                <div key={manager.id} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">
                          {manager.employeeCode} - {manager.firstName} {manager.lastName}
                        </span>
                        {getStatusBadge(manager.status)}
                      </div>
                      
                      {manager.email && (
                        <div className="text-sm text-gray-600">
                          <strong>Email:</strong> {manager.email}
                        </div>
                      )}
                      
                      {manager.department && (
                        <div className="text-sm text-gray-600">
                          <strong>Department:</strong> {manager.department.name}
                        </div>
                      )}
                      
                      {manager.position && (
                        <div className="text-sm text-gray-600">
                          <strong>Position:</strong> {manager.position.title}
                        </div>
                      )}
                      
                      <div className="text-sm text-gray-600">
                        <strong>Assigned Employees:</strong> {manager.assignedEmployeesCount || 0}
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenDialog(manager)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleRemoveManager(manager)}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Manager Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>{editingManager ? 'Edit Manager' : 'Add Manager'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label className="text-sm font-medium">Select Employee</Label>
              <Select
                value={formData.employeeId}
                onValueChange={(value) => setFormData({ employeeId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select an employee to designate as manager" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((employee) => (
                    <SelectItem key={employee.id} value={employee.id}>
                      {employee.employeeCode} - {employee.firstName} {employee.lastName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving || !formData.employeeId}
            >
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
