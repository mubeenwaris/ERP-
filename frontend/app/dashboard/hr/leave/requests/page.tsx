'use client'

import { useEffect, useMemo, useState } from 'react'
import { toast } from 'react-hot-toast'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Plus } from 'lucide-react'

type LeaveType = { id: string; name: string; requiresApproval: boolean }
type Employee = { id: string; employeeCode: string; firstName: string; lastName: string }
type LeaveRequest = {
  id: string
  employeeId: string
  startDate: string
  endDate: string
  totalDays: number
  reason?: string | null
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED'
  leaveType?: LeaveType | null
  employee?: Employee | null
  approvals?: { id: string; approverId: string; approvalLevel: number; status: string; remarks?: string | null }[]
}

type PendingApproval = {
  id: string
  leaveRequestId: string
  leaveRequest: LeaveRequest
  approvalLevel: number
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
}

function asArray<T>(payload: any): T[] {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.data)) return payload.data
  if (Array.isArray(payload?.data?.data)) return payload.data.data
  return []
}

export default function LeaveRequestsPage() {
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [requests, setRequests] = useState<LeaveRequest[]>([])
  const [pending, setPending] = useState<PendingApproval[]>([])

  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const [filter, setFilter] = useState('')
  const [approverId, setApproverId] = useState('')

  const [form, setForm] = useState({
    employeeId: '',
    leaveTypeId: '',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    reason: '',
  })

  const fetchRefs = async () => {
    try {
      const [typesRes, empRes] = await Promise.all([
        apiClient.get('/hr/leave/types'),
        apiClient.get('/hr/core/employees'),
      ])
      setLeaveTypes(asArray<LeaveType>(typesRes.data))
      setEmployees(asArray<Employee>(empRes.data))
    } catch (e) {
      console.error('Failed to load leave refs', e)
      setLeaveTypes([])
      setEmployees([])
    }
  }

  const fetchRequests = async () => {
    setLoading(true)
    try {
      const res = await apiClient.get('/hr/leave/requests')
      setRequests(asArray<LeaveRequest>(res.data))
    } catch (e) {
      console.error('Failed to load leave requests', e)
      setRequests([])
    } finally {
      setLoading(false)
    }
  }

  const fetchPending = async () => {
    if (!approverId) {
      setPending([])
      return
    }
    try {
      const res = await apiClient.get('/hr/leave/approvals/pending', { params: { approverId } })
      setPending(asArray<PendingApproval>(res.data))
    } catch (e) {
      console.error('Failed to load pending approvals', e)
      setPending([])
    }
  }

  useEffect(() => {
    fetchRefs()
    fetchRequests()
  }, [])

  useEffect(() => {
    fetchPending()
  }, [approverId])

  const filtered = useMemo(() => {
    if (!filter.trim()) return requests
    const q = filter.toLowerCase()
    return requests.filter((r) => {
      const empName = `${r.employee?.firstName || ''} ${r.employee?.lastName || ''}`.toLowerCase()
      return (
        empName.includes(q) ||
        (r.leaveType?.name || '').toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q)
      )
    })
  }, [requests, filter])

  const statusBadge = (s: LeaveRequest['status']) => {
    switch (s) {
      case 'APPROVED':
        return <Badge className="bg-green-100 text-green-700 border-green-200">Approved</Badge>
      case 'REJECTED':
        return <Badge className="bg-red-100 text-red-700 border-red-200">Rejected</Badge>
      case 'CANCELLED':
        return <Badge className="bg-gray-100 text-gray-700 border-gray-200">Cancelled</Badge>
      default:
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Pending</Badge>
    }
  }

  const openApply = () => {
    setForm((p) => ({ ...p, reason: '' }))
    setOpen(true)
  }

  const apply = async () => {
    if (!form.employeeId || !form.leaveTypeId) {
      toast.error('Please select employee and leave type')
      return
    }
    setSaving(true)
    try {
      await apiClient.post('/hr/leave/requests', form)
      setOpen(false)
      await fetchRequests()
      toast.success('Leave request submitted')
    } catch (e: any) {
      console.error('Failed to apply leave', e)
      const msg =
        e?.response?.data?.message ||
        e?.message ||
        'Failed to apply leave. Please check your inputs and try again.'
      toast.error(Array.isArray(msg) ? msg.join(', ') : msg)
    } finally {
      setSaving(false)
    }
  }

  const approve = async (approvalId: string) => {
    try {
      await apiClient.post(`/hr/leave/approvals/${approvalId}/approve`, {})
      await fetchPending()
      await fetchRequests()
      toast.success('Leave approved')
    } catch (e) {
      console.error('Approve failed', e)
      toast.error('Failed to approve leave')
    }
  }

  const reject = async (approvalId: string) => {
    const remarks = prompt('Rejection remarks?')
    if (!remarks) return
    try {
      await apiClient.post(`/hr/leave/approvals/${approvalId}/reject`, { remarks })
      await fetchPending()
      await fetchRequests()
      toast.success('Leave rejected')
    } catch (e) {
      console.error('Reject failed', e)
      toast.error('Failed to reject leave')
    }
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Leave Requests</h2>
          <p className="text-gray-500">Apply for leave, track status, and process approvals.</p>
        </div>
        <Button onClick={openApply} className="bg-green-600 hover:bg-green-700 text-white">
          <Plus className="mr-2 h-4 w-4" /> Apply Leave
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-white border-gray-200 shadow-sm md:col-span-2">
          <CardHeader className="pb-3 flex items-center justify-between">
            <CardTitle className="text-lg font-semibold text-gray-900">All Requests</CardTitle>
            <Input
              placeholder="Filter by employee/type/status..."
              className="bg-gray-50 border-gray-200 max-w-sm"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </CardHeader>
          <CardContent>
            <div className="rounded-md border border-gray-200 overflow-hidden">
              <Table>
                <TableHeader className="bg-gray-50">
                  <TableRow>
                    <TableHead className="font-semibold text-gray-900">Employee</TableHead>
                    <TableHead className="font-semibold text-gray-900">Type</TableHead>
                    <TableHead className="font-semibold text-gray-900">Dates</TableHead>
                    <TableHead className="font-semibold text-gray-900">Days</TableHead>
                    <TableHead className="font-semibold text-gray-900">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center text-gray-500">
                        Loading requests...
                      </TableCell>
                    </TableRow>
                  ) : filtered.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center text-gray-500">
                        No leave requests found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filtered.map((r) => (
                      <TableRow key={r.id} className="hover:bg-gray-50">
                        <TableCell className="text-gray-900 font-medium">
                          {r.employee ? `${r.employee.firstName} ${r.employee.lastName}` : r.employeeId}
                        </TableCell>
                        <TableCell className="text-gray-700">{r.leaveType?.name || 'Unknown'}</TableCell>
                        <TableCell className="text-gray-700">
                          {(r.startDate || '').toString().slice(0, 10)} → {(r.endDate || '').toString().slice(0, 10)}
                        </TableCell>
                        <TableCell className="text-gray-700">{r.totalDays}</TableCell>
                        <TableCell>{statusBadge(r.status)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-gray-200 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-semibold text-gray-900">Manager Approval Panel</CardTitle>
            <p className="text-sm text-gray-500">
              Enter an approver employee ID to load pending approvals.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              placeholder="Approver employee ID..."
              className="bg-gray-50 border-gray-200"
              value={approverId}
              onChange={(e) => setApproverId(e.target.value)}
            />
            <div className="space-y-2">
              {pending.length === 0 ? (
                <div className="text-sm text-gray-500">No pending approvals.</div>
              ) : (
                pending.map((p) => (
                  <div key={p.id} className="border border-gray-200 rounded-md p-3">
                    <div className="text-sm font-medium text-gray-900">
                      {p.leaveRequest?.employee
                        ? `${p.leaveRequest.employee.firstName} ${p.leaveRequest.employee.lastName}`
                        : p.leaveRequest?.employeeId}
                    </div>
                    <div className="text-xs text-gray-500">
                      {p.leaveRequest?.leaveType?.name} • {(p.leaveRequest?.startDate || '').slice(0, 10)} →{' '}
                      {(p.leaveRequest?.endDate || '').slice(0, 10)} • {p.leaveRequest?.totalDays} day(s)
                    </div>
                    <div className="mt-2 flex gap-2">
                      <Button
                        onClick={() => approve(p.id)}
                        className="bg-green-600 hover:bg-green-700 text-white"
                      >
                        Approve
                      </Button>
                      <Button
                        variant="outline"
                        className="border-red-200 text-red-700 hover:bg-red-50"
                        onClick={() => reject(p.id)}
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>Apply Leave</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1">
              <label className="text-sm text-gray-700">Employee</label>
              <Select value={form.employeeId} onValueChange={(v) => setForm((p) => ({ ...p, employeeId: v }))}>
                <SelectTrigger className="bg-gray-50 border-gray-200">
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.employeeCode} - {e.firstName} {e.lastName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-1">
              <label className="text-sm text-gray-700">Leave Type</label>
              <Select value={form.leaveTypeId} onValueChange={(v) => setForm((p) => ({ ...p, leaveTypeId: v }))}>
                <SelectTrigger className="bg-gray-50 border-gray-200">
                  <SelectValue placeholder="Select leave type" />
                </SelectTrigger>
                <SelectContent>
                  {leaveTypes.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1">
                <label className="text-sm text-gray-700">Start date</label>
                <Input
                  type="date"
                  className="bg-gray-50 border-gray-200"
                  value={form.startDate}
                  onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
                />
              </div>
              <div className="grid gap-1">
                <label className="text-sm text-gray-700">End date</label>
                <Input
                  type="date"
                  className="bg-gray-50 border-gray-200"
                  value={form.endDate}
                  onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid gap-1">
              <label className="text-sm text-gray-700">Reason</label>
              <Input
                className="bg-gray-50 border-gray-200"
                value={form.reason}
                onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="border-gray-200" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={apply} disabled={saving} className="bg-green-600 hover:bg-green-700 text-white">
              {saving ? 'Submitting...' : 'Submit'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

