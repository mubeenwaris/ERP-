'use client'

import { useEffect, useState } from 'react'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Plus, Search, Calendar, User, Briefcase, Eye, Edit, Trash } from 'lucide-react'

type Interview = {
  id: string
  application: {
    id: string
    candidate: {
      firstName: string
      lastName: string
      email: string
    }
    requisition: {
      title: string
      department: { name: string }
      position: { title: string }
    }
  }
  interviewer: {
    id: string
    name: string
    email: string
  }
  interviewDate: string
  interviewType: string
  result?: string
  feedback?: string
  createdAt: string
}

export default function InterviewsPage() {
  const [interviews, setInterviews] = useState<Interview[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({
    applicationId: '',
    interviewerId: '',
    dateFrom: '',
    dateTo: '',
  })

  useEffect(() => {
    fetchInterviews()
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchInterviews()
    }, 300)
    return () => clearTimeout(timer)
  }, [search, filters])

  const fetchInterviews = async () => {
    setLoading(true)
    try {
      const params: any = {}
      if (search) params.search = search
      if (filters.applicationId) params.applicationId = filters.applicationId
      if (filters.interviewerId) params.interviewerId = filters.interviewerId
      if (filters.dateFrom) params.dateFrom = filters.dateFrom
      if (filters.dateTo) params.dateTo = filters.dateTo

      const res = await apiClient.get('/hr/recruitment/interviews', { params })
      setInterviews(res.data.items || [])
    } catch (error) {
      console.error('Failed to fetch interviews:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this interview?')) return
    
    try {
      await apiClient.delete(`/hr/recruitment/interviews/${id}`)
      fetchInterviews()
    } catch (error) {
      console.error('Failed to delete interview:', error)
      alert('Failed to delete interview')
    }
  }

  const resultBadge = (result?: string) => {
    if (!result) return <Badge variant="outline">Pending</Badge>
    
    switch (result.toLowerCase()) {
      case 'pass':
      case 'selected':
        return <Badge className="bg-green-100 text-green-700">Pass</Badge>
      case 'fail':
      case 'rejected':
        return <Badge className="bg-red-100 text-red-700">Fail</Badge>
      default:
        return <Badge variant="outline">{result}</Badge>
    }
  }

  const isUpcoming = (date: string) => {
    return new Date(date) > new Date()
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Interviews</h2>
          <p className="text-gray-500">Schedule and manage candidate interviews.</p>
        </div>
        <Button className="bg-blue-600 hover:bg-blue-700 text-white">
          <Plus className="mr-2 h-4 w-4" />
          Schedule Interview
        </Button>
      </div>

      {/* Filters */}
      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-semibold text-gray-900">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <Input
                placeholder="Search interviews..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-gray-50 border-gray-200"
              />
            </div>
            <Input
              type="date"
              placeholder="From Date"
              value={filters.dateFrom}
              onChange={(e) => setFilters(p => ({ ...p, dateFrom: e.target.value }))}
              className="bg-gray-50 border-gray-200 w-[150px]"
            />
            <Input
              type="date"
              placeholder="To Date"
              value={filters.dateTo}
              onChange={(e) => setFilters(p => ({ ...p, dateTo: e.target.value }))}
              className="bg-gray-50 border-gray-200 w-[150px]"
            />
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-semibold text-gray-900">All Interviews</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-gray-200 overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead className="font-semibold text-gray-900">Candidate</TableHead>
                  <TableHead className="font-semibold text-gray-900">Position</TableHead>
                  <TableHead className="font-semibold text-gray-900">Interviewer</TableHead>
                  <TableHead className="font-semibold text-gray-900">Date</TableHead>
                  <TableHead className="font-semibold text-gray-900">Type</TableHead>
                  <TableHead className="font-semibold text-gray-900">Result</TableHead>
                  <TableHead className="font-semibold text-gray-900">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-gray-500">
                      Loading interviews...
                    </TableCell>
                  </TableRow>
                ) : interviews.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-gray-500">
                      No interviews found.
                    </TableCell>
                  </TableRow>
                ) : (
                  interviews.map((interview) => (
                    <TableRow 
                      key={interview.id} 
                      className={`hover:bg-gray-50 ${isUpcoming(interview.interviewDate) ? 'bg-blue-50' : ''}`}
                    >
                      <TableCell className="text-gray-900 font-medium">
                        <div>
                          <div>{interview.application.candidate.firstName} {interview.application.candidate.lastName}</div>
                          <div className="text-sm text-gray-500">{interview.application.candidate.email}</div>
                        </div>
                      </TableCell>
                      <TableCell className="text-gray-700">
                        <div>
                          <div>{interview.application.requisition.title}</div>
                          <div className="text-sm text-gray-500">{interview.application.requisition.department.name}</div>
                        </div>
                      </TableCell>
                      <TableCell className="text-gray-700">
                        <div>
                          <div>{interview.interviewer.name}</div>
                          <div className="text-sm text-gray-500">{interview.interviewer.email}</div>
                        </div>
                      </TableCell>
                      <TableCell className="text-gray-700">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          <div>
                            <div>{new Date(interview.interviewDate).toLocaleDateString()}</div>
                            <div className="text-sm text-gray-500">
                              {new Date(interview.interviewDate).toLocaleTimeString()}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-gray-700">{interview.interviewType}</TableCell>
                      <TableCell>{resultBadge(interview.result)}</TableCell>
                      <TableCell className="space-x-2">
                        <Button size="sm" variant="outline" className="border-gray-200">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="outline" className="border-gray-200">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-red-300 text-red-600 hover:bg-red-50"
                          onClick={() => handleDelete(interview.id)}
                        >
                          <Trash className="h-4 w-4" />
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
