'use client'

import { useEffect, useState } from 'react'
import { apiClient } from '@/lib/api-client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Download } from 'lucide-react'

type Payslip = {
  id: string
  employeeId: string
  month: number
  year: number
  grossSalary: string
  deductions: string
  netSalary: string
}

type Employee = {
  id: string
  employeeCode: string
  firstName: string
  lastName: string
}

export default function PayslipsPage() {
  const [payslips, setPayslips] = useState<Payslip[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [filters, setFilters] = useState({ employeeId: '', year: new Date().getFullYear(), month: 0 })
  const [loading, setLoading] = useState(false)

  const getEmployeeName = (employeeId: string) => {
    const emp = employees.find(e => e.id === employeeId)
    return emp ? `${emp.firstName} ${emp.lastName}` : employeeId
  }

  const fetchEmployees = async () => {
    try {
      const res = await apiClient.get('/hr/core/employees')
      const data: any = res.data
      let empArr: Employee[] = []
      if (data && typeof data === 'object') {
        if (Array.isArray(data.data)) {
          empArr = data.data
        } else if (data.success && Array.isArray(data.data?.data)) {
          empArr = data.data.data
        } else if (Array.isArray(data)) {
          empArr = data
        }
      }
      setEmployees(empArr)
    } catch (e) {
      console.error('Failed to load employees', e)
      setEmployees([])
    }
  }

  const fetchPayslips = async () => {
    setLoading(true)
    try {
      const params: any = {}
      if (filters.employeeId) params.employeeId = filters.employeeId
      if (filters.year) params.year = filters.year
      if (filters.month) params.month = filters.month
      const res = await apiClient.get('/hr/payroll/payslips', { params })
      const data: any = res.data
      setPayslips(Array.isArray(data) ? data : data.data || [])
    } catch (e) {
      console.error('Failed to load payslips', e)
      setPayslips([])
    } finally {
      setLoading(false)
    }
  }

  const downloadPayslipPDF = async (employeeId: string, year: number, month: number) => {
    try {
      const response = await apiClient.get(`/hr/payroll/payslips-pdf/${employeeId}`, {
        params: { year, month },
        responseType: 'blob'
      })
      
      // Create download link
      const blob = new Blob([response.data], { type: 'application/pdf' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `payslip-${employeeId}-${year}-${month}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Failed to download payslip PDF', error)
    }
  }

  useEffect(() => {
    fetchEmployees()
    fetchPayslips()
  }, [])

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Payslips</h2>
          <p className="text-gray-500">Browse generated payslips.</p>
        </div>
      </div>

      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3 flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900">Filters</CardTitle>
          <div className="flex items-center gap-2">
            <Select
              value={filters.employeeId || 'all'}
              onValueChange={(v) => setFilters((p) => ({ ...p, employeeId: v === 'all' ? '' : v }))}
            >
              <SelectTrigger className="bg-gray-50 border-gray-200 w-[280px]">
                <SelectValue placeholder="All Employees" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Employees</SelectItem>
                {employees.map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.employeeCode} - {e.firstName} {e.lastName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              type="number"
              className="bg-gray-50 border-gray-200 w-[100px]"
              value={String(filters.year)}
              onChange={(e) => setFilters((p) => ({ ...p, year: Number(e.target.value) }))}
            />
            <Input
              type="number"
              placeholder="Month"
              className="bg-gray-50 border-gray-200 w-[100px]"
              value={filters.month || ''}
              onChange={(e) => setFilters((p) => ({ ...p, month: Number(e.target.value) || 0 }))}
            />
            <button
              className="px-3 py-2 rounded-md bg-green-600 hover:bg-green-700 text-white text-sm"
              onClick={fetchPayslips}
            >
              Apply
            </button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-gray-200 overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead className="font-semibold text-gray-900">Employee</TableHead>
                  <TableHead className="font-semibold text-gray-900">Month</TableHead>
                  <TableHead className="font-semibold text-gray-900">Year</TableHead>
                  <TableHead className="font-semibold text-gray-900">Gross</TableHead>
                  <TableHead className="font-semibold text-gray-900">Deductions</TableHead>
                  <TableHead className="font-semibold text-gray-900">Net</TableHead>
                  <TableHead className="font-semibold text-gray-900">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-gray-500">
                      Loading payslips...
                    </TableCell>
                  </TableRow>
                ) : payslips.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-gray-500">
                      No payslips found.
                    </TableCell>
                  </TableRow>
                ) : (
                  payslips.map((p) => (
                    <TableRow key={p.id} className="hover:bg-gray-50">
                      <TableCell className="text-gray-700">{getEmployeeName(p.employeeId)}</TableCell>
                      <TableCell className="text-gray-700">{p.month}</TableCell>
                      <TableCell className="text-gray-700">{p.year}</TableCell>
                      <TableCell className="text-gray-700">{Number(p.grossSalary).toFixed(2)}</TableCell>
                      <TableCell className="text-gray-700">{Number(p.deductions).toFixed(2)}</TableCell>
                      <TableCell className="text-gray-700">{Number(p.netSalary).toFixed(2)}</TableCell>
                      <TableCell className="text-gray-700">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => downloadPayslipPDF(p.employeeId, p.year, p.month)}
                          className="flex items-center gap-2"
                        >
                          <Download className="w-4 h-4" />
                          PDF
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

