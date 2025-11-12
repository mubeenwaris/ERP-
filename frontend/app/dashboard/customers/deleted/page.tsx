'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { apiClient } from '@/lib/api-client'
import { toast } from 'react-hot-toast'
import { ArrowLeft, RefreshCw, RotateCcw, Search, Trash2 } from 'lucide-react'

interface DeletedCustomer {
  id: string
  customerNumber: string
  name: string
  email?: string | null
  phone?: string | null
  city?: string | null
  totalPurchases: number
  lastPurchaseDate?: string | null
  loyaltyPoints: number
  balance: number
  deletedAt: string
}

export default function DeletedCustomersPage() {
  const router = useRouter()
  const [customers, setCustomers] = useState<DeletedCustomer[]>([])
  const [search, setSearch] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [restoreTarget, setRestoreTarget] = useState<DeletedCustomer | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DeletedCustomer | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)

  const loadCustomers = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await apiClient.get('/customers/deleted')
      setCustomers(response.data || [])
    } catch (err: any) {
      console.error('Error loading deleted customers:', err)
      setError(err?.response?.data?.message || 'Failed to load deleted customers')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadCustomers()
  }, [loadCustomers])

  const filteredCustomers = useMemo(() => {
    if (!search.trim()) {
      return customers
    }

    const query = search.toLowerCase()

    return customers.filter((customer) => {
      return (
        customer.name.toLowerCase().includes(query) ||
        customer.customerNumber.toLowerCase().includes(query) ||
        (customer.email && customer.email.toLowerCase().includes(query)) ||
        (customer.phone && customer.phone.toLowerCase().includes(query))
      )
    })
  }, [customers, search])

  const handleRestore = async () => {
    if (!restoreTarget) return

    setIsProcessing(true)
    try {
      await apiClient.patch(`/customers/${restoreTarget.id}/restore`)
      toast.success('Customer restored successfully')
      setRestoreTarget(null)
      loadCustomers()
    } catch (err: any) {
      console.error('Error restoring customer:', err)
      toast.error(err?.response?.data?.message || 'Failed to restore customer')
    } finally {
      setIsProcessing(false)
    }
  }

  const handlePermanentDelete = async () => {
    if (!deleteTarget) return

    setIsProcessing(true)
    try {
      await apiClient.delete(`/customers/${deleteTarget.id}/permanent`)
      toast.success('Customer permanently deleted')
      setDeleteTarget(null)
      loadCustomers()
    } catch (err: any) {
      console.error('Error permanently deleting customer:', err)
      toast.error(err?.response?.data?.message || 'Failed to permanently delete customer')
    } finally {
      setIsProcessing(false)
    }
  }

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount || 0)

  const formatDateTime = (date: string) =>
    new Date(date).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" onClick={() => router.push('/dashboard/customers')}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Customers
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-white">Deleted Customers</h1>
            <p className="text-gray-400">Restore or permanently remove soft deleted customers</p>
          </div>
        </div>
        <Button variant="outline" onClick={loadCustomers} disabled={isLoading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Total Deleted: {filteredCustomers.length}</span>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search deleted customers..."
                className="pl-9"
              />
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {isLoading ? (
            <div className="py-12 text-center text-gray-400">Loading deleted customers...</div>
          ) : filteredCustomers.length === 0 ? (
            <div className="py-12 text-center text-gray-400">No deleted customers found</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>City</TableHead>
                    <TableHead>Total Purchases</TableHead>
                    <TableHead>Balance</TableHead>
                    <TableHead>Deleted At</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCustomers.map((customer) => (
                    <TableRow key={customer.id}>
                      <TableCell>
                        <div className="font-medium text-white">{customer.name}</div>
                        <div className="text-sm text-gray-400">{customer.customerNumber}</div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1 text-sm text-gray-300">
                          {customer.email && <div>{customer.email}</div>}
                          {customer.phone && <div>{customer.phone}</div>}
                        </div>
                      </TableCell>
                      <TableCell className="text-gray-300">{customer.city || '—'}</TableCell>
                      <TableCell className="text-gray-300">{formatCurrency(customer.totalPurchases)}</TableCell>
                      <TableCell className={customer.balance !== 0 ? 'text-yellow-400' : 'text-gray-300'}>
                        {formatCurrency(customer.balance)}
                      </TableCell>
                      <TableCell className="text-gray-300">{formatDateTime(customer.deletedAt)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setRestoreTarget(customer)}
                            disabled={isProcessing}
                          >
                            <RotateCcw className="mr-2 h-4 w-4" />
                            Restore
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => setDeleteTarget(customer)}
                            disabled={isProcessing}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!restoreTarget} onOpenChange={(open) => !open && setRestoreTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Restore Customer</DialogTitle>
            <DialogDescription>
              Are you sure you want to restore {restoreTarget?.name}? This customer will become active again.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRestoreTarget(null)}>
              Cancel
            </Button>
            <Button onClick={handleRestore} disabled={isProcessing}>
              {isProcessing ? 'Restoring...' : 'Restore Customer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Permanently Delete Customer</DialogTitle>
            <DialogDescription>
              This action cannot be undone. Are you sure you want to permanently delete {deleteTarget?.name}?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handlePermanentDelete} disabled={isProcessing}>
              {isProcessing ? 'Deleting...' : 'Permanently Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

