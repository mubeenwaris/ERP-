'use client'

import { useEffect, useState } from 'react'
import { apiClient } from '@/lib/api-client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Plus, Users, Briefcase, Calendar, CheckCircle } from 'lucide-react'

type RecruitmentStats = {
  totalRequisitions: number
  openRequisitions: number
  totalCandidates: number
  totalApplications: number
  applicationsByStage: Record<string, number>
  upcomingInterviews: number
  pendingOffers: number
}

type JobRequisition = {
  id: string
  title: string
  department: { name: string }
  position: { title: string }
  employmentType: string
  openings: number
  status: string
  createdAt: string
  _count: { applications: number }
}

export default function RecruitmentPage() {
  const [stats, setStats] = useState<RecruitmentStats | null>(null)
  const [requisitions, setRequisitions] = useState<JobRequisition[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, requisitionsRes] = await Promise.all([
          apiClient.get('/hr/recruitment/stats'),
          apiClient.get('/hr/recruitment/job-requisitions?limit=5'),
        ])
        
        // Handle wrapped responses from ResponseInterceptor
        const statsData = statsRes.data
        const requisitionsData = requisitionsRes.data
        
        setStats(statsData.success ? statsData.data : statsData)
        
        const reqItems = requisitionsData.success ? requisitionsData.data.items : requisitionsData.items
        setRequisitions(reqItems || [])
      } catch (error) {
        console.error('Failed to fetch recruitment data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  const statusBadge = (status: string) => {
    switch (status) {
      case 'OPEN':
        return <Badge className="bg-green-100 text-green-700">Open</Badge>
      case 'CLOSED':
        return <Badge className="bg-gray-100 text-gray-700">Closed</Badge>
      case 'HOLD':
        return <Badge className="bg-yellow-100 text-yellow-700">Hold</Badge>
      default:
        return <Badge className="bg-gray-100 text-gray-700">{status}</Badge>
    }
  }

  if (loading) {
    return (
      <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-gray-900">Recruitment</h2>
            <p className="text-gray-500">Manage job requisitions, candidates, and hiring process.</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="bg-white border-gray-200 shadow-sm animate-pulse">
              <CardHeader className="pb-2">
                <div className="h-4 bg-gray-200 rounded w-20"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-gray-200 rounded w-16"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Recruitment</h2>
          <p className="text-gray-500">Manage job requisitions, candidates, and hiring process.</p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => window.location.href = '/dashboard/hr/recruitment/candidates'}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Candidate
          </Button>
          <Button
            onClick={() => window.location.href = '/dashboard/hr/recruitment/job-requisitions'}
            className="bg-green-600 hover:bg-green-700 text-white"
          >
            <Briefcase className="mr-2 h-4 w-4" />
            Job Requisition
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="bg-white border-gray-200 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center">
                <Briefcase className="mr-2 h-4 w-4" />
                Open Requisitions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{stats.openRequisitions}</div>
              <p className="text-xs text-gray-500">
                of {stats.totalRequisitions} total
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white border-gray-200 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center">
                <Users className="mr-2 h-4 w-4" />
                Total Candidates
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{stats.totalCandidates}</div>
              <p className="text-xs text-gray-500">in talent pool</p>
            </CardContent>
          </Card>

          <Card className="bg-white border-gray-200 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center">
                <Calendar className="mr-2 h-4 w-4" />
                Upcoming Interviews
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{stats.upcomingInterviews}</div>
              <p className="text-xs text-gray-500">scheduled</p>
            </CardContent>
          </Card>

          <Card className="bg-white border-gray-200 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center">
                <CheckCircle className="mr-2 h-4 w-4" />
                Pending Offers
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{stats.pendingOffers}</div>
              <p className="text-xs text-gray-500">awaiting response</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recent Job Requisitions */}
      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3 flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900">Recent Job Requisitions</CardTitle>
          <Button
            variant="outline"
            onClick={() => window.location.href = '/dashboard/hr/recruitment/job-requisitions'}
          >
            View All
          </Button>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-gray-200 overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead className="font-semibold text-gray-900">Title</TableHead>
                  <TableHead className="font-semibold text-gray-900">Department</TableHead>
                  <TableHead className="font-semibold text-gray-900">Position</TableHead>
                  <TableHead className="font-semibold text-gray-900">Type</TableHead>
                  <TableHead className="font-semibold text-gray-900">Openings</TableHead>
                  <TableHead className="font-semibold text-gray-900">Applications</TableHead>
                  <TableHead className="font-semibold text-gray-900">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requisitions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-gray-500">
                      No job requisitions found.
                    </TableCell>
                  </TableRow>
                ) : (
                  requisitions.map((req) => (
                    <TableRow key={req.id} className="hover:bg-gray-50 cursor-pointer">
                      <TableCell className="text-gray-900 font-medium">{req.title}</TableCell>
                      <TableCell className="text-gray-700">{req.department.name}</TableCell>
                      <TableCell className="text-gray-700">{req.position.title}</TableCell>
                      <TableCell className="text-gray-700">{req.employmentType}</TableCell>
                      <TableCell className="text-gray-700">{req.openings}</TableCell>
                      <TableCell className="text-gray-700">{req._count.applications}</TableCell>
                      <TableCell>{statusBadge(req.status)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Application Pipeline */}
      {stats && (
        <Card className="bg-white border-gray-200 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-semibold text-gray-900">Application Pipeline</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
              {Object.entries(stats.applicationsByStage).map(([stage, count]) => (
                <Card key={stage} className="bg-gray-50 border-gray-200">
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-gray-900">{count}</div>
                    <div className="text-sm text-gray-600 capitalize">{stage.toLowerCase()}</div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
