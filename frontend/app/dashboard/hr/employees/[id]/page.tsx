'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { toast } from 'react-hot-toast'
import { apiClient } from '@/lib/api-client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

type EmployeeDetail = {
  id: string
  employeeCode: string
  firstName: string
  lastName: string
  email?: string | null
  phone?: string | null
  status: string
  dateOfJoining: string
  department?: { id: string; name: string } | null
  position?: { id: string; title: string } | null
  grade?: { id: string; name: string } | null
  orgUnit?: { id: string; name: string } | null
  manager?: {
    id: string
    employeeCode: string
    firstName: string
    lastName: string
  } | null
}

type Department = {
  id: string
  name: string
}

type Position = {
  id: string
  title: string
}

type EmployeeOption = {
  id: string
  employeeCode: string
  firstName: string
  lastName: string
}

export default function EmployeeDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const [employee, setEmployee] = useState<EmployeeDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [departments, setDepartments] = useState<Department[]>([])
  const [deptDialogOpen, setDeptDialogOpen] = useState(false)
  const [savingDept, setSavingDept] = useState(false)
  const [selectedDeptId, setSelectedDeptId] = useState<string | undefined>()
  const [positions, setPositions] = useState<Position[]>([])
  const [positionDialogOpen, setPositionDialogOpen] = useState(false)
  const [savingPosition, setSavingPosition] = useState(false)
  const [selectedPositionId, setSelectedPositionId] = useState<string | undefined>()
  const [managerDialogOpen, setManagerDialogOpen] = useState(false)
  const [savingManager, setSavingManager] = useState(false)
  const [managerOptions, setManagerOptions] = useState<EmployeeOption[]>([])
  const [selectedManagerId, setSelectedManagerId] = useState<string | undefined>()
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [savingEdit, setSavingEdit] = useState(false)
  const [editForm, setEditForm] = useState({
    employeeCode: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dateOfJoining: '',
    status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE' | 'TERMINATED' | 'ONBOARDING',
  })

  useEffect(() => {
    const fetchEmployee = async () => {
      if (!params?.id) return
      setLoading(true)
      try {
        const res = await apiClient.get<EmployeeDetail>(`/hr/core/employees/${params.id}`)
        const emp = res.data as any
        setEmployee(emp)
        setSelectedDeptId(emp?.department?.id)
      } catch (error) {
        console.error('Failed to load employee', error)
      } finally {
        setLoading(false)
      }
    }
    fetchEmployee()
  }, [params?.id])

  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const res = await apiClient.get<Department[] | { data: Department[] } | any>('/hr/core/departments')
        const payload: any = res.data
        if (Array.isArray(payload)) {
          setDepartments(payload)
        } else if (Array.isArray(payload?.data)) {
          setDepartments(payload.data)
        } else if (Array.isArray(payload?.data?.data)) {
          setDepartments(payload.data.data)
        } else {
          setDepartments([])
        }
      } catch (error) {
        console.error('Failed to load departments', error)
        setDepartments([])
      }
    }

    const fetchPositions = async () => {
      try {
        const res = await apiClient.get<Position[] | { data: Position[] } | any>('/hr/core/positions')
        const payload: any = res.data
        if (Array.isArray(payload)) {
          setPositions(payload)
        } else if (Array.isArray(payload?.data)) {
          setPositions(payload.data)
        } else if (Array.isArray(payload?.data?.data)) {
          setPositions(payload.data.data)
        } else {
          setPositions([])
        }
      } catch (error) {
        console.error('Failed to load positions', error)
        setPositions([])
      }
    }

    const fetchManagers = async () => {
      try {
        // Use employees endpoint and filter managers on frontend (temporary workaround)
        const res = await apiClient.get(`/hr/core/employees?t=${Date.now()}`)
        console.log('Employees API response for managers:', res.data)
        
        const employeesData = Array.isArray(res.data) ? res.data : 
                             Array.isArray(res.data?.data) ? res.data.data :
                             Array.isArray(res.data?.data?.data) ? res.data.data.data : []
        
        console.log('Processed employees for managers:', employeesData)
        
        // Filter to only show employees who are assigned as managers to others
        const managers = employeesData.filter((emp: any) => 
          employeesData.some((other: any) => other.managerId === emp.id)
        )
        
        console.log('Filtered managers for dropdown:', managers)
        console.log('Setting manager options to:', managers.map((e: any) => ({
            id: e.id,
            employeeCode: e.employeeCode,
            firstName: e.firstName,
            lastName: e.lastName,
          })))
        setManagerOptions(
          managers.map((e: any) => ({
            id: e.id,
            employeeCode: e.employeeCode,
            firstName: e.firstName,
            lastName: e.lastName,
          })),
        )
        console.log('Manager options after set:', managerOptions)
      } catch (error) {
        console.error('Failed to load managers', error)
        toast.error('Failed to load managers')
        setManagerOptions([])
      }
    }

    if (deptDialogOpen && departments.length === 0) {
      fetchDepartments()
    }
    if (positionDialogOpen && positions.length === 0) {
      fetchPositions()
    }
    if (managerDialogOpen && managerOptions.length === 0) {
      fetchManagers()
    }
  }, [deptDialogOpen, departments.length, positionDialogOpen, positions.length, managerDialogOpen, managerOptions.length])

  const handleOpenDeptDialog = () => {
    setDeptDialogOpen(true)
  }

  const handleOpenPositionDialog = () => {
    setPositionDialogOpen(true)
  }

  const handleOpenManagerDialog = () => {
    setManagerDialogOpen(true)
  }

  const handleOpenEditDialog = () => {
    if (!employee) return
    setEditForm({
      employeeCode: employee.employeeCode,
      firstName: employee.firstName,
      lastName: employee.lastName,
      email: employee.email || '',
      phone: employee.phone || '',
      dateOfJoining: employee.dateOfJoining
        ? new Date(employee.dateOfJoining).toISOString().slice(0, 10)
        : '',
      status: (employee.status as any) || 'ACTIVE',
    })
    setEditDialogOpen(true)
  }

  const handleSaveDepartment = async () => {
    if (!employee || !selectedDeptId) return
    setSavingDept(true)
    try {
      await apiClient.patch(`/hr/core/employees/${params.id}`, {
        departmentId: selectedDeptId,
      })

      const newDept = departments.find((d) => d.id === selectedDeptId) || null
      setEmployee((prev) =>
        prev
          ? {
              ...prev,
              department: newDept,
            }
          : prev,
      )
      setDeptDialogOpen(false)
      toast.success('Department assigned successfully')
    } catch (error: any) {
      console.error('Failed to assign department', error)
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to assign department. Please try again.'
      toast.error(Array.isArray(message) ? message.join(', ') : message)
    } finally {
      setSavingDept(false)
    }
  }

  const handleSavePosition = async () => {
    if (!employee || !selectedPositionId) return
    setSavingPosition(true)
    try {
      await apiClient.patch(`/hr/core/employees/${params.id}`, {
        positionId: selectedPositionId,
      })

      const newPosition = positions.find((p) => p.id === selectedPositionId) || null
      setEmployee((prev) =>
        prev
          ? {
              ...prev,
              position: newPosition,
            }
          : prev,
      )
      setPositionDialogOpen(false)
      toast.success('Position assigned successfully')
    } catch (error: any) {
      console.error('Failed to assign position', error)
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to assign position. Please try again.'
      toast.error(Array.isArray(message) ? message.join(', ') : message)
    } finally {
      setSavingPosition(false)
    }
  }

  const handleSaveManager = async () => {
    if (!employee || !selectedManagerId) return
    setSavingManager(true)
    try {
      await apiClient.post(`/hr/core/employees/${params.id}/assign-manager`, {
        managerId: selectedManagerId,
      })

      const mgr = managerOptions.find((m) => m.id === selectedManagerId) || null
      setEmployee((prev) =>
        prev
          ? {
              ...prev,
              // simple display-only manager; backend stores full relation
              manager: mgr
                ? {
                    id: mgr.id,
                    employeeCode: mgr.employeeCode,
                    firstName: mgr.firstName,
                    lastName: mgr.lastName,
                  }
                : (prev as any).manager,
            }
          : prev,
      )
      setManagerDialogOpen(false)
      toast.success('Manager assigned successfully')
    } catch (error: any) {
      console.error('Failed to assign manager', error)
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to assign manager. Please try again.'
      toast.error(Array.isArray(message) ? message.join(', ') : message)
    } finally {
      setSavingManager(false)
    }
  }

  const handleSaveEdit = async () => {
    if (!employee) return
    setSavingEdit(true)
    try {
      await apiClient.patch(`/hr/core/employees/${params.id}`, {
        employeeCode: editForm.employeeCode.trim(),
        firstName: editForm.firstName.trim(),
        lastName: editForm.lastName.trim(),
        email: editForm.email.trim() || null,
        phone: editForm.phone.trim() || null,
        dateOfJoining: editForm.dateOfJoining
          ? new Date(editForm.dateOfJoining).toISOString()
          : undefined,
        status: editForm.status,
      })

      setEmployee((prev) =>
        prev
          ? {
              ...prev,
              employeeCode: editForm.employeeCode.trim(),
              firstName: editForm.firstName.trim(),
              lastName: editForm.lastName.trim(),
              email: editForm.email.trim() || null,
              phone: editForm.phone.trim() || null,
              dateOfJoining: editForm.dateOfJoining
                ? new Date(editForm.dateOfJoining).toISOString()
                : prev.dateOfJoining,
              status: editForm.status,
            }
          : prev,
      )
      setEditDialogOpen(false)
      toast.success('Employee updated successfully')
    } catch (error: any) {
      console.error('Failed to update employee', error)
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to update employee. Please try again.'
      toast.error(Array.isArray(message) ? message.join(', ') : message)
    } finally {
      setSavingEdit(false)
    }
  }

  const safeDateOfJoining = employee?.dateOfJoining
    ? new Date(employee.dateOfJoining).toLocaleDateString()
    : 'Not set'

  if (loading) {
    return (
      <div className="flex-1 p-4 md:p-8 pt-6 flex items-center justify-center text-gray-500">
        Loading employee...
      </div>
    )
  }

  if (!employee) {
    return (
      <div className="flex-1 p-4 md:p-8 pt-6 flex items-center justify-center text-gray-500">
        Employee not found.
      </div>
    )
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <Button variant="outline" onClick={() => router.push('/dashboard/hr/employees')}>
        Back to Employees
      </Button>

      <Card className="bg-white border-gray-200 shadow-sm max-w-3xl">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-xl font-semibold text-gray-900">
              {employee.firstName} {employee.lastName}
            </CardTitle>
            <p className="text-gray-500 text-sm">Employee Code: {employee.employeeCode}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge>{employee.status}</Badge>
            <Button
              size="sm"
              variant="outline"
              className="border-gray-300 text-gray-700"
              onClick={handleOpenEditDialog}
            >
              Edit
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="border-gray-300 text-gray-700"
              onClick={handleOpenDeptDialog}
            >
              Assign Department
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-gray-500">Email</Label>
              <Input value={employee.email || ''} disabled className="mt-1 bg-gray-50" />
            </div>
            <div>
              <Label className="text-xs text-gray-500">Phone</Label>
              <Input value={employee.phone || ''} disabled className="mt-1 bg-gray-50" />
            </div>
            <div>
              <Label className="text-xs text-gray-500">Department</Label>
              <Input
                value={employee.department?.name || 'Unassigned'}
                disabled
                className="mt-1 bg-gray-50"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <Label className="text-xs text-gray-500">Position</Label>
                <Button
                  type="button"
                  variant="link"
                  className="h-auto p-0 text-xs text-green-700"
                  onClick={handleOpenPositionDialog}
                >
                  Assign
                </Button>
              </div>
              <Input
                value={employee.position?.title || 'Unassigned'}
                disabled
                className="mt-1 bg-gray-50"
              />
            </div>
            <div>
              <Label className="text-xs text-gray-500">Grade</Label>
              <Input
                value={employee.grade?.name || 'Unassigned'}
                disabled
                className="mt-1 bg-gray-50"
              />
            </div>
            <div>
              <Label className="text-xs text-gray-500">Org Unit</Label>
              <Input
                value={employee.orgUnit?.name || 'Unassigned'}
                disabled
                className="mt-1 bg-gray-50"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <Label className="text-xs text-gray-500">Manager</Label>
                <Button
                  type="button"
                  variant="link"
                  className="h-auto p-0 text-xs text-green-700"
                  onClick={handleOpenManagerDialog}
                >
                  Assign
                </Button>
              </div>
              <Input
                value={employee.manager ? `${employee.manager.employeeCode} - ${employee.manager.firstName} ${employee.manager.lastName}` : 'Unassigned'}
                disabled
                className="mt-1 bg-gray-50"
              />
            </div>
            <div>
              <Label className="text-xs text-gray-500">Date of Joining</Label>
              <Input value={safeDateOfJoining} disabled className="mt-1 bg-gray-50" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={deptDialogOpen} onOpenChange={setDeptDialogOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Assign Department</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1">
              <Label className="text-sm text-gray-700">Department</Label>
              <Select
                value={selectedDeptId || ''}
                onValueChange={(val) => setSelectedDeptId(val)}
              >
                <SelectTrigger className="bg-gray-50 border-gray-200">
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((dept) => (
                    <SelectItem key={dept.id} value={dept.id}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              className="border-gray-200"
              onClick={() => setDeptDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveDepartment}
              disabled={savingDept || !selectedDeptId}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {savingDept ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={positionDialogOpen} onOpenChange={setPositionDialogOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Assign Position</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1">
              <Label className="text-sm text-gray-700">Position</Label>
              <Select
                value={selectedPositionId || ''}
                onValueChange={(val) => setSelectedPositionId(val)}
              >
                <SelectTrigger className="bg-gray-50 border-gray-200">
                  <SelectValue placeholder="Select position" />
                </SelectTrigger>
                <SelectContent>
                  {positions.map((pos) => (
                    <SelectItem key={pos.id} value={pos.id}>
                      {pos.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              className="border-gray-200"
              onClick={() => setPositionDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSavePosition}
              disabled={savingPosition || !selectedPositionId}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {savingPosition ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={managerDialogOpen} onOpenChange={setManagerDialogOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Assign Manager</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1">
              <Label className="text-sm text-gray-700">Manager</Label>
              <Select
                value={selectedManagerId || ''}
                onValueChange={(val) => setSelectedManagerId(val)}
              >
                <SelectTrigger className="bg-gray-50 border-gray-200">
                  <SelectValue placeholder="Select manager" />
                </SelectTrigger>
                <SelectContent>
                  {managerOptions.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.employeeCode} - {m.firstName} {m.lastName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              className="border-gray-200"
              onClick={() => setManagerDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveManager}
              disabled={savingManager || !selectedManagerId}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {savingManager ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Edit Employee</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs text-gray-500">Employee Code</Label>
                <Input
                  value={editForm.employeeCode}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, employeeCode: e.target.value }))
                  }
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs text-gray-500">Status</Label>
                <Select
                  value={editForm.status}
                  onValueChange={(val) =>
                    setEditForm((p) => ({
                      ...p,
                      status: val as 'ACTIVE' | 'INACTIVE' | 'TERMINATED' | 'ONBOARDING',
                    }))
                  }
                >
                  <SelectTrigger className="mt-1 bg-gray-50 border-gray-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="ONBOARDING">Onboarding</SelectItem>
                    <SelectItem value="INACTIVE">Inactive</SelectItem>
                    <SelectItem value="TERMINATED">Terminated</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs text-gray-500">First Name</Label>
                <Input
                  value={editForm.firstName}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, firstName: e.target.value }))
                  }
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs text-gray-500">Last Name</Label>
                <Input
                  value={editForm.lastName}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, lastName: e.target.value }))
                  }
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs text-gray-500">Email</Label>
                <Input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs text-gray-500">Phone</Label>
                <Input
                  value={editForm.phone}
                  onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs text-gray-500">Date of Joining</Label>
                <Input
                  type="date"
                  value={editForm.dateOfJoining}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, dateOfJoining: e.target.value }))
                  }
                  className="mt-1"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              className="border-gray-200"
              onClick={() => setEditDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveEdit}
              disabled={savingEdit}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {savingEdit ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}


