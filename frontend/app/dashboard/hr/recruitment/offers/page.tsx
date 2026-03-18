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
import { Plus, Search, DollarSign, Calendar, User, Briefcase, Eye, Edit, Trash, CheckCircle, XCircle } from 'lucide-react'

type Offer = {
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
  offeredSalary: number
  joiningDate: string
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED'
  createdAt: string
}

export default function OffersPage() {
  const [offers, setOffers] = useState<Offer[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  useEffect(() => {
    fetchOffers()
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchOffers()
    }, 300)
    return () => clearTimeout(timer)
  }, [search, statusFilter])

  const fetchOffers = async () => {
    setLoading(true)
    try {
      const params: any = {}
      if (search) params.search = search
      if (statusFilter) params.status = statusFilter

      const res = await apiClient.get('/hr/recruitment/offers', { params })
      setOffers(res.data.items || [])
    } catch (error) {
      console.error('Failed to fetch offers:', error)
    } finally {
      setLoading(false)
    }
  }

  const updateOfferStatus = async (offerId: string, newStatus: string) => {
    try {
      await apiClient.put(`/hr/recruitment/offers/${offerId}`, {
        status: newStatus,
      })
      fetchOffers()
    } catch (error) {
      console.error('Failed to update offer status:', error)
      alert('Failed to update offer status')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this offer?')) return
    
    try {
      await apiClient.delete(`/hr/recruitment/offers/${id}`)
      fetchOffers()
    } catch (error) {
      console.error('Failed to delete offer:', error)
      alert('Failed to delete offer')
    }
  }

  const statusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <Badge className="bg-yellow-100 text-yellow-700">Pending</Badge>
      case 'ACCEPTED':
        return <Badge className="bg-green-100 text-green-700">Accepted</Badge>
      case 'DECLINED':
        return <Badge className="bg-red-100 text-red-700">Declined</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Job Offers</h2>
          <p className="text-gray-500">Manage job offers and candidate responses.</p>
        </div>
        <Button className="bg-green-600 hover:bg-green-700 text-white">
          <Plus className="mr-2 h-4 w-4" />
          Create Offer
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
                placeholder="Search offers..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-gray-50 border-gray-200"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="bg-gray-50 border-gray-200 w-[150px]">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="ACCEPTED">Accepted</SelectItem>
                <SelectItem value="DECLINED">Declined</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-semibold text-gray-900">All Offers</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-gray-200 overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead className="font-semibold text-gray-900">Candidate</TableHead>
                  <TableHead className="font-semibold text-gray-900">Position</TableHead>
                  <TableHead className="font-semibold text-gray-900">Salary</TableHead>
                  <TableHead className="font-semibold text-gray-900">Joining Date</TableHead>
                  <TableHead className="font-semibold text-gray-900">Status</TableHead>
                  <TableHead className="font-semibold text-gray-900">Created</TableHead>
                  <TableHead className="font-semibold text-gray-900">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-gray-500">
                      Loading offers...
                    </TableCell>
                  </TableRow>
                ) : offers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-gray-500">
                      No offers found.
                    </TableCell>
                  </TableRow>
                ) : (
                  offers.map((offer) => (
                    <TableRow key={offer.id} className="hover:bg-gray-50">
                      <TableCell className="text-gray-900 font-medium">
                        <div>
                          <div>{offer.application.candidate.firstName} {offer.application.candidate.lastName}</div>
                          <div className="text-sm text-gray-500">{offer.application.candidate.email}</div>
                        </div>
                      </TableCell>
                      <TableCell className="text-gray-700">
                        <div>
                          <div>{offer.application.requisition.title}</div>
                          <div className="text-sm text-gray-500">{offer.application.requisition.department.name}</div>
                        </div>
                      </TableCell>
                      <TableCell className="text-gray-700">
                        <div className="flex items-center gap-2">
                          <DollarSign className="h-4 w-4" />
                          <span className="font-medium">
                            {offer.offeredSalary.toLocaleString()}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-gray-700">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          <span>{new Date(offer.joiningDate).toLocaleDateString()}</span>
                        </div>
                      </TableCell>
                      <TableCell>{statusBadge(offer.status)}</TableCell>
                      <TableCell className="text-gray-700">
                        {new Date(offer.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="space-x-2">
                        <Button size="sm" variant="outline" className="border-gray-200">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="outline" className="border-gray-200">
                          <Edit className="h-4 w-4" />
                        </Button>
                        {offer.status === 'PENDING' && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-green-300 text-green-600 hover:bg-green-50"
                              onClick={() => updateOfferStatus(offer.id, 'ACCEPTED')}
                            >
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-red-300 text-red-600 hover:bg-red-50"
                              onClick={() => updateOfferStatus(offer.id, 'DECLINED')}
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-red-300 text-red-600 hover:bg-red-50"
                          onClick={() => handleDelete(offer.id)}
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
