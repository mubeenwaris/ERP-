'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import {
  Search,
  Download,
  Calendar,
  DollarSign,
  Package,
  RotateCcw,
  ArrowLeft,
  FileText,
  RefreshCw,
  Eye,
  Truck,
  TrendingUp,
  AlertCircle,
  User,
  Mail,
  Phone,
  MapPin
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useSupplierLedger, useExportSupplierLedger } from '@/hooks/useSupplierLedger';
import { useSupplierLedgerOverview } from '@/hooks/useSupplierLedgerOverview';
import { toast } from 'react-hot-toast';

interface Supplier {
  id: string
  name: string
  contactPerson?: string
  email?: string
  phone?: string
  address?: string
  openingBalanceAmount?: number
  openingBalanceType?: 'RECEIVABLE' | 'PAYABLE'
  openingBalanceDate?: string
  openingBalanceNote?: string
}

interface LedgerEntry {
  id: string
  date: string
  type: 'PURCHASE' | 'RETURN' | 'PAYMENT' | 'OPENING_BALANCE'
  reference: string
  description: string
  debit: number
  credit: number
  balance: number
}

interface SupplierLedger {
  supplier: Supplier
  summary: {
    totalPurchases: number
    totalPaid: number
    totalReturns: number
    currentBalance: number
    totalTransactions: number
    openingBalance?: number
  }
  ledger: LedgerEntry[]
}

