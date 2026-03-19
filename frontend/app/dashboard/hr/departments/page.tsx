'use client'

import { useEffect, useState } from 'react'
import { ReactNode } from 'react'
import { apiClient } from '@/lib/api-client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Plus } from 'lucide-react'

type DepartmentNode = {
  id: string
  name: string
  description?: string | null
  children?: DepartmentNode[]
}

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<DepartmentNode[]>([])
  const [loading, setLoading] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    name: '',
    description: '',
    parentDepartmentId: '',
  })

  useEffect(() => {
    const fetchDepartments = async () => {
      setLoading(true)
      try {
        const res = await apiClient.get<DepartmentNode[] | { data: DepartmentNode[] } | any>(
          '/hr/core/departments/tree',
        )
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
      } finally {
        setLoading(false)
      }
    }
    fetchDepartments()
  }, [])

  const reload = async () => {
    setLoading(true)
    try {
      const res = await apiClient.get<DepartmentNode[] | { data: DepartmentNode[] } | any>(
        '/hr/core/departments/tree',
      )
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
    } catch (e) {
      console.error('Failed to reload departments', e)
      setDepartments([])
    } finally {
      setLoading(false)
    }
  }

  const openDialog = () => {
    setForm({ name: '', description: '', parentDepartmentId: '' })
    setDialogOpen(true)
  }

  const saveDepartment = async () => {
    if (!form.name.trim()) return
    setSaving(true)
    try {
      await apiClient.post('/hr/core/departments', {
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        parentDepartmentId: form.parentDepartmentId || undefined,
      })
      setDialogOpen(false)
      await reload()
    } catch (e) {
      console.error('Failed to create department', e)
    } finally {
      setSaving(false)
    }
  }

  const renderRow = (dept: DepartmentNode, depth = 0): ReactNode => {
    return (
      <>
        <TableRow key={dept.id}>
          <TableCell>
            <div className="flex items-center">
              {depth > 0 && (
                <span className="mr-2 text-gray-300">
                  {'—'.repeat(depth)}
                </span>
              )}
              <span className="font-medium text-gray-900">{dept.name}</span>
            </div>
          </TableCell>
          <TableCell className="text-gray-600">
            {dept.description || <span className="text-gray-400">No description</span>}
          </TableCell>
        </TableRow>
        {dept.children?.map((child) => renderRow(child, depth + 1))}
      </>
    )
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Departments</h2>
          <p className="text-gray-500">Manage departmental structure for the organization.</p>
        </div>
        <Button className="bg-green-600 hover:bg-green-700 text-white" onClick={openDialog}>
          <Plus className="mr-2 h-4 w-4" /> Add Department
        </Button>
      </div>

      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3 flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900">Department Tree</CardTitle>
          <Input
            placeholder="Search coming soon..."
            className="max-w-xs bg-gray-50 border-gray-200"
            disabled
          />
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-gray-200 overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead className="font-semibold text-gray-900">Department</TableHead>
                  <TableHead className="font-semibold text-gray-900">Description</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={2} className="h-24 text-center text-gray-500">
                      Loading departments...
                    </TableCell>
                  </TableRow>
                ) : departments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={2} className="h-24 text-center text-gray-500">
                      No departments defined yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  departments.map((dept) => renderRow(dept))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Add Department</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1">
              <label className="text-sm text-gray-700">Name</label>
              <Input
                className="bg-gray-50 border-gray-200"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="grid gap-1">
              <label className="text-sm text-gray-700">Description</label>
              <Input
                className="bg-gray-50 border-gray-200"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
            <div className="grid gap-1">
              <label className="text-sm text-gray-700">Parent Department ID (optional)</label>
              <Input
                className="bg-gray-50 border-gray-200"
                value={form.parentDepartmentId}
                onChange={(e) => setForm((p) => ({ ...p, parentDepartmentId: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="border-gray-200" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={saveDepartment}
              disabled={saving || !form.name.trim()}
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

