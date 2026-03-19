'use client'

import { useEffect, useState } from 'react'
import { apiClient } from '@/lib/api-client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

type Employee = {
  id: string
  employeeCode: string
  firstName: string
  lastName: string
}

type SalaryComponent = {
  id: string
  code: string
  name: string
}

type ApiResponse<T> = {
  success?: boolean
  data?: T
  message?: string
}

type StructureComponent = {
  componentId: string
  amount: number
  type: 'EARNING' | 'DEDUCTION'
}

type SalaryStructure = {
  id: string
  employeeId: string
  name: string
  effectiveFrom: string
  isActive: boolean
  employee?: Employee
  components: {
    id: string
    componentId: string
    amount: string
    type: 'EARNING' | 'DEDUCTION'
  }[]
}

export default function SalaryStructuresPage() {
  const [structures, setStructures] = useState<SalaryStructure[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [components, setComponents] = useState<SalaryComponent[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState<{
    employeeId: string
    name: string
    effectiveFrom: string
    items: StructureComponent[]
  }>({
    employeeId: '',
    name: '',
    effectiveFrom: new Date().toISOString().slice(0, 10),
    items: [],
  })

  const fetchRefs = async () => {
    setError(null)
    try {
      const [empRes, compRes] = await Promise.all([
        apiClient.get('/hr/core/employees'),
        apiClient.get('/hr/config/salary-components'),
      ])
      
      const empPayload = empRes.data as ApiResponse<any> | any
      const compPayload = compRes.data as ApiResponse<any> | any
      
      console.log('Employee API response:', empPayload)
      console.log('Components API response:', compPayload)
      
      // Handle employees response - could be paginated or wrapped
      let empArr: Employee[] = []
      if (empPayload && typeof empPayload === 'object') {
        if (Array.isArray(empPayload.data)) {
          // Direct paginated response: { data: [...], meta: {...} }
          empArr = empPayload.data
        } else if (empPayload.success && Array.isArray(empPayload.data?.data)) {
          // Wrapped paginated response: { success: true, data: { data: [...], meta: {...} } }
          empArr = empPayload.data.data
        } else if (empPayload.success && Array.isArray(empPayload.data)) {
          // Wrapped array response: { success: true, data: [...] }
          empArr = empPayload.data
        } else if (Array.isArray(empPayload)) {
          // Direct array response
          empArr = empPayload
        }
      }
      
      // Handle salary components response
      let compArr: SalaryComponent[] = []
      if (compPayload && typeof compPayload === 'object') {
        if (Array.isArray(compPayload)) {
          // Direct array response
          compArr = compPayload
        } else if (compPayload.success && Array.isArray(compPayload.data)) {
          // Wrapped array response: { success: true, data: [...] }
          compArr = compPayload.data
        } else if (compPayload.data && Array.isArray(compPayload.data.data)) {
          // Paginated response
          compArr = compPayload.data.data
        }
      }

      setEmployees(empArr)
      setComponents(compArr)
      
      if (empArr.length === 0) {
        console.warn('No employees found - check permissions (hr.view) or create employees first')
      }
      if (compArr.length === 0) {
        console.warn('No salary components found - check permissions (hr.manage) or create components first')
      }
    } catch (e: any) {
      console.error('Failed to load employees/components for salary structures', e)
      setError(e?.response?.data?.message || e?.message || 'Failed to load reference data')
      setEmployees([])
      setComponents([])
    }
  }

  const fetchStructures = async () => {
    setLoading(true)
    try {
      const res = await apiClient.get('/hr/payroll/salary-structures')
      const data: any = res.data
      let structuresArr: SalaryStructure[] = []
      
      if (data && data.success && Array.isArray(data.data)) {
        structuresArr = data.data
      } else if (Array.isArray(data)) {
        structuresArr = data
      }
      
      setStructures(structuresArr)
    } catch (e) {
      console.error('Failed to load salary structures', e)
      setStructures([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRefs()
    fetchStructures()
  }, [])

  const openDialog = () => {
    setForm({
      employeeId: '',
      name: '',
      effectiveFrom: new Date().toISOString().slice(0, 10),
      items: [],
    })
    setSaveError(null)
    setDialogOpen(true)
  }

  const addItem = () => {
    setForm((p) => ({
      ...p,
      items: [...p.items, { componentId: components[0]?.id || '', amount: 0, type: 'EARNING' }],
    }))
  }

  const updateItem = (idx: number, patch: Partial<StructureComponent>) => {
    setForm((p) => ({
      ...p,
      items: p.items.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
    }))
  }

  const deleteStructure = async (id: string) => {
    if (!confirm('Are you sure you want to delete this salary structure?')) return
    try {
      await apiClient.delete(`/hr/payroll/salary-structures/${id}`)
      await fetchStructures()
    } catch (e) {
      console.error('Failed to delete salary structure', e)
    }
  }

  const saveStructure = async () => {
    if (!form.employeeId || !form.name || !form.items.length) return
    setSaving(true)
    setSaveError(null)
    try {
      await apiClient.post('/hr/payroll/salary-structures', {
        employeeId: form.employeeId,
        name: form.name,
        effectiveFrom: new Date(form.effectiveFrom).toISOString(),
        components: form.items.map((i) => ({
          componentId: i.componentId,
          amount: Number(i.amount),
          type: i.type,
        })),
      })
      setDialogOpen(false)
      await fetchStructures()
    } catch (e: any) {
      console.error('Failed to save salary structure', e)
      setSaveError(e?.response?.data?.message || e?.message || 'Failed to save salary structure')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Salary Structures</h2>
          <p className="text-gray-500">Configure base salary and components per employee.</p>
        </div>
        <Button className="bg-green-600 hover:bg-green-700 text-white" onClick={openDialog}>
          Add Structure
        </Button>
      </div>

      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-semibold text-gray-900">All Structures</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-gray-200 overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead className="font-semibold text-gray-900">Employee</TableHead>
                  <TableHead className="font-semibold text-gray-900">Name</TableHead>
                  <TableHead className="font-semibold text-gray-900">Effective From</TableHead>
                  <TableHead className="font-semibold text-gray-900">Components</TableHead>
                  <TableHead className="font-semibold text-gray-900">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {error && (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      <div className="rounded-md bg-red-50 p-3 text-sm text-red-700 border border-red-200">
                        <p className="font-medium">Error loading data:</p>
                        <p>{error}</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
                {!error && loading && (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center text-gray-500">
                      Loading salary structures...
                    </TableCell>
                  </TableRow>
                )}
                {!error && !loading && structures.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center text-gray-500">
                      No salary structures defined yet.
                    </TableCell>
                  </TableRow>
                )}
                {!error && !loading && structures.length > 0 && (
                  structures.map((s) => (
                    <TableRow key={s.id} className="hover:bg-gray-50">
                      <TableCell className="text-gray-900 font-medium">
                        {s.employee
                          ? `${s.employee.employeeCode} - ${s.employee.firstName} ${s.employee.lastName}`
                          : s.employeeId}
                      </TableCell>
                      <TableCell className="text-gray-700">{s.name}</TableCell>
                      <TableCell className="text-gray-700">
                        {new Date(s.effectiveFrom).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-gray-700">
                        {Array.isArray(s.components) && s.components.map((c) => {
                          const comp = components.find((cc) => cc.id === c.componentId)
                          return (
                            <span key={c.id} className="inline-block mr-2 text-xs text-gray-600">
                              {comp ? comp.code : c.componentId} {c.type === 'DEDUCTION' ? '-' : '+'}
                              {Number(c.amount).toFixed(2)}
                            </span>
                          )
                        })}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-red-300 text-red-600 hover:bg-red-50"
                          onClick={() => deleteStructure(s.id)}
                        >
                          Delete
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[620px]">
          <DialogHeader>
            <DialogTitle>Add Salary Structure</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            {saveError && (
              <div className="rounded-md bg-red-50 p-3 text-sm text-red-700 border border-red-200">
                <p className="font-medium">Error:</p>
                <p>{saveError}</p>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1">
                <Label className="text-sm text-gray-700">Employee</Label>
                <Select value={form.employeeId} onValueChange={(v) => setForm((p) => ({ ...p, employeeId: v }))}>
                  <SelectTrigger className="bg-gray-50 border-gray-200">
                    <SelectValue placeholder="Select employee" />
                  </SelectTrigger>
                  <SelectContent>
                    {employees.length === 0 && (
                      <div className="px-2 py-1 text-xs text-amber-600">
                        No employees found
                      </div>
                    )}
                    {Array.isArray(employees) && employees.map((e) => (
                      <SelectItem key={e.id} value={e.id}>
                        {e.employeeCode} - {e.firstName} {e.lastName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1">
                <Label className="text-sm text-gray-700">Effective From</Label>
                <Input
                  type="date"
                  className="bg-gray-50 border-gray-200"
                  value={form.effectiveFrom}
                  onChange={(e) => setForm((p) => ({ ...p, effectiveFrom: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid gap-1">
              <Label className="text-sm text-gray-700">Name</Label>
              <Input
                className="bg-gray-50 border-gray-200"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="grid gap-1">
              <div className="flex items-center justify-between">
                <Label className="text-sm text-gray-700">Components</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="border-gray-200"
                  onClick={addItem}
                  disabled={components.length === 0}
                >
                  Add Component
                </Button>
              </div>
              {components.length === 0 && (
                <p className="text-xs text-amber-600 mt-1">
                  No salary components available. Please create salary components in HR Config first.
                </p>
              )}
              {form.items.length === 0 ? (
                <p className="text-xs text-gray-500 mt-1">No components added yet.</p>
              ) : (
                <div className="space-y-2 mt-1">
                  {form.items.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-3 gap-2 items-center">
                      <Select
                        value={item.componentId}
                        onValueChange={(v) => updateItem(idx, { componentId: v })}
                      >
                        <SelectTrigger className="bg-gray-50 border-gray-200">
                          <SelectValue placeholder="Component" />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.isArray(components) && components.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.code} - {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input
                        type="number"
                        className="bg-gray-50 border-gray-200"
                        value={item.amount}
                        onChange={(e) => updateItem(idx, { amount: Number(e.target.value) })}
                      />
                      <Select
                        value={item.type}
                        onValueChange={(v) => updateItem(idx, { type: v as 'EARNING' | 'DEDUCTION' })}
                      >
                        <SelectTrigger className="bg-gray-50 border-gray-200">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="EARNING">Earning</SelectItem>
                          <SelectItem value="DEDUCTION">Deduction</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="border-gray-200" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={saveStructure}
              disabled={saving || !form.employeeId || !form.name || form.items.length === 0}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

