import { useQuery, useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { toast } from 'react-hot-toast';
import { subDays } from 'date-fns';

const USE_DUMMY_DATA = process.env.NEXT_PUBLIC_USE_DUMMY_DATA === 'true';

// Dummy ledger data generator
const generateDummyLedger = (supplierId: string) => {
  const suppliers: any = {
    'sup-1': {
      supplier: {
        id: 'sup-1',
        name: 'MetalCorp Inc.',
        contactPerson: 'John Smith',
        email: 'john@metalcorp.com',
        phone: '+1 555-0123',
      },
      summary: {
        totalPurchases: 50000.00,
        totalPaid: 35000.00,
        totalReturns: 500.00,
        currentBalance: 15000.50,
        totalTransactions: 12,
        openingBalance: 500.00,
      },
      ledger: [
        {
          id: 'led-1',
          date: subDays(new Date(), 0).toISOString(),
          type: 'PURCHASE',
          reference: 'PO-2024-001',
          description: 'Steel sheets purchase',
          debit: 10000.00,
          credit: 0,
          balance: 15000.50,
        },
        {
          id: 'led-2',
          date: subDays(new Date(), 2).toISOString(),
          type: 'PAYMENT',
          reference: 'PAY-001',
          description: 'Payment received',
          debit: 0,
          credit: 5000.00,
          balance: 5000.50,
        },
        {
          id: 'led-3',
          date: subDays(new Date(), 5).toISOString(),
          type: 'PURCHASE',
          reference: 'PO-2024-002',
          description: 'Copper wire purchase',
          debit: 8000.00,
          credit: 0,
          balance: 10000.50,
        },
        {
          id: 'led-4',
          date: subDays(new Date(), 7).toISOString(),
          type: 'RETURN',
          reference: 'RET-001',
          description: 'Defective materials return',
          debit: 0,
          credit: 500.00,
          balance: 2000.50,
        },
        {
          id: 'led-5',
          date: subDays(new Date(), 10).toISOString(),
          type: 'OPENING_BALANCE',
          reference: 'OB-001',
          description: 'Opening balance',
          debit: 500.00,
          credit: 0,
          balance: 500.00,
        },
      ],
    },
    'sup-2': {
      supplier: {
        id: 'sup-2',
        name: 'ElectroParts Ltd.',
        contactPerson: 'Sarah Johnson',
        email: 'sales@electroparts.com',
        phone: '+1 555-0124',
      },
      summary: {
        totalPurchases: 25000.00,
        totalPaid: 22550.00,
        totalReturns: 0,
        currentBalance: 2450.50,
        totalTransactions: 8,
        openingBalance: 0,
      },
      ledger: [
        {
          id: 'led-6',
          date: subDays(new Date(), 1).toISOString(),
          type: 'PURCHASE',
          reference: 'PO-2024-003',
          description: 'Electronic components',
          debit: 5000.00,
          credit: 0,
          balance: 2450.50,
        },
        {
          id: 'led-7',
          date: subDays(new Date(), 3).toISOString(),
          type: 'PAYMENT',
          reference: 'PAY-002',
          description: 'Payment cleared',
          debit: 0,
          credit: 3000.00,
          balance: -2549.50,
        },
      ],
    },
    'sup-3': {
      supplier: {
        id: 'sup-3',
        name: 'Polymer Solutions',
        contactPerson: 'Mike Ross',
        email: 'mross@polysol.com',
        phone: '+1 555-0125',
      },
      summary: {
        totalPurchases: 10000.00,
        totalPaid: 10500.00,
        totalReturns: 200.00,
        currentBalance: -500.00,
        totalTransactions: 5,
        openingBalance: 0,
      },
      ledger: [
        {
          id: 'led-8',
          date: subDays(new Date(), 4).toISOString(),
          type: 'PAYMENT',
          reference: 'PAY-003',
          description: 'Overpayment',
          debit: 0,
          credit: 500.00,
          balance: -500.00,
        },
      ],
    },
  };

  return suppliers[supplierId] || null;
};

// Supplier Ledger Hooks
export const useSupplierLedger = (supplierId: string, params?: { startDate?: string; endDate?: string }) => {
  return useQuery({
    queryKey: ['supplier-ledger', supplierId, params],
    queryFn: async () => {
      if (!supplierId) throw new Error('Supplier ID is required');

      if (USE_DUMMY_DATA) {
        const ledger = generateDummyLedger(supplierId);
        if (!ledger) throw new Error('Supplier not found');
        return ledger;
      }

      const searchParams = new URLSearchParams();
      if (params?.startDate) searchParams.append('startDate', params.startDate);
      if (params?.endDate) searchParams.append('endDate', params.endDate);

      const { data } = await apiClient.get(`/suppliers/${supplierId}/ledger?${searchParams.toString()}`);
      return data;
    },
    enabled: !!supplierId,
    retry: 1,
    staleTime: 0,
    refetchOnMount: 'always',
  });
};


export const useExportSupplierLedger = () => {
  return useMutation({
    mutationFn: async ({
      supplierId,
      format,
      params
    }: {
      supplierId: string;
      format: 'csv' | 'pdf';
      params?: { startDate?: string; endDate?: string }
    }) => {
      const searchParams = new URLSearchParams();
      if (params?.startDate) searchParams.append('startDate', params.startDate);
      if (params?.endDate) searchParams.append('endDate', params.endDate);

      const response = await apiClient.get(`/suppliers/${supplierId}/ledger/export/${format}?${searchParams.toString()}`, {
        responseType: 'blob'
      });
      return response.data;
    },
    onSuccess: (data, variables) => {
      const blob = new Blob([data]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `supplier-${variables.supplierId}-ledger.${variables.format}`;
      link.click();
      window.URL.revokeObjectURL(url);
      toast.success(`Export ${variables.format.toUpperCase()} downloaded successfully`);
    },
    onError: (error: any) => {
      toast.error(`Failed to export: ${error.response?.data?.message || error.message}`);
    },
  });
};
