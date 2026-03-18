'use client'

import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { FileText, Wallet, ClipboardList } from 'lucide-react'

export default function PayrollDashboardPage() {
  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Payroll</h2>
          <p className="text-gray-500">Run payroll, manage salary structures, and view payslips.</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-white border-gray-200 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-gray-600" /> Payroll Runs
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-600">Create, calculate, approve, and post monthly payroll runs.</p>
            <Button asChild className="bg-green-600 hover:bg-green-700 text-white w-full">
              <Link href="/dashboard/hr/payroll/runs">Open Payroll Runs</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="bg-white border-gray-200 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Wallet className="h-5 w-5 text-gray-600" /> Salary Structures
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-600">Configure salary structures and components per employee.</p>
            <Button asChild variant="outline" className="border-gray-200 w-full">
              <Link href="/dashboard/hr/payroll/salary-structures">Manage Structures</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="bg-white border-gray-200 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <FileText className="h-5 w-5 text-gray-600" /> Payslips
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-600">Browse and download employee payslips.</p>
            <Button asChild variant="outline" className="border-gray-200 w-full">
              <Link href="/dashboard/hr/payroll/payslips">View Payslips</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

