'use client'

import { useEffect, useState } from 'react'
import { apiClient } from '@/lib/api-client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Checkbox } from '@/components/ui/checkbox'

type LeaveType = {
  id: string
  name: string
  description?: string | null
  maxDaysPerYear: number
  carryForwardAllowed: boolean
  requiresApproval: boolean
}

export default function LeaveTypesPage() {
  const [types, setTypes] = useState<LeaveType[]>([])
  const [loading, setLoading] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    name: '',
    description: '',
    maxDaysPerYear: '12',
    carryForwardAllowed: true,
    requiresApproval: true,
  })

  const loadTypes = async () => {
    setLoading(true)
    try {
      const res = await apiClient.get<LeaveType[] | { data: LeaveType[] } | any>('/hr/leave/types')
      const payload: any = res.data
      if (Array.isArray(payload)) {
        setTypes(payload)
      } else if (Array.isArray(payload?.data)) {
        setTypes(payload.data)
      } else if (Array.isArray(payload?.data?.data)) {
        setTypes(payload.data.data)
      } else {
        setTypes([])
      }
    } catch (error) {
      console.error('Failed to load leave types', error)
      setTypes([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadTypes()
  }, [])

  const openDialog = () => {
    setForm({
      name: '',
      description: '',
      maxDaysPerYear: '12',
      carryForwardAllowed: true,
      requiresApproval: true,
    })
    setDialogOpen(true)
  }

  const saveType = async () => {
    if (!form.name.trim()) return
    setSaving(true)
    try {
      await apiClient.post('/hr/leave/types', {
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        maxDaysPerYear: parseInt(form.maxDaysPerYear || '0', 10),
        carryForwardAllowed: form.carryForwardAllowed,
        requiresApproval: form.requiresApproval,
      })
      setDialogOpen(false)
      await loadTypes()
    } catch (error) {
      console.error('Failed to create leave type', error)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Leave Types</h2>
          <p className="text-gray-500">Define leave categories available for employees.</p>
        </div>
        <Button className="bg-green-600 hover:bg-green-700 text-white" onClick={openDialog}>
          Add Leave Type
        </Button>
      </div>

      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3 flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900">Configured Leave Types</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-gray-200 overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead className="font-semibold text-gray-900">Name</TableHead>
                  <TableHead className="font-semibold text-gray-900">Max Days / Year</TableHead>
                  <TableHead className="font-semibold text-gray-900">Carry Forward</TableHead>
                  <TableHead className="font-semibold text-gray-900">Requires Approval</TableHead>
                  <TableHead className="font-semibold text-gray-900">Description</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center text-gray-500">
                      Loading leave types...
                    </TableCell>
                  </TableRow>
                ) : types.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center text-gray-500">
                      No leave types defined yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  types.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="text-gray-900 font-medium">{t.name}</TableCell>
                      <TableCell className="text-gray-700">{t.maxDaysPerYear}</TableCell>
                      <TableCell className="text-gray-700">
                        {t.carryForwardAllowed ? 'Yes' : 'No'}
                      </TableCell>
                      <TableCell className="text-gray-700">
                        {t.requiresApproval ? 'Yes' : 'No'}
                      </TableCell>
                      <TableCell className="text-gray-600">
                        {t.description || <span className="text-gray-400">No description</span>}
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
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Add Leave Type</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1">
              <Label className="text-sm text-gray-700">Name</Label>
              <Input
                className="bg-gray-50 border-gray-200"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="grid gap-1">
              <Label className="text-sm text-gray-700">Max Days Per Year</Label>
              <Input
                type="number"
                min={0}
                className="bg-gray-50 border-gray-200"
                value={form.maxDaysPerYear}
                onChange={(e) => setForm((p) => ({ ...p, maxDaysPerYear: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={form.carryForwardAllowed}
                  onCheckedChange={(val) =>
                    setForm((p) => ({ ...p, carryForwardAllowed: Boolean(val) }))
                  }
                />
                <Label className="text-sm text-gray-700">Carry Forward Allowed</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={form.requiresApproval}
                  onCheckedChange={(val) =>
                    setForm((p) => ({ ...p, requiresApproval: Boolean(val) }))
                  }
                />
                <Label className="text-sm text-gray-700">Requires Approval</Label>
              </div>
            </div>
            <div className="grid gap-1">
              <Label className="text-sm text-gray-700">Description</Label>
              <Input
                className="bg-gray-50 border-gray-200"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="border-gray-200" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={saveType}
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

