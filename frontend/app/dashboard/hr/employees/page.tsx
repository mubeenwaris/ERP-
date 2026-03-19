'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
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
import { Badge } from '@/components/ui/badge'
import { Plus, Search } from 'lucide-react'

type Employee = {
  id: string
  employeeCode: string
  firstName: string
  lastName: string
  email?: string | null
  phone?: string | null
  status: 'ACTIVE' | 'INACTIVE' | 'TERMINATED' | 'ONBOARDING'
  department?: { id: string; name: string } | null
  position?: { id: string; title: string } | null
  manager?: { id: string; employeeCode: string; firstName: string; lastName: string } | null
}

type PaginatedResponse<T> = {
  data: T[]
  meta?: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

export default function EmployeesPage() {
  const router = useRouter()
  const [employees, setEmployees] = useState<Employee[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const fetchEmployees = async () => {
      setLoading(true)
      try {
        const res = await apiClient.get<PaginatedResponse<Employee> | Employee[]>('/hr/core/employees')
        const payload: any = res.data
        if (Array.isArray(payload)) {
          setEmployees(payload)
        } else if (Array.isArray(payload.data)) {
          setEmployees(payload.data)
        } else if (Array.isArray(payload?.data?.data)) {
          setEmployees(payload.data.data)
        } else {
          setEmployees([])
        }
      } catch (error) {
        console.error('Failed to load employees', error)
        setEmployees([])
      } finally {
        setLoading(false)
      }
    }
    fetchEmployees()
  }, [])

  const filteredEmployees = useMemo(() => {
    if (!search.trim()) return employees
    const q = search.toLowerCase()
    return employees.filter((e) => {
      const fullName = `${e.firstName || ''} ${e.lastName || ''}`.toLowerCase()
      return (
        e.employeeCode.toLowerCase().includes(q) ||
        fullName.includes(q) ||
        (e.email || '').toLowerCase().includes(q) ||
        (e.department?.name || '').toLowerCase().includes(q) ||
        (e.position?.title || '').toLowerCase().includes(q)
      )
    })
  }, [employees, search])

  const renderStatusBadge = (status: Employee['status']) => {
    switch (status) {
      case 'ACTIVE':
        return <Badge className="bg-green-100 text-green-700 border-green-200">Active</Badge>
      case 'ONBOARDING':
        return <Badge className="bg-blue-100 text-blue-700 border-blue-200">Onboarding</Badge>
      case 'TERMINATED':
        return <Badge className="bg-red-100 text-red-700 border-red-200">Terminated</Badge>
      default:
        return <Badge className="bg-gray-100 text-gray-700 border-gray-200">Inactive</Badge>
    }
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Employees</h2>
          <p className="text-gray-500">Manage employee records and core HR data.</p>
        </div>
        <Button
          onClick={() => router.push('/dashboard/hr/employees/create')}
          className="bg-green-600 hover:bg-green-700 text-white"
        >
          <Plus className="mr-2 h-4 w-4" /> Add Employee
        </Button>
      </div>

      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3 flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900">Employee Directory</CardTitle>
          <div className="flex items-center gap-2 max-w-sm w-full">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
              <Input
                placeholder="Search by name, code, email..."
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
                  <TableHead className="font-semibold text-gray-900">Employee</TableHead>
                  <TableHead className="font-semibold text-gray-900">Code</TableHead>
                  <TableHead className="font-semibold text-gray-900">Department</TableHead>
                  <TableHead className="font-semibold text-gray-900">Position</TableHead>
                  <TableHead className="font-semibold text-gray-900">Manager</TableHead>
                  <TableHead className="font-semibold text-gray-900">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-gray-500">
                      Loading employees...
                    </TableCell>
                  </TableRow>
                ) : filteredEmployees.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-gray-500">
                      No employees found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredEmployees.map((emp) => (
                    <TableRow
                      key={emp.id}
                      className="hover:bg-gray-50 cursor-pointer"
                      onClick={() => router.push(`/dashboard/hr/employees/${emp.id}`)}
                    >
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium text-gray-900">
                            {emp.firstName} {emp.lastName}
                          </span>
                          <span className="text-xs text-gray-500">{emp.email || 'No email'}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-gray-700">{emp.employeeCode}</TableCell>
                      <TableCell className="text-gray-700">
                        {emp.department?.name || <span className="text-gray-400">Unassigned</span>}
                      </TableCell>
                      <TableCell className="text-gray-700">
                        {emp.position?.title || <span className="text-gray-400">Unassigned</span>}
                      </TableCell>
                      <TableCell className="text-gray-700">
                        {emp.manager ? (
                          `${emp.manager.firstName} ${emp.manager.lastName}`
                        ) : (
                          <span className="text-gray-400">None</span>
                        )}
                      </TableCell>
                      <TableCell>{renderStatusBadge(emp.status)}</TableCell>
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

