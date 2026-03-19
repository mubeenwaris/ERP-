'use client'

import { useEffect, useState } from 'react'
import { ReactNode } from 'react'
import { apiClient } from '@/lib/api-client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Trash, Edit } from 'lucide-react'

type OrgUnitType = 'COMPANY' | 'DIVISION' | 'DEPARTMENT' | 'TEAM' | 'OTHER'

type OrgUnitNode = {
  id: string
  name: string
  type: OrgUnitType
  parentId?: string | null
  children?: OrgUnitNode[]
}

export default function OrgUnitsPage() {
  const [units, setUnits] = useState<OrgUnitNode[]>([])
  const [loading, setLoading] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    name: '',
    type: 'DEPARTMENT' as OrgUnitType,
    parentId: 'none',
  })

  const loadUnits = async () => {
    setLoading(true)
    try {
      const res = await apiClient.get<OrgUnitNode[] | { data: OrgUnitNode[] } | any>('/hr/core/org-units/tree')
      const payload: any = res.data
      if (Array.isArray(payload)) {
        setUnits(payload)
      } else if (Array.isArray(payload?.data)) {
        setUnits(payload.data)
      } else if (Array.isArray(payload?.data?.data)) {
        setUnits(payload.data.data)
      } else {
        setUnits([])
      }
    } catch (error) {
      console.error('Failed to load org units', error)
      setUnits([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUnits()
  }, [])

  const openDialog = () => {
    setForm({ name: '', type: 'DEPARTMENT', parentId: 'none' })
    setDialogOpen(true)
  }

  const saveOrgUnit = async () => {
    if (!form.name.trim()) return
    setSaving(true)
    try {
      await apiClient.post('/hr/core/org-units', {
        name: form.name.trim(),
        type: form.type,
        parentId: form.parentId === 'none' ? undefined : form.parentId,
      })
      setDialogOpen(false)
      await loadUnits()
    } catch (error) {
      console.error('Failed to create org unit', error)
    } finally {
      setSaving(false)
    }
  }

  const deleteOrgUnit = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"? This will also delete all child units and cannot be undone.`)) {
      return
    }
    
    try {
      await apiClient.delete(`/hr/core/org-units/${id}`)
      await loadUnits()
    } catch (error) {
      console.error('Failed to delete org unit', error)
      alert('Failed to delete org unit. It may have associated employees or dependencies.')
    }
  }

  const renderRow = (unit: OrgUnitNode, depth = 0): ReactNode => (
    <>
      <tr key={unit.id}>
        <td className="px-4 py-2 text-sm text-gray-900">
          <div className="flex items-center">
            {depth > 0 && (
              <span className="mr-2 text-gray-300">
                {'—'.repeat(depth)}
              </span>
            )}
            <span className="font-medium">{unit.name}</span>
          </div>
        </td>
        <td className="px-4 py-2 text-sm text-gray-600">{unit.type}</td>
        <td className="px-4 py-2 text-sm text-gray-600">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => deleteOrgUnit(unit.id, unit.name)}
              className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
            >
              <Trash className="h-4 w-4" />
            </Button>
          </div>
        </td>
      </tr>
      {unit.children?.map((child) => renderRow(child, depth + 1))}
    </>
  )

  const flattenForParentSelect = (nodes: OrgUnitNode[], depth = 0): OrgUnitNode[] => {
    const result: OrgUnitNode[] = []
    for (const n of nodes) {
      result.push({ ...n, name: `${'—'.repeat(depth)} ${n.name}`.trim() })
      if (n.children?.length) {
        result.push(...flattenForParentSelect(n.children, depth + 1))
      }
    }
    return result
  }

  const parentOptions = flattenForParentSelect(units)

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Org Units</h2>
          <p className="text-gray-500">Manage the organizational structure used by the Org Chart.</p>
        </div>
        <Button className="bg-green-600 hover:bg-green-700 text-white" onClick={openDialog}>
          Add Org Unit
        </Button>
      </div>

      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3 flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900">Org Unit Tree</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-gray-200 overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-sm font-semibold text-gray-900">Name</th>
                  <th className="px-4 py-2 text-sm font-semibold text-gray-900">Type</th>
                  <th className="px-4 py-2 text-sm font-semibold text-gray-900">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={3} className="h-24 text-center text-gray-500">
                      Loading org units...
                    </td>
                  </tr>
                ) : units.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="h-24 text-center text-gray-500">
                      No org units defined yet.
                    </td>
                  </tr>
                ) : (
                  units.map((u) => renderRow(u))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Add Org Unit</DialogTitle>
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
              <Label className="text-sm text-gray-700">Type</Label>
              <Select
                value={form.type}
                onValueChange={(val) => setForm((p) => ({ ...p, type: val as OrgUnitType }))}
              >
                <SelectTrigger className="bg-gray-50 border-gray-200">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="COMPANY">Company</SelectItem>
                  <SelectItem value="DIVISION">Division</SelectItem>
                  <SelectItem value="DEPARTMENT">Department</SelectItem>
                  <SelectItem value="TEAM">Team</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1">
              <Label className="text-sm text-gray-700">Parent Org Unit (optional)</Label>
              <Select
                value={form.parentId}
                onValueChange={(val) => setForm((p) => ({ ...p, parentId: val }))}
              >
                <SelectTrigger className="bg-gray-50 border-gray-200">
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {parentOptions.map((opt) => (
                    <SelectItem key={opt.id} value={opt.id}>
                      {opt.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="border-gray-200" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={saveOrgUnit}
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

