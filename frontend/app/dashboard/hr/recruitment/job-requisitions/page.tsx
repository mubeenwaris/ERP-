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
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Plus, Search, Eye, Edit, Trash } from 'lucide-react'

type JobRequisition = {
  id: string
  title: string
  department: { id: string; name: string }
  position: { id: string; title: string }
  employmentType: string
  openings: number
  status: string
  description?: string
  createdAt: string
  creator: { id: string; name: string; email: string }
  _count: { applications: number }
}

type Department = {
  id: string
  name: string
}

type Position = {
  id: string
  title: string
}

export default function JobRequisitionsPage() {
  const [requisitions, setRequisitions] = useState<JobRequisition[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [positions, setPositions] = useState<Position[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({
    departmentId: '',
    positionId: '',
    status: '',
    employmentType: '',
  })
  const [dialogOpen, setDialogOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [newRequisition, setNewRequisition] = useState({
    title: '',
    departmentId: '',
    positionId: '',
    employmentType: 'FULL_TIME',
    openings: 1,
    description: '',
  })

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRequisitions()
    }, 300)
    return () => clearTimeout(timer)
  }, [search, filters])

  const fetchData = async () => {
    try {
      const [requisitionsRes, departmentsRes, positionsRes] = await Promise.all([
        apiClient.get('/hr/recruitment/job-requisitions'),
        apiClient.get('/hr/core/departments'),
        apiClient.get('/hr/core/positions'),
      ])
      
      const reqData = requisitionsRes.data
      const deptData = departmentsRes.data
      const posData = positionsRes.data

      setRequisitions(reqData.success ? reqData.data.items : (reqData.items || []))
      setDepartments(deptData.success ? deptData.data : (Array.isArray(deptData) ? deptData : []))
      setPositions(posData.success ? posData.data : (Array.isArray(posData) ? posData : []))
    } catch (error) {
      console.error('Failed to fetch data:', error)
    }
  }

  const fetchRequisitions = async () => {
    setLoading(true)
    try {
      const params: any = {}
      if (search) params.search = search
      if (filters.departmentId && filters.departmentId !== 'all') params.departmentId = filters.departmentId
      if (filters.positionId && filters.positionId !== 'all') params.positionId = filters.positionId
      if (filters.status && filters.status !== 'all') params.status = filters.status
      if (filters.employmentType && filters.employmentType !== 'all') params.employmentType = filters.employmentType

      const res = await apiClient.get('/hr/recruitment/job-requisitions', { params })
      const data = res.data
      setRequisitions(data.success ? data.data.items : (data.items || []))
    } catch (error) {
      console.error('Failed to fetch job requisitions:', error)
    } finally {
      setLoading(false)
    }
  }

  const createRequisition = async () => {
    if (!newRequisition.title || !newRequisition.departmentId || !newRequisition.positionId) {
      alert('Please fill in all required fields')
      return
    }

    setSaving(true)
    try {
      await apiClient.post('/hr/recruitment/job-requisitions', {
        ...newRequisition,
        openings: Number(newRequisition.openings),
      })
      setDialogOpen(false)
      setNewRequisition({
        title: '',
        departmentId: '',
        positionId: '',
        employmentType: 'FULL_TIME',
        openings: 1,
        description: '',
      })
      fetchRequisitions()
    } catch (error) {
      console.error('Failed to create job requisition:', error)
      alert('Failed to create job requisition')
    } finally {
      setSaving(false)
    }
  }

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

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this job requisition?')) return
    
    try {
      await apiClient.delete(`/hr/recruitment/job-requisitions/${id}`)
      fetchRequisitions()
    } catch (error) {
      console.error('Failed to delete job requisition:', error)
      alert('Failed to delete job requisition')
    }
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Job Requisitions</h2>
          <p className="text-gray-500">Manage job openings and hiring needs.</p>
        </div>
        <Button 
          className="bg-green-600 hover:bg-green-700 text-white"
          onClick={() => setDialogOpen(true)}
        >
          <Plus className="mr-2 h-4 w-4" />
          Create Requisition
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
                placeholder="Search requisitions..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-gray-50 border-gray-200"
              />
            </div>
            <Select value={filters.departmentId} onValueChange={(v) => setFilters(p => ({ ...p, departmentId: v }))}>
              <SelectTrigger className="bg-gray-50 border-gray-200 w-[200px]">
                <SelectValue placeholder="All Departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {departments.map((dept) => (
                  <SelectItem key={dept.id} value={dept.id}>
                    {dept.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filters.positionId} onValueChange={(v) => setFilters(p => ({ ...p, positionId: v }))}>
              <SelectTrigger className="bg-gray-50 border-gray-200 w-[200px]">
                <SelectValue placeholder="All Positions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Positions</SelectItem>
                {positions.map((pos) => (
                  <SelectItem key={pos.id} value={pos.id}>
                    {pos.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filters.status} onValueChange={(v) => setFilters(p => ({ ...p, status: v }))}>
              <SelectTrigger className="bg-gray-50 border-gray-200 w-[150px]">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="OPEN">Open</SelectItem>
                <SelectItem value="CLOSED">Closed</SelectItem>
                <SelectItem value="HOLD">Hold</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filters.employmentType} onValueChange={(v) => setFilters(p => ({ ...p, employmentType: v }))}>
              <SelectTrigger className="bg-gray-50 border-gray-200 w-[150px]">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="FULL_TIME">Full Time</SelectItem>
                <SelectItem value="PART_TIME">Part Time</SelectItem>
                <SelectItem value="CONTRACT">Contract</SelectItem>
                <SelectItem value="INTERNSHIP">Internship</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-semibold text-gray-900">All Requisitions</CardTitle>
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
                  <TableHead className="font-semibold text-gray-900">Created</TableHead>
                  <TableHead className="font-semibold text-gray-900">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-24 text-center text-gray-500">
                      Loading requisitions...
                    </TableCell>
                  </TableRow>
                ) : requisitions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-24 text-center text-gray-500">
                      No job requisitions found.
                    </TableCell>
                  </TableRow>
                ) : (
                  requisitions.map((req) => (
                    <TableRow key={req.id} className="hover:bg-gray-50">
                      <TableCell className="text-gray-900 font-medium">{req.title}</TableCell>
                      <TableCell className="text-gray-700">{req.department.name}</TableCell>
                      <TableCell className="text-gray-700">{req.position.title}</TableCell>
                      <TableCell className="text-gray-700">{req.employmentType.replace('_', ' ')}</TableCell>
                      <TableCell className="text-gray-700">{req.openings}</TableCell>
                      <TableCell className="text-gray-700">{req._count.applications}</TableCell>
                      <TableCell>{statusBadge(req.status)}</TableCell>
                      <TableCell className="text-gray-700">
                        {new Date(req.createdAt).toLocaleDateString()}
                      </TableCell>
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
                          onClick={() => handleDelete(req.id)}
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle>Create Job Requisition</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="title">Job Title *</Label>
              <Input
                id="title"
                value={newRequisition.title}
                onChange={(e) => setNewRequisition({ ...newRequisition, title: e.target.value })}
                placeholder="e.g. Senior Software Engineer"
                className="bg-gray-50"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Department *</Label>
                <Select
                  value={newRequisition.departmentId}
                  onValueChange={(v) => setNewRequisition({ ...newRequisition, departmentId: v })}
                >
                  <SelectTrigger className="bg-gray-50 font-medium">
                    <SelectValue placeholder="Select Department" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((dept) => (
                      <SelectItem key={dept.id} value={dept.id}>
                        {dept.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Position *</Label>
                <Select
                  value={newRequisition.positionId}
                  onValueChange={(v) => setNewRequisition({ ...newRequisition, positionId: v })}
                >
                  <SelectTrigger className="bg-gray-50 font-medium">
                    <SelectValue placeholder="Select Position" />
                  </SelectTrigger>
                  <SelectContent>
                    {positions.map((pos) => (
                      <SelectItem key={pos.id} value={pos.id}>
                        {pos.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Employment Type</Label>
                <Select
                  value={newRequisition.employmentType}
                  onValueChange={(v) => setNewRequisition({ ...newRequisition, employmentType: v })}
                >
                  <SelectTrigger className="bg-gray-50 font-medium">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FULL_TIME">Full Time</SelectItem>
                    <SelectItem value="PART_TIME">Part Time</SelectItem>
                    <SelectItem value="CONTRACT">Contract</SelectItem>
                    <SelectItem value="INTERNSHIP">Internship</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="openings">Openings</Label>
                <Input
                  id="openings"
                  type="number"
                  min={1}
                  value={newRequisition.openings}
                  onChange={(e) => setNewRequisition({ ...newRequisition, openings: parseInt(e.target.value) })}
                  className="bg-gray-50"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description">Job Description</Label>
              <Textarea
                id="description"
                value={newRequisition.description}
                onChange={(e) => setNewRequisition({ ...newRequisition, description: e.target.value })}
                placeholder="Describe the job role and responsibilities..."
                className="bg-gray-50"
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button 
              onClick={createRequisition} 
              disabled={saving}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {saving ? 'Creating...' : 'Create Requisition'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
