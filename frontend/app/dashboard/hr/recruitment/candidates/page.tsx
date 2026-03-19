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
import { Plus, Search, Eye, Edit, Trash, Mail, Phone } from 'lucide-react'

type Candidate = {
  id: string
  firstName: string
  lastName: string
  email: string
  phone?: string
  source?: string
  resumeUrl?: string
  createdAt: string
  creator: { id: string; name: string; email: string }
  _count: { applications: number }
}

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [sourceFilter, setSourceFilter] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [newCandidate, setNewCandidate] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    source: '',
  })

  useEffect(() => {
    fetchCandidates()
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCandidates()
    }, 300)
    return () => clearTimeout(timer)
  }, [search, sourceFilter])

  const fetchCandidates = async () => {
    setLoading(true)
    try {
      const params: any = {}
      if (search) params.search = search
      if (sourceFilter && sourceFilter !== 'all') params.source = sourceFilter

      const res = await apiClient.get('/hr/recruitment/candidates', { params })
      const data = res.data
      setCandidates(data.success ? data.data.items : (data.items || []))
    } catch (error) {
      console.error('Failed to fetch candidates:', error)
    } finally {
      setLoading(false)
    }
  }

  const addCandidate = async () => {
    if (!newCandidate.firstName || !newCandidate.lastName || !newCandidate.email) {
      alert('Please fill in all required fields')
      return
    }

    setSaving(true)
    try {
      await apiClient.post('/hr/recruitment/candidates', newCandidate)
      setDialogOpen(false)
      setNewCandidate({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        source: '',
      })
      fetchCandidates()
    } catch (error: any) {
      console.error('Failed to add candidate:', error)
      alert(error.response?.data?.message || 'Failed to add candidate')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this candidate?')) return
    
    try {
      await apiClient.delete(`/hr/recruitment/candidates/${id}`)
      fetchCandidates()
    } catch (error) {
      console.error('Failed to delete candidate:', error)
      alert('Failed to delete candidate')
    }
  }

  const sources = [...new Set(candidates.map(c => c.source).filter((source): source is string => Boolean(source)))]

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Candidates</h2>
          <p className="text-gray-500">Manage candidate pool and applications.</p>
        </div>
        <Button 
          className="bg-blue-600 hover:bg-blue-700 text-white"
          onClick={() => setDialogOpen(true)}
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Candidate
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
                placeholder="Search candidates..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-gray-50 border-gray-200"
              />
            </div>
            <Select value={sourceFilter} onValueChange={setSourceFilter}>
              <SelectTrigger className="bg-gray-50 border-gray-200 w-[200px]">
                <SelectValue placeholder="All Sources" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sources</SelectItem>
                {sources.map((source) => (
                  <SelectItem key={source} value={source}>
                    {source}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-semibold text-gray-900">All Candidates</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-gray-200 overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead className="font-semibold text-gray-900">Name</TableHead>
                  <TableHead className="font-semibold text-gray-900">Contact</TableHead>
                  <TableHead className="font-semibold text-gray-900">Source</TableHead>
                  <TableHead className="font-semibold text-gray-900">Applications</TableHead>
                  <TableHead className="font-semibold text-gray-900">Resume</TableHead>
                  <TableHead className="font-semibold text-gray-900">Added</TableHead>
                  <TableHead className="font-semibold text-gray-900">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-gray-500">
                      Loading candidates...
                    </TableCell>
                  </TableRow>
                ) : candidates.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-gray-500">
                      No candidates found.
                    </TableCell>
                  </TableRow>
                ) : (
                  candidates.map((candidate) => (
                    <TableRow key={candidate.id} className="hover:bg-gray-50">
                      <TableCell className="text-gray-900 font-medium">
                        {candidate.firstName} {candidate.lastName}
                      </TableCell>
                      <TableCell className="text-gray-700">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            <span className="text-sm">{candidate.email}</span>
                          </div>
                          {candidate.phone && (
                            <div className="flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              <span className="text-sm">{candidate.phone}</span>
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-gray-700">
                        {candidate.source ? (
                          <Badge variant="outline" className="text-xs">
                            {candidate.source}
                          </Badge>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-gray-700">
                        <Badge variant="secondary" className="text-xs">
                          {candidate._count.applications} applications
                        </Badge>
                      </TableCell>
                      <TableCell className="text-gray-700">
                        {candidate.resumeUrl ? (
                          <Button size="sm" variant="outline" className="text-xs">
                            View Resume
                          </Button>
                        ) : (
                          <span className="text-gray-400 text-xs">No resume</span>
                        )}
                      </TableCell>
                      <TableCell className="text-gray-700">
                        {new Date(candidate.createdAt).toLocaleDateString()}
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
                          onClick={() => handleDelete(candidate.id)}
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
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add Candidate</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="firstName">First Name *</Label>
                <Input
                  id="firstName"
                  value={newCandidate.firstName}
                  onChange={(e) => setNewCandidate({ ...newCandidate, firstName: e.target.value })}
                  placeholder="John"
                  className="bg-gray-50"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="lastName">Last Name *</Label>
                <Input
                  id="lastName"
                  value={newCandidate.lastName}
                  onChange={(e) => setNewCandidate({ ...newCandidate, lastName: e.target.value })}
                  placeholder="Doe"
                  className="bg-gray-50"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Email Address *</Label>
              <Input
                id="email"
                type="email"
                value={newCandidate.email}
                onChange={(e) => setNewCandidate({ ...newCandidate, email: e.target.value })}
                placeholder="john.doe@example.com"
                className="bg-gray-50"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                value={newCandidate.phone}
                onChange={(e) => setNewCandidate({ ...newCandidate, phone: e.target.value })}
                placeholder="+1 234 567 890"
                className="bg-gray-50"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="source">Source</Label>
              <Input
                id="source"
                value={newCandidate.source}
                onChange={(e) => setNewCandidate({ ...newCandidate, source: e.target.value })}
                placeholder="e.g. LinkedIn, Referral, Careers Page"
                className="bg-gray-50"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button 
              onClick={addCandidate} 
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {saving ? 'Adding...' : 'Add Candidate'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
