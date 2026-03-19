'use client'

import { useEffect, useState } from 'react'
import { apiClient } from '@/lib/api-client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Plus, Search, User, Briefcase, Calendar, MessageSquare } from 'lucide-react'

type Application = {
  id: string
  candidate: {
    id: string
    firstName: string
    lastName: string
    email: string
    phone?: string
  }
  requisition: {
    id: string
    title: string
    department: { name: string }
    position: { title: string }
  }
  stage: 'APPLIED' | 'SCREENING' | 'INTERVIEW' | 'OFFERED' | 'REJECTED' | 'HIRED'
  status?: string
  notes?: string
  createdAt: string
  _count: { interviews: number; offers: number }
}

type JobRequisition = {
  id: string
  title: string
  department: { name: string }
  position: { title: string }
}

const STAGES = [
  { key: 'APPLIED', label: 'Applied', color: 'bg-gray-100 text-gray-700' },
  { key: 'SCREENING', label: 'Screening', color: 'bg-blue-100 text-blue-700' },
  { key: 'INTERVIEW', label: 'Interview', color: 'bg-yellow-100 text-yellow-700' },
  { key: 'OFFERED', label: 'Offered', color: 'bg-purple-100 text-purple-700' },
  { key: 'HIRED', label: 'Hired', color: 'bg-green-100 text-green-700' },
  { key: 'REJECTED', label: 'Rejected', color: 'bg-red-100 text-red-700' },
]

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([])
  const [requisitions, setRequisitions] = useState<JobRequisition[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [requisitionFilter, setRequisitionFilter] = useState('')
  const [stageFilter, setStageFilter] = useState('')

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchApplications()
    }, 300)
    return () => clearTimeout(timer)
  }, [search, requisitionFilter, stageFilter])

  const fetchData = async () => {
    try {
      const [applicationsRes, requisitionsRes] = await Promise.all([
        apiClient.get('/hr/recruitment/applications'),
        apiClient.get('/hr/recruitment/job-requisitions'),
      ])
      
      setApplications(applicationsRes.data.items || [])
      setRequisitions(requisitionsRes.data.items || [])
    } catch (error) {
      console.error('Failed to fetch data:', error)
    }
  }

  const fetchApplications = async () => {
    setLoading(true)
    try {
      const params: any = {}
      if (search) params.search = search
      if (requisitionFilter) params.requisitionId = requisitionFilter
      if (stageFilter) params.stage = stageFilter

      const res = await apiClient.get('/hr/recruitment/applications', { params })
      setApplications(res.data.items || [])
    } catch (error) {
      console.error('Failed to fetch applications:', error)
    } finally {
      setLoading(false)
    }
  }

  const updateApplicationStage = async (applicationId: string, newStage: string) => {
    try {
      await apiClient.put(`/hr/recruitment/applications/${applicationId}/stage`, {
        stage: newStage,
      })
      fetchApplications()
    } catch (error) {
      console.error('Failed to update application stage:', error)
      alert('Failed to update application stage')
    }
  }

  const getApplicationsByStage = (stage: string) => {
    return applications.filter(app => app.stage === stage)
  }

  const stageBadge = (stage: string) => {
    const stageConfig = STAGES.find(s => s.key === stage)
    return stageConfig ? <Badge className={stageConfig.color}>{stageConfig.label}</Badge> : null
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Applications</h2>
          <p className="text-gray-500">Manage candidate applications through the hiring pipeline.</p>
        </div>
        <Button className="bg-blue-600 hover:bg-blue-700 text-white">
          <Plus className="mr-2 h-4 w-4" />
          Create Application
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
                placeholder="Search applications..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-gray-50 border-gray-200"
              />
            </div>
            <Select value={requisitionFilter} onValueChange={setRequisitionFilter}>
              <SelectTrigger className="bg-gray-50 border-gray-200 w-[250px]">
                <SelectValue placeholder="All Job Requisitions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Job Requisitions</SelectItem>
                {requisitions.map((req) => (
                  <SelectItem key={req.id} value={req.id}>
                    {req.title} - {req.department.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={stageFilter} onValueChange={setStageFilter}>
              <SelectTrigger className="bg-gray-50 border-gray-200 w-[150px]">
                <SelectValue placeholder="All Stages" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Stages</SelectItem>
                {STAGES.map((stage) => (
                  <SelectItem key={stage.key} value={stage.key}>
                    {stage.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {STAGES.map((stage) => {
          const stageApplications = getApplicationsByStage(stage.key)
          
          return (
            <Card key={stage.key} className="bg-white border-gray-200 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-gray-900 flex items-center justify-between">
                  <span>{stage.label}</span>
                  <Badge variant="secondary" className="text-xs">
                    {stageApplications.length}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {loading ? (
                  <div className="text-center text-gray-500 py-4">
                    Loading...
                  </div>
                ) : stageApplications.length === 0 ? (
                  <div className="text-center text-gray-400 py-4 text-sm">
                    No applications
                  </div>
                ) : (
                  stageApplications.map((application) => (
                    <Card key={application.id} className="bg-gray-50 border-gray-200 cursor-pointer hover:shadow-md transition-shadow">
                      <CardContent className="p-3">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-gray-500" />
                              <span className="font-medium text-sm text-gray-900">
                                {application.candidate.firstName} {application.candidate.lastName}
                              </span>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2 text-xs text-gray-600">
                            <Briefcase className="h-3 w-3" />
                            <span className="truncate">{application.requisition.title}</span>
                          </div>
                          
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <MessageSquare className="h-3 w-3" />
                            <span>{application.requisition.department.name}</span>
                          </div>
                          
                          {application.notes && (
                            <div className="text-xs text-gray-600 bg-white p-2 rounded border border-gray-200">
                              {application.notes}
                            </div>
                          )}
                          
                          <div className="flex items-center justify-between pt-2">
                            <div className="flex items-center gap-2 text-xs text-gray-500">
                              <Calendar className="h-3 w-3" />
                              <span>{new Date(application.createdAt).toLocaleDateString()}</span>
                            </div>
                            
                            {application.stage !== 'HIRED' && application.stage !== 'REJECTED' && (
                              <Select
                                value={application.stage}
                                onValueChange={(value) => updateApplicationStage(application.id, value)}
                              >
                                <SelectTrigger className="w-auto h-6 text-xs">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {STAGES.filter(s => s.key !== 'REJECTED').map((s) => (
                                    <SelectItem key={s.key} value={s.key}>
                                      {s.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            )}
                          </div>
                          
                          <div className="flex gap-1 text-xs">
                            {application._count.interviews > 0 && (
                              <Badge variant="outline" className="text-xs">
                                {application._count.interviews} interview
                              </Badge>
                            )}
                            {application._count.offers > 0 && (
                              <Badge variant="outline" className="text-xs">
                                {application._count.offers} offer
                              </Badge>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
