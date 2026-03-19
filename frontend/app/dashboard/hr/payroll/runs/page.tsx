'use client'

import { useEffect, useState } from 'react'
import { apiClient } from '@/lib/api-client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'

type PayrollRun = {
  id: string
  month: number
  year: number
  status: 'DRAFT' | 'CALCULATED' | 'APPROVED' | 'POSTED'
}

export default function PayrollRunsPage() {
  const [runs, setRuns] = useState<PayrollRun[]>([])
  const [loading, setLoading] = useState(false)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ month: new Date().getMonth() + 1, year: new Date().getFullYear() })

  const fetchRuns = async () => {
    setLoading(true)
    try {
      const res = await apiClient.get('/hr/payroll-runs')
      const data: any = res.data
      
      let runsArr: PayrollRun[] = []
      if (data && data.success && Array.isArray(data.data)) {
        runsArr = data.data
      } else if (Array.isArray(data)) {
        runsArr = data
      }
      
      setRuns(runsArr)
    } catch (e) {
      console.error('Failed to load payroll runs', e)
      setRuns([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRuns()
  }, [])

  const createRun = async () => {
    setCreating(true)
    try {
      await apiClient.post('/hr/payroll-runs', {
        month: Number(form.month),
        year: Number(form.year),
      })
      await fetchRuns()
    } catch (e) {
      console.error('Failed to create payroll run', e)
    } finally {
      setCreating(false)
    }
  }

  const runAction = async (id: string, action: 'calculate' | 'approve' | 'post' | 'payslips') => {
    try {
      if (action === 'payslips') {
        await apiClient.post(`/hr/payroll-runs/${id}/payslips`, {})
      } else {
        await apiClient.post(`/hr/payroll-runs/${id}/${action}`, {})
      }
      await fetchRuns()
    } catch (e) {
      console.error(`Failed to ${action} payroll run`, e)
    }
  }

  const deleteRun = async (id: string) => {
    if (!confirm('Are you sure you want to delete this payroll run?')) return
    try {
      await apiClient.delete(`/hr/payroll-runs/${id}`)
      await fetchRuns()
    } catch (e) {
      console.error('Failed to delete payroll run', e)
    }
  }

  const statusBadge = (s: PayrollRun['status']) => {
    switch (s) {
      case 'POSTED':
        return <Badge className="bg-green-100 text-green-700 border-green-200">Posted</Badge>
      case 'APPROVED':
        return <Badge className="bg-blue-100 text-blue-700 border-blue-200">Approved</Badge>
      case 'CALCULATED':
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Calculated</Badge>
      default:
        return <Badge className="bg-gray-100 text-gray-700 border-gray-200">Draft</Badge>
    }
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Payroll Runs</h2>
          <p className="text-gray-500">Manage monthly payroll runs and workflow.</p>
        </div>
      </div>

      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3 flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900">Create Payroll Run</CardTitle>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              className="w-24 bg-gray-50 border-gray-200"
              value={form.month}
              min={1}
              max={12}
              onChange={(e) => setForm((p) => ({ ...p, month: Number(e.target.value) }))}
            />
            <Input
              type="number"
              className="w-28 bg-gray-50 border-gray-200"
              value={form.year}
              onChange={(e) => setForm((p) => ({ ...p, year: Number(e.target.value) }))}
            />
            <Button onClick={createRun} disabled={creating} className="bg-green-600 hover:bg-green-700 text-white">
              {creating ? 'Creating...' : 'Create Payroll Run'}
            </Button>
          </div>
        </CardHeader>
      </Card>

      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-semibold text-gray-900">All Runs</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-gray-200 overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead className="font-semibold text-gray-900">Month</TableHead>
                  <TableHead className="font-semibold text-gray-900">Year</TableHead>
                  <TableHead className="font-semibold text-gray-900">Status</TableHead>
                  <TableHead className="font-semibold text-gray-900">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center text-gray-500">
                      Loading payroll runs...
                    </TableCell>
                  </TableRow>
                ) : runs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center text-gray-500">
                      No payroll runs yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  runs.map((r) => (
                    <TableRow key={r.id} className="hover:bg-gray-50">
                      <TableCell className="text-gray-700">{r.month}</TableCell>
                      <TableCell className="text-gray-700">{r.year}</TableCell>
                      <TableCell>{statusBadge(r.status)}</TableCell>
                      <TableCell className="space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-gray-200"
                          onClick={() => runAction(r.id, 'calculate')}
                        >
                          Calculate
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-gray-200"
                          onClick={() => runAction(r.id, 'approve')}
                          disabled={r.status !== 'CALCULATED'}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-gray-200"
                          onClick={() => runAction(r.id, 'post')}
                          disabled={r.status !== 'APPROVED'}
                        >
                          Post
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-green-600 text-green-600 hover:bg-green-50"
                          onClick={() => runAction(r.id, 'payslips')}
                          disabled={r.status !== 'POSTED'}
                        >
                          Generate Payslips
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-red-300 text-red-600 hover:bg-red-50"
                          onClick={() => deleteRun(r.id)}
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
    </div>
  )
}

