'use client'

import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Archive, FileText, Wallet } from 'lucide-react'

export default function LeaveDashboardPage() {
  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Leave</h2>
          <p className="text-gray-500">Apply for leave, track requests, and manage approvals.</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-white border-gray-200 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <FileText className="h-5 w-5 text-gray-600" /> Leave Types
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-600">Configure leave types that employees can apply for.</p>
            <Button asChild variant="outline" className="border-gray-200 w-full">
              <Link href="/dashboard/hr/leave/types">Manage Leave Types</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="bg-white border-gray-200 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <FileText className="h-5 w-5 text-gray-600" /> Leave Requests
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-600">Apply for leave and view request history.</p>
            <Button asChild className="bg-green-600 hover:bg-green-700 text-white w-full">
              <Link href="/dashboard/hr/leave/requests">Open Requests</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="bg-white border-gray-200 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Wallet className="h-5 w-5 text-gray-600" /> Leave Balances
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-600">View yearly balances and usage per leave type.</p>
            <Button asChild variant="outline" className="border-gray-200 w-full">
              <Link href="/dashboard/hr/leave/balances">Open Balances</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="bg-white border-gray-200 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Archive className="h-5 w-5 text-gray-600" /> Approvals
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-600">Managers can review and approve pending requests.</p>
            <Button asChild variant="outline" className="border-gray-200 w-full">
              <Link href="/dashboard/hr/leave/requests">Open Approval Panel</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

