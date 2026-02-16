'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { PermissionGuard } from '@/components/auth/PermissionGuard'
import {
  useMaterialReceiving,
  useAcceptMaterialReceiving,
  useRejectMaterialReceiving,
  useQualityCheckMaterialReceiving,
  useUpdateReceivingStatus,
  type ReceivingStatus,
} from '@/hooks/useMaterialReceiving'
import { toast } from 'react-hot-toast'
import { ArrowLeft, Loader2, Package, CheckCircle, XCircle, Calendar, User, Building2, MapPin, FlaskConical, ClipboardCheck } from 'lucide-react'
import { format } from 'date-fns'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export default function MaterialReceivingDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const receivingId = params.id as string

  const { data: receiving, isLoading } = useMaterialReceiving(receivingId)
  const acceptMutation = useAcceptMaterialReceiving()
  const rejectMutation = useRejectMaterialReceiving()
  const qualityCheckMutation = useQualityCheckMaterialReceiving()
  const updateStatusMutation = useUpdateReceivingStatus()

  // Calculate itemsCount and totalQuantity from items array if not provided
  const itemsCount = receiving?.itemsCount ?? (receiving?.items?.length || 0)
  const totalQuantity = receiving?.totalQuantity ?? 
    (receiving?.items?.reduce((sum: number, item: any) => sum + (Number(item.receivedQuantity) || 0), 0) || 0)

  const [showQualityCheckDialog, setShowQualityCheckDialog] = useState(false)
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null)
  const [qualityStatus, setQualityStatus] = useState<'ACCEPTED' | 'REJECTED' | 'INSPECTED'>('ACCEPTED')
  const [qualityNotes, setQualityNotes] = useState('')
  const [inspectionResults, setInspectionResults] = useState('')
  const [observations, setObservations] = useState<string[]>([''])
  const [activeTab, setActiveTab] = useState('overview')

  const getStatusBadge = (status: ReceivingStatus) => {
    // Map backend status to frontend status for display
    const displayStatus = status === 'INSPECTING' ? 'RECEIVED' : status
    const badges: Record<string, { label: string; className: string }> = {
      PENDING: { label: 'Pending', className: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
      RECEIVED: { label: 'Received', className: 'bg-blue-100 text-blue-700 border-blue-200' },
      INSPECTING: { label: 'Received', className: 'bg-blue-100 text-blue-700 border-blue-200' },
      QUALITY_CHECK: { label: 'Quality Check', className: 'bg-purple-100 text-purple-700 border-purple-200' },
      APPROVED: { label: 'Approved', className: 'bg-green-100 text-green-700 border-green-200' },
      REJECTED: { label: 'Rejected', className: 'bg-red-100 text-red-700 border-red-200' },
    }
    const badge = badges[displayStatus] || badges.PENDING
    return <Badge className={badge.className}>{badge.label}</Badge>
  }

  const getQualityStatusBadge = (status: string) => {
    const badges: Record<string, { label: string; className: string }> = {
      PENDING: { label: 'Pending', className: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
      PASSED: { label: 'Passed', className: 'bg-green-100 text-green-700 border-green-200' },
      FAILED: { label: 'Failed', className: 'bg-red-100 text-red-700 border-red-200' },
      CONDITIONAL: { label: 'Conditional', className: 'bg-orange-100 text-orange-700 border-orange-200' },
      ACCEPTED: { label: 'Accepted', className: 'bg-green-100 text-green-700 border-green-200' },
      REJECTED: { label: 'Rejected', className: 'bg-red-100 text-red-700 border-red-200' },
      INSPECTED: { label: 'Inspected', className: 'bg-blue-100 text-blue-700 border-blue-200' },
    }
    const badge = badges[status] || badges.PENDING
    return <Badge className={badge.className}>{badge.label}</Badge>
  }

  const handleQualityCheck = (itemId: string) => {
    setSelectedItemId(itemId)
    const item = receiving?.items.find((i: any) => i.id === itemId)
    if (item) {
      // Get quality status from latest inspection, or default to PENDING
      const latestInspection = item.qualityInspections?.[0]
      const qStatus = latestInspection?.qualityStatus || 'PENDING'
      setQualityStatus(qStatus === 'PASSED' || qStatus === 'ACCEPTED' ? 'ACCEPTED' : qStatus === 'FAILED' || qStatus === 'REJECTED' ? 'REJECTED' : 'ACCEPTED')
      setQualityNotes(latestInspection?.notes || item.notes || '')
      setInspectionResults(latestInspection?.results || item.notes || 'Quality inspection completed')
      setObservations(latestInspection?.observations && latestInspection.observations.length > 0 
        ? latestInspection.observations 
        : [''])
    }
    setShowQualityCheckDialog(true)
  }

  const handleSubmitQualityCheck = async () => {
    if (!selectedItemId || !receiving) return

    try {
      await qualityCheckMutation.mutateAsync({
        id: receivingId,
        data: {
          items: [{
            itemId: selectedItemId,
            qualityStatus: qualityStatus === 'ACCEPTED' ? 'PASSED' : qualityStatus === 'REJECTED' ? 'FAILED' : 'CONDITIONAL',
            qualityNotes: qualityNotes,
            inspectionResults: inspectionResults || qualityNotes || 'Quality inspection completed',
            observations: observations.filter(obs => obs.trim() !== ''),
          }]
        }
      })
      toast.success('Quality check completed successfully')
      setShowQualityCheckDialog(false)
      setSelectedItemId(null)
      setQualityNotes('')
      setInspectionResults('')
      setObservations([''])
      // Force a refresh of the receiving data after a short delay to allow backend to update status
      setTimeout(() => {
        router.refresh()
      }, 1000)
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update quality check')
    }
  }

  const handleAccept = async () => {
    try {
      await acceptMutation.mutateAsync(receivingId)
      toast.success('Receiving accepted successfully')
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to accept receiving')
    }
  }

  const handleReject = async () => {
    try {
      await rejectMutation.mutateAsync({ id: receivingId, reason: 'Rejected by user' })
      toast.success('Receiving rejected')
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to reject receiving')
    }
  }

  const handleMarkAsReceived = async () => {
    try {
      // Update status to INSPECTING (which represents "Received" in the workflow)
      // The frontend shows this as "RECEIVED" but backend uses "INSPECTING"
      await updateStatusMutation.mutateAsync({ id: receivingId, status: 'INSPECTING' })
      toast.success('Receiving marked as received')
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to mark as received')
    }
  }

  const handleStartQualityCheck = async () => {
    try {
      // Navigate to quality check tab to enable quality check workflow
      setActiveTab('quality')
      toast.success('Quality check started - you can now perform quality checks on items')
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to start quality check')
    }
  }

  if (isLoading) {
    return (
      <ProtectedRoute requiredPermission="material-receiving.view">
        <div className="factory-section">
          <div className="factory-page-container">
            <div className="flex items-center justify-center h-64">
              <Loader2 className="h-8 w-8 animate-spin text-green-600" />
            </div>
          </div>
        </div>
      </ProtectedRoute>
    )
  }

  if (!receiving) {
    return (
      <ProtectedRoute requiredPermission="material-receiving.view">
        <div className="factory-section">
          <div className="factory-page-container">
            <div className="text-center py-12">
              <Package className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-900 font-medium">Material receiving not found</p>
              <Button
                onClick={() => router.push('/dashboard/factory/receiving')}
                className="mt-4 bg-green-600 hover:bg-green-700 text-white"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Receiving
              </Button>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute requiredPermission="material-receiving.view">
      <div className="factory-section">
        <div className="factory-page-container">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button
                  variant="ghost"
                  onClick={() => router.push('/dashboard/factory/receiving')}
                  className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back
                </Button>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">{receiving.receivingNumber}</h1>
                  <p className="text-gray-600 mt-1">
                    {receiving.supplier?.name || 'N/A'} → {receiving.warehouse?.name || 'N/A'}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                {receiving.status === 'PENDING' && (
                  <PermissionGuard requiredPermission="material-receiving.update">
                    <Button
                      onClick={handleMarkAsReceived}
                      disabled={updateStatusMutation.isPending}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <Package className="h-4 w-4 mr-2" />
                      {updateStatusMutation.isPending ? 'Marking...' : 'Mark as Received'}
                    </Button>
                  </PermissionGuard>
                )}
                {(receiving.status === 'INSPECTING' || receiving.status === 'RECEIVED') && (
                  <PermissionGuard requiredPermission="material-receiving.update">
                    <Button
                      onClick={handleStartQualityCheck}
                      className="bg-purple-600 hover:bg-purple-700 text-white"
                    >
                      <ClipboardCheck className="h-4 w-4 mr-2" />
                      Start Quality Check
                    </Button>
                  </PermissionGuard>
                )}
                {receiving.status === 'QUALITY_CHECK' && (
                  <>
                    <PermissionGuard requiredPermission="material-receiving.accept">
                      <Button
                        onClick={handleAccept}
                        disabled={acceptMutation.isPending}
                        className="bg-green-600 hover:bg-green-700 text-white"
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Accept
                      </Button>
                    </PermissionGuard>
                    <PermissionGuard requiredPermission="material-receiving.reject">
                      <Button
                        onClick={handleReject}
                        disabled={rejectMutation.isPending}
                        variant="destructive"
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        Reject
                      </Button>
                    </PermissionGuard>
                  </>
                )}
              </div>
            </div>

            {/* Status Card */}
            <Card className="factory-stat-card border-green-200">
              <CardHeader className="pb-2">
                <CardDescription className="text-gray-600">Status</CardDescription>
              </CardHeader>
              <CardContent>
                {getStatusBadge(receiving.status)}
              </CardContent>
            </Card>

            {/* Main Content */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
              <TabsList className="bg-white border border-gray-200">
                <TabsTrigger 
                  value="overview"
                  className="data-[state=active]:bg-green-50 data-[state=active]:text-green-700"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="items"
                  className="data-[state=active]:bg-green-50 data-[state=active]:text-green-700"
                >
                  Items ({itemsCount})
                </TabsTrigger>
                <TabsTrigger 
                  value="quality"
                  className="data-[state=active]:bg-green-50 data-[state=active]:text-green-700"
                >
                  Quality Check
                </TabsTrigger>
              </TabsList>

              {/* Overview Tab */}
              <TabsContent value="overview" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Receiving Information */}
                  <Card className="factory-light-card">
                    <CardHeader>
                      <CardTitle className="text-gray-900">Receiving Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Receiving Number</p>
                        <p className="text-gray-900 font-mono font-semibold">{receiving.receivingNumber}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1 flex items-center gap-2">
                          <Building2 className="h-4 w-4" />
                          Supplier
                        </p>
                        <p className="text-gray-900 font-medium">{receiving.supplier?.name || 'N/A'}</p>
                        {receiving.supplier?.email && (
                          <p className="text-gray-600 text-sm">{receiving.supplier.email}</p>
                        )}
                      </div>
                      {receiving.purchaseOrderId && (
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Purchase Order</p>
                          <p className="text-gray-900 font-mono">{receiving.purchaseOrderId}</p>
                        </div>
                      )}
                      <div>
                        <p className="text-sm text-gray-600 mb-1 flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          Warehouse
                        </p>
                        <p className="text-gray-900 font-medium">{receiving.warehouse?.name || 'N/A'}</p>
                        {receiving.zone && (
                          <p className="text-gray-600 text-sm">Zone: {receiving.zone.name}</p>
                        )}
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1 flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          Received Date
                        </p>
                        <p className="text-gray-900">{format(new Date(receiving.receivedDate), 'MMM dd, yyyy HH:mm')}</p>
                      </div>
                      {receiving.notes && (
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Notes</p>
                          <p className="text-gray-900 text-sm">{receiving.notes}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Received By */}
                  <Card className="factory-light-card">
                    <CardHeader>
                      <CardTitle className="text-gray-900">Received By</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <p className="text-sm text-gray-600 mb-1 flex items-center gap-2">
                          <User className="h-4 w-4" />
                          Received By
                        </p>
                        <p className="text-gray-900 font-medium">{receiving.receivedBy.name}</p>
                        <p className="text-gray-600 text-sm">{receiving.receivedBy.email}</p>
                        <p className="text-gray-600 text-sm mt-1">
                          {format(new Date(receiving.createdAt), 'MMM dd, yyyy HH:mm')}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Items Tab */}
              <TabsContent value="items" className="space-y-4">
                <Card className="factory-light-card">
                  <CardHeader>
                    <CardTitle className="text-gray-900">Received Items</CardTitle>
                    <CardDescription className="text-gray-600">
                      {itemsCount} item{itemsCount !== 1 ? 's' : ''} • Total: {totalQuantity.toLocaleString()}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="border-gray-200 bg-gray-50">
                            <TableHead className="text-gray-700 font-semibold">Product</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Quantity</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Unit</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Batch Number</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Mfg Date</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Expiry Date</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Quality Status</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Notes</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {receiving.items.map((item: any) => (
                            <TableRow key={item.id} className="border-gray-200 hover:bg-gray-50">
                              <TableCell className="font-medium text-gray-900">
                                {item.material?.name || item.product?.name || 'N/A'}
                              </TableCell>
                              <TableCell className="text-gray-900 font-semibold">
                                {(item.receivedQuantity || 0).toLocaleString()}
                              </TableCell>
                              <TableCell className="text-gray-600">
                                {item.unit}
                              </TableCell>
                              <TableCell className="text-gray-600 font-mono text-sm">
                                {item.batchNumber || '-'}
                              </TableCell>
                              <TableCell className="text-gray-600">
                                {item.manufacturingDate ? format(new Date(item.manufacturingDate), 'MMM dd, yyyy') : '-'}
                              </TableCell>
                              <TableCell className="text-gray-600">
                                {item.expiryDate ? format(new Date(item.expiryDate), 'MMM dd, yyyy') : '-'}
                              </TableCell>
                              <TableCell>
                                {getQualityStatusBadge(item.qualityStatus)}
                              </TableCell>
                              <TableCell className="text-gray-600 text-sm">
                                {item.notes || '-'}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Quality Check Tab */}
              <TabsContent value="quality" className="space-y-4">
                <Card className="factory-light-card">
                  <CardHeader>
                    <CardTitle className="text-gray-900 flex items-center gap-2">
                      <FlaskConical className="h-5 w-5 text-green-600" />
                      Quality Inspection
                    </CardTitle>
                    <CardDescription className="text-gray-600">
                      Perform quality checks on received items
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="border-gray-200 bg-gray-50">
                            <TableHead className="text-gray-700 font-semibold">Product</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Quantity</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Current Status</TableHead>
                            <TableHead className="text-gray-700 font-semibold">Notes</TableHead>
                            <TableHead className="text-right text-gray-700 font-semibold">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {receiving.items.map((item: any) => {
                            // Get latest quality inspection
                            const latestInspection = item.qualityInspections?.[0]
                            const qualityStatus = latestInspection?.qualityStatus || 'PENDING'
                            const hasInspection = latestInspection !== undefined
                            
                            return (
                              <TableRow key={item.id} className="border-gray-200 hover:bg-gray-50">
                                <TableCell className="font-medium text-gray-900">
                                  {item.material?.name || item.product?.name || 'N/A'}
                                </TableCell>
                                <TableCell className="text-gray-900">
                                  {(item.receivedQuantity || 0).toLocaleString()} {item.unit || ''}
                                </TableCell>
                                <TableCell>
                                  {getQualityStatusBadge(qualityStatus)}
                                  {hasInspection && (
                                    <div className="text-xs text-gray-500 mt-1">
                                      {format(new Date(latestInspection.inspectedDate), 'MMM dd, yyyy HH:mm')}
                                    </div>
                                  )}
                                </TableCell>
                                <TableCell className="text-gray-600 text-sm">
                                  {latestInspection?.notes || item.notes || '-'}
                                  {latestInspection?.results && (
                                    <div className="text-xs text-gray-500 mt-1">
                                      Results: {latestInspection.results}
                                    </div>
                                  )}
                                </TableCell>
                                <TableCell className="text-right">
                                  <PermissionGuard requiredPermission="material-receiving.quality-check">
                                    {hasInspection ? (
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleQualityCheck(item.id)}
                                        className="border-blue-600 text-blue-600 hover:bg-blue-50"
                                      >
                                        <FlaskConical className="h-4 w-4 mr-2" />
                                        View/Update
                                      </Button>
                                    ) : (
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleQualityCheck(item.id)}
                                        className="border-green-600 text-green-600 hover:bg-green-50"
                                      >
                                        <FlaskConical className="h-4 w-4 mr-2" />
                                        Check Quality
                                      </Button>
                                    )}
                                  </PermissionGuard>
                                </TableCell>
                              </TableRow>
                            )
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            {/* Quality Check Dialog */}
            <Dialog open={showQualityCheckDialog} onOpenChange={setShowQualityCheckDialog}>
              <DialogContent className="bg-white">
                <DialogHeader>
                  <DialogTitle className="text-gray-900">Quality Check</DialogTitle>
                  <DialogDescription className="text-gray-600">
                    Update quality status for this item
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div>
                    <Label htmlFor="qualityStatus" className="text-gray-700">Quality Status *</Label>
                    <Select
                      value={qualityStatus}
                      onValueChange={(value) => setQualityStatus(value as any)}
                    >
                      <SelectTrigger className="mt-1 border-gray-300">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ACCEPTED">Accepted (PASSED)</SelectItem>
                        <SelectItem value="REJECTED">Rejected (FAILED)</SelectItem>
                        <SelectItem value="INSPECTED">Inspected (CONDITIONAL)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="inspectionResults" className="text-gray-700">Inspection Results *</Label>
                    <Textarea
                      id="inspectionResults"
                      value={inspectionResults}
                      onChange={(e) => setInspectionResults(e.target.value)}
                      placeholder="Enter inspection results (e.g., 'All items meet quality standards')..."
                      className="mt-1 border-gray-300"
                      rows={3}
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">Required field - describe the inspection results</p>
                  </div>
                  <div>
                    <Label htmlFor="qualityNotes" className="text-gray-700">Notes</Label>
                    <Textarea
                      id="qualityNotes"
                      value={qualityNotes}
                      onChange={(e) => setQualityNotes(e.target.value)}
                      placeholder="Additional quality inspection notes (optional)..."
                      className="mt-1 border-gray-300"
                      rows={3}
                    />
                  </div>
                  <div>
                    <Label htmlFor="observations" className="text-gray-700">Observations</Label>
                    <div className="space-y-2 mt-1">
                      {observations.map((obs, index) => (
                        <div key={index} className="flex gap-2">
                          <Textarea
                            value={obs}
                            onChange={(e) => {
                              const newObs = [...observations]
                              newObs[index] = e.target.value
                              setObservations(newObs)
                            }}
                            placeholder={`Observation ${index + 1} (optional)...`}
                            className="border-gray-300"
                            rows={2}
                          />
                          {observations.length > 1 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const newObs = observations.filter((_, i) => i !== index)
                                setObservations(newObs.length > 0 ? newObs : [''])
                              }}
                              className="mt-1"
                            >
                              Remove
                            </Button>
                          )}
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setObservations([...observations, ''])}
                        className="w-full border-gray-300"
                      >
                        + Add Observation
                      </Button>
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowQualityCheckDialog(false)
                      setSelectedItemId(null)
                      setQualityNotes('')
                    }}
                    className="border-gray-300"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSubmitQualityCheck}
                    disabled={qualityCheckMutation.isPending}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    {qualityCheckMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Updating...
                      </>
                    ) : (
                      <>
                        <FlaskConical className="h-4 w-4 mr-2" />
                        Update Quality Status
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  )
}

