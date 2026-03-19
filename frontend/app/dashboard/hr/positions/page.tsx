'use client'

import { useEffect, useState } from 'react'
import { apiClient } from '@/lib/api-client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

type Position = {
  id: string
  title: string
  description?: string | null
}

export default function PositionsPage() {
  const [positions, setPositions] = useState<Position[]>([])
  const [loading, setLoading] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    title: '',
    description: '',
  })

  const loadPositions = async () => {
    setLoading(true)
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
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPositions()
  }, [])

  const openDialog = () => {
    setForm({ title: '', description: '' })
    setDialogOpen(true)
  }

  const savePosition = async () => {
    if (!form.title.trim()) return
    setSaving(true)
    try {
      await apiClient.post('/hr/core/positions', {
        title: form.title.trim(),
        description: form.description.trim() || undefined,
      })
      setDialogOpen(false)
      await loadPositions()
    } catch (error) {
      console.error('Failed to create position', error)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Positions</h2>
          <p className="text-gray-500">Manage job positions that can be assigned to employees.</p>
        </div>
        <Button className="bg-green-600 hover:bg-green-700 text-white" onClick={openDialog}>
          Add Position
        </Button>
      </div>

      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3 flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900">Position List</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-gray-200 overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead className="font-semibold text-gray-900">Title</TableHead>
                  <TableHead className="font-semibold text-gray-900">Description</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={2} className="h-24 text-center text-gray-500">
                      Loading positions...
                    </TableCell>
                  </TableRow>
                ) : positions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={2} className="h-24 text-center text-gray-500">
                      No positions defined yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  positions.map((pos) => (
                    <TableRow key={pos.id}>
                      <TableCell className="text-gray-900">{pos.title}</TableCell>
                      <TableCell className="text-gray-600">
                        {pos.description || <span className="text-gray-400">No description</span>}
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
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Add Position</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1">
              <Label className="text-sm text-gray-700">Title</Label>
              <Input
                className="bg-gray-50 border-gray-200"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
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
              onClick={savePosition}
              disabled={saving || !form.title.trim()}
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

