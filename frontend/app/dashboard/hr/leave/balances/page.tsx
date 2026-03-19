'use client'

import { useEffect, useState } from 'react'
import { toast } from 'react-hot-toast'
import { apiClient } from '@/lib/api-client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

type LeaveType = { id: string; name: string }
type LeaveBalance = {
  id: string
  year: number
  totalDays: number
  usedDays: number
  remainingDays: number
  leaveType?: LeaveType | null
}

type Employee = {
  id: string
  employeeCode: string
  firstName: string
  lastName: string
}

function asArray<T>(payload: any): T[] {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.data)) return payload.data
  if (Array.isArray(payload?.data?.data)) return payload.data.data
  return []
}

export default function LeaveBalancesPage() {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [employeeId, setEmployeeId] = useState('')
  const [year, setYear] = useState(() => new Date().getFullYear())
  const [rows, setRows] = useState<LeaveBalance[]>([])
  const [loading, setLoading] = useState(false)
  const [initializing, setInitializing] = useState(false)

  const fetchBalances = async () => {
    if (!employeeId) return
    setLoading(true)
    try {
      const res = await apiClient.get('/hr/leave/balances', { params: { employeeId, year } })
      setRows(asArray<LeaveBalance>(res.data))
    } catch (e) {
      console.error('Failed to load leave balances', e)
      setRows([])
    } finally {
      setLoading(false)
    }
  }

  const fetchEmployees = async () => {
    try {
      const res = await apiClient.get<Employee[] | { data: Employee[] } | any>('/hr/core/employees')
      const list = asArray<Employee>(res.data)
      setEmployees(list)
      if (!employeeId && list.length > 0) {
        setEmployeeId(list[0].id)
      }
    } catch (e) {
      console.error('Failed to load employees for leave balances', e)
      setEmployees([])
    }
  }

  const initializeYear = async () => {
    setInitializing(true)
    try {
      await apiClient.post('/hr/leave/balances/initialize-year', { year })
      toast.success(`Leave balances initialized for ${year}`)
      if (employeeId) {
        await fetchBalances()
      }
    } catch (e: any) {
      console.error('Failed to initialize balances', e)
      const msg =
        e?.response?.data?.message ||
        e?.message ||
        'Failed to initialize yearly leave balances.'
      toast.error(Array.isArray(msg) ? msg.join(', ') : msg)
    } finally {
      setInitializing(false)
    }
  }

  useEffect(() => {
    fetchEmployees()
  }, [])

  useEffect(() => {
    if (employeeId) {
      fetchBalances()
    }
  }, [employeeId, year])

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Leave Balances</h2>
          <p className="text-gray-500">View yearly leave entitlement and usage.</p>
        </div>
      </div>

      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3 flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900">Lookup</CardTitle>
          <div className="flex items-center gap-2">
            <Select value={employeeId} onValueChange={(v) => setEmployeeId(v)}>
              <SelectTrigger className="bg-gray-50 border-gray-200 min-w-[240px]">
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
            <Input
              type="number"
              className="bg-gray-50 border-gray-200 w-[120px]"
              value={String(year)}
              onChange={(e) => setYear(Number(e.target.value))}
            />
            <Button onClick={fetchBalances} className="bg-green-600 hover:bg-green-700 text-white">
              Load
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={initializeYear}
              disabled={initializing}
              className="border-gray-200"
            >
              {initializing ? 'Initializing...' : 'Init Year'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-gray-200 overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead className="font-semibold text-gray-900">Leave Type</TableHead>
                  <TableHead className="font-semibold text-gray-900">Total</TableHead>
                  <TableHead className="font-semibold text-gray-900">Used</TableHead>
                  <TableHead className="font-semibold text-gray-900">Remaining</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center text-gray-500">
                      Loading balances...
                    </TableCell>
                  </TableRow>
                ) : rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center text-gray-500">
                      {employeeId
                        ? 'No leave balances found for this employee/year.'
                        : 'Select an employee to view balances.'}
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((r) => (
                    <TableRow key={r.id} className="hover:bg-gray-50">
                      <TableCell className="font-medium text-gray-900">
                        {r.leaveType?.name || 'Unknown'}
                      </TableCell>
                      <TableCell className="text-gray-700">{r.totalDays}</TableCell>
                      <TableCell className="text-gray-700">{r.usedDays}</TableCell>
                      <TableCell className="text-gray-700">{r.remainingDays}</TableCell>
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

