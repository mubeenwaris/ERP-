'use client'

import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '@/lib/api-client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'

type AttendanceRow = {
  id: string
  employeeId: string
  employee?: {
    id: string
    employeeCode: string
    firstName: string
    lastName: string
    department?: { id: string; name: string } | null
  }
  checkInTime?: string | null
  checkOutTime?: string | null
  source: 'MANUAL' | 'BIOMETRIC' | 'API'
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'HALF_DAY' | 'LEAVE'
}

function asArray<T>(payload: any): T[] {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.data)) return payload.data
  if (Array.isArray(payload?.data?.data)) return payload.data.data
  return []
}

export default function AttendancePage() {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [rows, setRows] = useState<AttendanceRow[]>([])

  const fetchRows = async (d: string) => {
    setLoading(true)
    try {
      const res = await apiClient.get('/hr/attendance/summary/daily', { params: { date: d } })
      const payload = res.data
      setRows(asArray<AttendanceRow>(payload?.data ?? payload))
    } catch (e) {
      console.error('Failed to load attendance', e)
      setRows([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRows(date)
  }, [date])

  const filtered = useMemo(() => {
    if (!search.trim()) return rows
    const q = search.toLowerCase()
    return rows.filter((r) => {
      const name = `${r.employee?.firstName || ''} ${r.employee?.lastName || ''}`.toLowerCase()
      return (
        name.includes(q) ||
        (r.employee?.employeeCode || '').toLowerCase().includes(q) ||
        (r.employee?.department?.name || '').toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q)
      )
    })
  }, [rows, search])

  const statusBadge = (s: AttendanceRow['status']) => {
    switch (s) {
      case 'PRESENT':
        return <Badge className="bg-green-100 text-green-700 border-green-200">Present</Badge>
      case 'LATE':
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Late</Badge>
      case 'HALF_DAY':
        return <Badge className="bg-blue-100 text-blue-700 border-blue-200">Half Day</Badge>
      case 'LEAVE':
        return <Badge className="bg-purple-100 text-purple-700 border-purple-200">Leave</Badge>
      default:
        return <Badge className="bg-red-100 text-red-700 border-red-200">Absent</Badge>
    }
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Attendance</h2>
          <p className="text-gray-500">Daily attendance summary and employee logs.</p>
        </div>
      </div>

      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3 flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900">Daily Attendance</CardTitle>
          <div className="flex items-center gap-2">
            <Input
              type="date"
              className="bg-gray-50 border-gray-200"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <Input
              placeholder="Filter by employee, dept, status..."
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
                  <TableHead className="font-semibold text-gray-900">Employee</TableHead>
                  <TableHead className="font-semibold text-gray-900">Department</TableHead>
                  <TableHead className="font-semibold text-gray-900">Check In</TableHead>
                  <TableHead className="font-semibold text-gray-900">Check Out</TableHead>
                  <TableHead className="font-semibold text-gray-900">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center text-gray-500">
                      Loading attendance...
                    </TableCell>
                  </TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center text-gray-500">
                      No attendance records.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((r) => (
                    <TableRow key={r.id} className="hover:bg-gray-50">
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium text-gray-900">
                            {r.employee?.firstName} {r.employee?.lastName}
                          </span>
                          <span className="text-xs text-gray-500">{r.employee?.employeeCode}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-gray-700">
                        {r.employee?.department?.name || <span className="text-gray-400">Unassigned</span>}
                      </TableCell>
                      <TableCell className="text-gray-700">{r.checkInTime ? r.checkInTime.slice(11, 16) : '-'}</TableCell>
                      <TableCell className="text-gray-700">{r.checkOutTime ? r.checkOutTime.slice(11, 16) : '-'}</TableCell>
                      <TableCell>{statusBadge(r.status)}</TableCell>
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