export default function SupplierLedgerPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const supplierId = searchParams.get('supplierId') || '';

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSupplier, setSelectedSupplier] = useState<string | null>(supplierId);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Fetch supplier ledger overview (all suppliers)
  const { data: suppliers, isLoading: isLoadingOverview, error: overviewError, refetch: refetchOverview } = useSupplierLedgerOverview(searchTerm);

  // Fetch specific supplier ledger if one is selected
  const { data: ledger, isLoading: isLoadingLedger, error: ledgerError, refetch: refetchLedger } = useSupplierLedger(selectedSupplier || '', {
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });

  const exportMutation = useExportSupplierLedger();

  // Refetch data when component mounts or when navigating to the page
  useEffect(() => {
    if (selectedSupplier) {
      refetchLedger();
    } else {
      refetchOverview();
    }
  }, []); // Empty dependency array means this runs once on mount

  const handleViewLedger = (supplierId: string) => {
    setSelectedSupplier(supplierId);
    // Update URL without page reload
    const url = new URL(window.location.href);
    url.searchParams.set('supplierId', supplierId);
    window.history.pushState({}, '', url.toString());
  };

  const handleBackToOverview = () => {
    setSelectedSupplier(null);
    setStartDate('');
    setEndDate('');
    // Remove supplierId from URL
    const url = new URL(window.location.href);
    url.searchParams.delete('supplierId');
    window.history.pushState({}, '', url.toString());
  };

  const handleExport = (format: 'csv' | 'pdf') => {
    if (!selectedSupplier) return;

    exportMutation.mutate({
      supplierId: selectedSupplier,
      format,
      params: { startDate: startDate || undefined, endDate: endDate || undefined }
    });
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'PURCHASE':
        return <Package className="h-4 w-4 text-blue-500" />
      case 'RETURN':
        return <RotateCcw className="h-4 w-4 text-orange-500" />
      case 'PAYMENT':
        return <DollarSign className="h-4 w-4 text-green-500" />
      case 'OPENING_BALANCE':
        return <AlertCircle className="h-4 w-4 text-purple-500" />
      default:
        return <Package className="h-4 w-4 text-gray-500" />
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'PURCHASE':
        return 'text-blue-600'
      case 'RETURN':
        return 'text-orange-600'
      case 'PAYMENT':
        return 'text-green-600'
      case 'OPENING_BALANCE':
        return 'text-purple-600'
      default:
        return 'text-gray-600'
    }
  }

  const filteredLedger = ledger?.ledger?.filter((entry: LedgerEntry) => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      entry.reference?.toLowerCase().includes(search) ||
      entry.description?.toLowerCase().includes(search) ||
      entry.type?.toLowerCase().includes(search)
    );
  }) || [];

  // Show loading state
  if (isLoadingOverview) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="flex items-center space-x-2 text-gray-600">
          <RefreshCw className="h-6 w-6 animate-spin" />
          <span>Loading supplier ledgers...</span>
        </div>
      </div>
    );
  }

  // Show error state
  if (overviewError) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <p className="text-red-500 mb-4">Error loading supplier ledgers</p>
          <Button onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  // If a specific supplier is selected, show their detailed ledger
  if (selectedSupplier) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleBackToOverview}
                className="text-gray-600 hover:text-gray-900"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Overview
              </Button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Supplier Ledger</h1>
                <p className="text-gray-500">Transaction history and payment tracking</p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Button
                onClick={() => handleExport('csv')}
                disabled={exportMutation.isPending}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                <Download className="h-4 w-4 mr-2" />
                Export CSV
              </Button>
              <Button
                onClick={() => handleExport('pdf')}
                disabled={exportMutation.isPending}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Download className="h-4 w-4 mr-2" />
                Export PDF
              </Button>
            </div>
          </div>

          {/* Supplier Information */}
          {ledger && (
            <Card className="mb-6 bg-white shadow-sm border-gray-200">
              <CardHeader>
                <CardTitle className="text-gray-900">Supplier Information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <Label className="text-gray-500 text-sm">Name</Label>
                    <p className="text-gray-900 font-medium">{ledger.supplier.name}</p>
                  </div>
                  {ledger.supplier.contactPerson && (
                    <div>
                      <Label className="text-gray-500 text-sm">Contact Person</Label>
                      <p className="text-gray-900">{ledger.supplier.contactPerson}</p>
                    </div>
                  )}
                  {ledger.supplier.email && (
                    <div>
                      <Label className="text-gray-500 text-sm">Email</Label>
                      <p className="text-gray-900">{ledger.supplier.email}</p>
                    </div>
                  )}
                  {ledger.supplier.phone && (
                    <div>
                      <Label className="text-gray-500 text-sm">Phone</Label>
                      <p className="text-gray-900">{ledger.supplier.phone}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Date Filters */}
          <Card className="mb-6 bg-white shadow-sm border-gray-200">
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="start-date" className="text-gray-700">Start Date</Label>
                  <Input
                    id="start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="mt-1.5 bg-white border-gray-300 text-gray-900"
                  />
                </div>
                <div>
                  <Label htmlFor="end-date" className="text-gray-700">End Date</Label>
                  <Input
                    id="end-date"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="mt-1.5 bg-white border-gray-300 text-gray-900"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Summary Cards */}
          {ledger && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
              <Card className="bg-white shadow-sm border-gray-200">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Total Purchases</p>
                      <p className="text-2xl font-semibold text-gray-900">
                        Rs. {ledger.summary.totalPurchases.toFixed(2)}
                      </p>
                    </div>
                    <Package className="h-8 w-8 text-blue-500" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white shadow-sm border-gray-200">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Opening Balance</p>
                      <p className="text-2xl font-semibold text-gray-900">
                        Rs. {Math.abs(ledger.summary.openingBalance || 0).toFixed(2)}
                      </p>
                      <p className="text-xs text-gray-500">
                        {ledger.summary.openingBalance && ledger.summary.openingBalance > 0
                          ? 'You owe supplier'
                          : 'Supplier owes you'}
                      </p>
                    </div>
                    <AlertCircle className="h-8 w-8 text-purple-500" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white shadow-sm border-gray-200">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Total Paid</p>
                      <p className="text-2xl font-semibold text-gray-900">
                        Rs. {ledger.summary.totalPaid.toFixed(2)}
                      </p>
                    </div>
                    <DollarSign className="h-8 w-8 text-green-500" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white shadow-sm border-gray-200">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Total Returns</p>
                      <p className="text-2xl font-semibold text-gray-900">
                        Rs. {ledger.summary.totalReturns.toFixed(2)}
                      </p>
                    </div>
                    <RotateCcw className="h-8 w-8 text-orange-500" />
                  </div>
                </CardContent>
              </Card>

              <Card className={`shadow-sm border-gray-200 ${ledger.summary.currentBalance >= 0 ? 'bg-red-50' : 'bg-green-50'}`}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Current Balance</p>
                      <p className={`text-2xl font-semibold ${ledger.summary.currentBalance >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                        Rs. {ledger.summary.currentBalance.toFixed(2)}
                      </p>
                    </div>
                    <Calendar className="h-8 w-8 text-gray-500" />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {isLoadingLedger && (
            <Card className="bg-white shadow-sm border-gray-200 mb-8">
              <CardContent className="p-12">
                <div className="flex items-center justify-center gap-2">
                  <RefreshCw className="h-6 w-6 animate-spin text-green-600" />
                  <span className="text-gray-600">Loading ledger data...</span>
                </div>
              </CardContent>
            </Card>
          )}

          {ledgerError && (
            <Card className="bg-white shadow-sm border-gray-200 mb-8">
              <CardContent className="p-12">
                <div className="text-center">
                  <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                  <p className="text-red-600 font-medium mb-2">Error loading ledger</p>
                  <p className="text-gray-500 text-sm mb-4">{ledgerError.message || 'Failed to load supplier ledger data'}</p>
                  <Button onClick={() => refetchLedger()} variant="outline">
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Retry
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Transaction Ledger */}
          <Card className="bg-white shadow-sm border-gray-200">
            <CardHeader>
              <CardTitle className="text-gray-900">
                Transaction Ledger
                {ledger && (
                  <span className="text-sm font-normal text-gray-500 ml-2">
                    Showing {filteredLedger.length} of {ledger.summary.totalTransactions} transactions
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-gray-200 bg-gray-50">
                      <TableHead className="text-gray-700 font-semibold">Date</TableHead>
                      <TableHead className="text-gray-700 font-semibold">Type</TableHead>
                      <TableHead className="text-gray-700 font-semibold">Reference</TableHead>
                      <TableHead className="text-gray-700 font-semibold">Description</TableHead>
                      <TableHead className="text-gray-700 font-semibold text-right">Debit</TableHead>
                      <TableHead className="text-gray-700 font-semibold text-right">Credit</TableHead>
                      <TableHead className="text-gray-700 font-semibold text-right">Balance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoadingLedger ? (
                      <TableRow>
                        <TableCell colSpan={7} className="h-24 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <RefreshCw className="h-4 w-4 animate-spin text-green-600" />
                            <span className="text-gray-500">Loading transactions...</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : filteredLedger.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="h-24 text-center text-gray-500">
                          <div className="flex flex-col items-center gap-2">
                            <FileText className="h-8 w-8 text-gray-400" />
                            <p className="font-medium">No transactions found</p>
                            <p className="text-sm">
                              {ledgerError
                                ? 'Error loading transactions. Please try again.'
                                : 'Transactions will appear here when you create purchase orders, payments, or returns for this supplier.'}
                            </p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredLedger.map((entry: LedgerEntry) => (
                        <TableRow key={entry.id} className="border-gray-200 hover:bg-gray-50">
                          <TableCell className="text-gray-700">
                            {format(new Date(entry.date), 'MMM dd, yyyy')}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {getTypeIcon(entry.type)}
                              <span className={getTypeColor(entry.type)}>
                                {entry.type}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-gray-700 font-mono text-sm">
                            {entry.reference}
                          </TableCell>
                          <TableCell className="text-gray-700">
                            {entry.description}
                          </TableCell>
                          <TableCell className="text-right text-gray-700">
                            {entry.debit > 0 ? `Rs. ${entry.debit.toFixed(2)}` : '-'}
                          </TableCell>
                          <TableCell className="text-right text-gray-700">
                            {entry.credit > 0 ? `Rs. ${entry.credit.toFixed(2)}` : '-'}
                          </TableCell>
                          <TableCell className="text-right text-gray-900 font-medium">
                            Rs. {entry.balance.toFixed(2)}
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
      </div>
    );
  }

  // Show supplier overview (default view)
  // Ensure suppliers is always an array
  const suppliersArray = Array.isArray(suppliers)
    ? suppliers
    : ((suppliers as any)?.data || []);

  if (!suppliersArray || suppliersArray.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="mb-6">
            <Truck className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-2xl font-semibold text-gray-900 mb-2">No Active Suppliers</h2>
            <p className="text-gray-500 mb-6">
              There are no active suppliers with ledger data.
            </p>
          </div>
          <div className="space-x-4">
            <Button
              onClick={() => router.push('/dashboard/suppliers')}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Truck className="h-4 w-4 mr-2" />
              Manage Suppliers
            </Button>
            <Button
              onClick={() => router.back()}
              variant="outline"
              className="border-gray-300 text-gray-700 hover:bg-gray-50"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Go Back
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Calculate summary statistics
  const totalSuppliers = suppliersArray.length;
  const totalPurchases = (suppliersArray as any[]).reduce((sum, supplier: any) => sum + (supplier.totalPurchases || 0), 0);
  const totalPaid = (suppliersArray as any[]).reduce((sum, supplier: any) => sum + (supplier.totalPaid || 0), 0);
  const totalOutstanding = (suppliersArray as any[]).reduce((sum, supplier: any) => sum + (supplier.balance || 0), 0);
  const suppliersWithBalance = (suppliersArray as any[]).filter((supplier: any) => (supplier.balance || 0) > 0).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Supplier Ledger Overview</h1>
            <p className="text-gray-500">All active suppliers and their ledger summaries</p>
          </div>

          <div className="flex items-center space-x-2">
            <Button
              onClick={() => router.push('/dashboard/suppliers')}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Truck className="h-4 w-4 mr-2" />
              Manage Suppliers
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-white shadow-sm border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Total Suppliers</p>
                  <p className="text-2xl font-semibold text-gray-900">{totalSuppliers}</p>
                </div>
                <Truck className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white shadow-sm border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Total Purchases</p>
                  <p className="text-2xl font-semibold text-gray-900">Rs. {totalPurchases.toFixed(2)}</p>
                </div>
                <TrendingUp className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white shadow-sm border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Total Paid</p>
                  <p className="text-2xl font-semibold text-gray-900">Rs. {totalPaid.toFixed(2)}</p>
                </div>
                <DollarSign className="h-8 w-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>

          <Card className={`shadow-sm border-gray-200 ${totalOutstanding > 0 ? 'bg-red-50' : 'bg-green-50'}`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-700">Outstanding Balance</p>
                  <p className={`text-2xl font-semibold ${totalOutstanding > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    Rs. {totalOutstanding.toFixed(2)}
                  </p>
                  <p className="text-xs text-gray-600">{suppliersWithBalance} suppliers owe money</p>
                </div>
                <AlertCircle className="h-8 w-8 text-gray-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filters */}
        <Card className="mb-6 bg-white shadow-sm border-gray-200">
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="flex-1">
                <Label htmlFor="search" className="text-gray-700">Search Suppliers</Label>
                <div className="relative mt-1.5">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="search"
                    placeholder="Search by name, email, phone, or contact person..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-white border-gray-300 text-gray-900"
                  />
                </div>
              </div>
              <div className="flex items-end">
                <Button
                  onClick={() => setSearchTerm('')}
                  variant="outline"
                  className="border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  Clear
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Supplier Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(suppliersArray as any[]).map((supplier: any) => (
            <Card key={supplier.id} className="bg-white hover:border-gray-300 transition-colors shadow-sm border-gray-200">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-gray-900 text-lg">{supplier.name}</CardTitle>
                    {supplier.contactPerson && (
                      <p className="text-gray-500 text-sm">{supplier.contactPerson}</p>
                    )}
                  </div>
                  <div className={`px-2 py-1 rounded-full text-xs font-medium ${supplier.balance > 0
                    ? 'bg-red-100 text-red-700'
                    : supplier.balance < 0
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-700'
                    }`}>
                    {supplier.balance > 0 ? 'Owes' : supplier.balance < 0 ? 'Credit' : 'Paid Up'}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Contact Info */}
                <div className="space-y-1">
                  {supplier.email && (
                    <p className="text-gray-500 text-sm">{supplier.email}</p>
                  )}
                  {supplier.phone && (
                    <p className="text-gray-500 text-sm">{supplier.phone}</p>
                  )}
                </div>

                {/* Financial Summary */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-500">Total Purchases</p>
                    <p className="text-gray-900 font-semibold">Rs. {supplier.totalPurchases.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Total Paid</p>
                    <p className="text-gray-900 font-semibold">Rs. {supplier.totalPaid.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Balance</p>
                    <p className={`font-semibold ${supplier.balance > 0
                      ? 'text-red-600'
                      : supplier.balance < 0
                        ? 'text-green-600'
                        : 'text-gray-600'
                      }`}>
                      Rs. {Math.abs(supplier.balance).toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500">Transactions</p>
                    <p className="text-gray-900 font-semibold">{supplier.transactionCount}</p>
                  </div>
                </div>

                {/* Last Transaction */}
                {supplier.lastTransactionDate && (
                  <div className="pt-2 border-t border-gray-200">
                    <p className="text-gray-500 text-xs">Last Transaction</p>
                    <p className="text-gray-900 text-sm">
                      {format(new Date(supplier.lastTransactionDate), 'MMM dd, yyyy')}
                    </p>
                  </div>
                )}

                {/* Actions */}
                <div className="pt-2">
                  <Button
                    onClick={() => handleViewLedger(supplier.id)}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    View Detailed Ledger
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

