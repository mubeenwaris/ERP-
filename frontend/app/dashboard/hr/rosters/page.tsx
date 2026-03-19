'use client'

import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '@/lib/api-client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

type Employee = { id: string; employeeCode: string; firstName: string; lastName: string; department?: { id: string; name: string } | null }
type Shift = { id: string; name: string }
type Roster = { id: string; date: string; employeeId: string; shiftId: string; employee?: Employee; shift?: Shift }

function asArray<T>(payload: any): T[] {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.data)) return payload.data
  if (Array.isArray(payload?.data?.data)) return payload.data.data
  return []
}

export default function RostersPage() {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [shifts, setShifts] = useState<Shift[]>([])
  const [rosters, setRosters] = useState<Roster[]>([])
  const [loading, setLoading] = useState(false)

  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10))

  const [employeeId, setEmployeeId] = useState<string>('')
  const [shiftId, setShiftId] = useState<string>('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [search, setSearch] = useState('')

  const fetchRefs = async () => {
    try {
      const [empRes, shiftRes] = await Promise.all([
        apiClient.get('/hr/core/employees'),
        apiClient.get('/hr/attendance/shifts'),
      ])
      setEmployees(asArray<Employee>(empRes.data))
      setShifts(asArray<Shift>(shiftRes.data))
    } catch (e) {
      console.error('Failed to load rosters refs', e)
      setEmployees([])
      setShifts([])
    }
  }

  const fetchRosters = async () => {
    setLoading(true)
    try {
      const res = await apiClient.get('/hr/attendance/rosters', { params: { startDate, endDate } })
      setRosters(asArray<Roster>(res.data))
    } catch (e) {
      console.error('Failed to load rosters', e)
      setRosters([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRefs()
  }, [])

  useEffect(() => {
    fetchRosters()
  }, [startDate, endDate])

  const assign = async () => {
    if (!employeeId || !shiftId) return
    try {
      await apiClient.post('/hr/attendance/rosters', { employeeId, shiftId, date })
      await fetchRosters()
    } catch (e) {
      console.error('Failed to assign roster', e)
    }
  }

  const filtered = useMemo(() => {
    if (!search.trim()) return rosters
    const q = search.toLowerCase()
    return rosters.filter((r) => {
      const emp = r.employee
      const name = `${emp?.firstName || ''} ${emp?.lastName || ''}`.toLowerCase()
      return (
        name.includes(q) ||
        (emp?.employeeCode || '').toLowerCase().includes(q) ||
        (emp?.department?.name || '').toLowerCase().includes(q) ||
        (r.shift?.name || '').toLowerCase().includes(q)
      )
    })
  }, [rosters, search])

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Rosters</h2>
          <p className="text-gray-500">Assign shifts to employees and view rosters by date.</p>
        </div>
      </div>

      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-semibold text-gray-900">Assign Shift</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="grid gap-1">
              <label className="text-sm text-gray-700">Employee</label>
              <Select value={employeeId} onValueChange={setEmployeeId}>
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
              <label className="text-sm text-gray-700">Shift</label>
              <Select value={shiftId} onValueChange={setShiftId}>
                <SelectTrigger className="bg-gray-50 border-gray-200">
                  <SelectValue placeholder="Select shift" />
                </SelectTrigger>
                <SelectContent>
                  {shifts.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1">
              <label className="text-sm text-gray-700">Date</label>
              <Input
                type="date"
                className="bg-gray-50 border-gray-200"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="flex items-end">
              <Button onClick={assign} className="bg-green-600 hover:bg-green-700 text-white w-full">
                Assign
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3 flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900">Roster View</CardTitle>
          <div className="flex items-center gap-2">
            <Input
              type="date"
              className="bg-gray-50 border-gray-200"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <Input
              type="date"
              className="bg-gray-50 border-gray-200"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
            <Input
              placeholder="Filter..."
              className="bg-gray-50 border-gray-200"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-gray-200 overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead className="font-semibold text-gray-900">Date</TableHead>
                  <TableHead className="font-semibold text-gray-900">Employee</TableHead>
                  <TableHead className="font-semibold text-gray-900">Department</TableHead>
                  <TableHead className="font-semibold text-gray-900">Shift</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center text-gray-500">
                      Loading rosters...
                    </TableCell>
                  </TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center text-gray-500">
                      No rosters found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((r) => (
                    <TableRow key={r.id} className="hover:bg-gray-50">
                      <TableCell className="text-gray-700">
                        {(r.date || '').toString().slice(0, 10)}
                      </TableCell>
                      <TableCell className="text-gray-900 font-medium">
                        {r.employee ? `${r.employee.firstName} ${r.employee.lastName}` : r.employeeId}
                      </TableCell>
                      <TableCell className="text-gray-700">
                        {r.employee?.department?.name || <span className="text-gray-400">Unassigned</span>}
                      </TableCell>
                      <TableCell className="text-gray-700">{r.shift?.name || r.shiftId}</TableCell>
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

