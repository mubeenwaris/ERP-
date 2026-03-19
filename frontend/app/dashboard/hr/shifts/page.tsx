'use client'

import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '@/lib/api-client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Plus, Search } from 'lucide-react'

type Shift = {
  id: string
  name: string
  startTime: string
  endTime: string
  gracePeriodMinutes: number
  breakMinutes: number
  isNightShift: boolean
}

function asArray<T>(payload: any): T[] {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.data)) return payload.data
  if (Array.isArray(payload?.data?.data)) return payload.data.data
  return []
}

export default function ShiftsPage() {
  const [items, setItems] = useState<Shift[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    id: '',
    name: '',
    startTime: '09:00',
    endTime: '17:00',
    gracePeriodMinutes: 10,
    breakMinutes: 60,
    isNightShift: false,
  })

  const fetchItems = async () => {
    setLoading(true)
    try {
      const res = await apiClient.get('/hr/attendance/shifts')
      setItems(asArray<Shift>(res.data))
    } catch (e) {
      console.error('Failed to load shifts', e)
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchItems()
  }, [])

  const filtered = useMemo(() => {
    if (!search.trim()) return items
    const q = search.toLowerCase()
    return items.filter((s) => s.name.toLowerCase().includes(q))
  }, [items, search])

  const openCreate = () => {
    setForm({
      id: '',
      name: '',
      startTime: '09:00',
      endTime: '17:00',
      gracePeriodMinutes: 10,
      breakMinutes: 60,
      isNightShift: false,
    })
    setOpen(true)
  }

  const openEdit = (s: Shift) => {
    setForm({
      id: s.id,
      name: s.name,
      startTime: s.startTime?.slice(11, 16) || '09:00',
      endTime: s.endTime?.slice(11, 16) || '17:00',
      gracePeriodMinutes: s.gracePeriodMinutes ?? 0,
      breakMinutes: s.breakMinutes ?? 0,
      isNightShift: !!s.isNightShift,
    })
    setOpen(true)
  }

  const save = async () => {
    setSaving(true)
    try {
      if (!form.name.trim()) return
      if (form.id) {
        await apiClient.patch(`/hr/attendance/shifts/${form.id}`, {
          name: form.name,
          startTime: form.startTime,
          endTime: form.endTime,
          gracePeriodMinutes: Number(form.gracePeriodMinutes) || 0,
          breakMinutes: Number(form.breakMinutes) || 0,
          isNightShift: !!form.isNightShift,
        })
      } else {
        await apiClient.post('/hr/attendance/shifts', {
          name: form.name,
          startTime: form.startTime,
          endTime: form.endTime,
          gracePeriodMinutes: Number(form.gracePeriodMinutes) || 0,
          breakMinutes: Number(form.breakMinutes) || 0,
          isNightShift: !!form.isNightShift,
        })
      }
      setOpen(false)
      await fetchItems()
    } catch (e) {
      console.error('Failed to save shift', e)
    } finally {
      setSaving(false)
    }
  }

  const remove = async (id: string) => {
    if (!confirm('Delete this shift?')) return
    try {
      await apiClient.delete(`/hr/attendance/shifts/${id}`)
      await fetchItems()
    } catch (e) {
      console.error('Failed to delete shift', e)
    }
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Shifts</h2>
          <p className="text-gray-500">Create and manage employee work shifts.</p>
        </div>
        <Button onClick={openCreate} className="bg-green-600 hover:bg-green-700 text-white">
          <Plus className="mr-2 h-4 w-4" /> New Shift
        </Button>
      </div>

      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3 flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900">Shift List</CardTitle>
          <div className="flex items-center gap-2 max-w-sm w-full">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
              <Input
                placeholder="Search shifts..."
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
                  <TableHead className="font-semibold text-gray-900">Start</TableHead>
                  <TableHead className="font-semibold text-gray-900">End</TableHead>
                  <TableHead className="font-semibold text-gray-900">Grace</TableHead>
                  <TableHead className="font-semibold text-gray-900">Break</TableHead>
                  <TableHead className="font-semibold text-gray-900 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-gray-500">
                      Loading shifts...
                    </TableCell>
                  </TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-gray-500">
                      No shifts found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((s) => (
                    <TableRow key={s.id} className="hover:bg-gray-50">
                      <TableCell className="font-medium text-gray-900">{s.name}</TableCell>
                      <TableCell className="text-gray-700">{s.startTime?.slice(11, 16) || '-'}</TableCell>
                      <TableCell className="text-gray-700">{s.endTime?.slice(11, 16) || '-'}</TableCell>
                      <TableCell className="text-gray-700">{s.gracePeriodMinutes ?? 0}m</TableCell>
                      <TableCell className="text-gray-700">{s.breakMinutes ?? 0}m</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            className="border-gray-200"
                            onClick={() => openEdit(s)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            className="border-red-200 text-red-700 hover:bg-red-50"
                            onClick={() => remove(s.id)}
                          >
                            Delete
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>{form.id ? 'Edit Shift' : 'New Shift'}</DialogTitle>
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
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1">
                <label className="text-sm text-gray-700">Start (HH:mm)</label>
                <Input
                  className="bg-gray-50 border-gray-200"
                  value={form.startTime}
                  onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))}
                />
              </div>
              <div className="grid gap-1">
                <label className="text-sm text-gray-700">End (HH:mm)</label>
                <Input
                  className="bg-gray-50 border-gray-200"
                  value={form.endTime}
                  onChange={(e) => setForm((p) => ({ ...p, endTime: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1">
                <label className="text-sm text-gray-700">Grace (minutes)</label>
                <Input
                  className="bg-gray-50 border-gray-200"
                  value={String(form.gracePeriodMinutes)}
                  onChange={(e) => setForm((p) => ({ ...p, gracePeriodMinutes: Number(e.target.value) }))}
                />
              </div>
              <div className="grid gap-1">
                <label className="text-sm text-gray-700">Break (minutes)</label>
                <Input
                  className="bg-gray-50 border-gray-200"
                  value={String(form.breakMinutes)}
                  onChange={(e) => setForm((p) => ({ ...p, breakMinutes: Number(e.target.value) }))}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="border-gray-200" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={saving} className="bg-green-600 hover:bg-green-700 text-white">
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

