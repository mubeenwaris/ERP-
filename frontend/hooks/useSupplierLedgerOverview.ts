import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';

export interface SupplierLedgerSummary {
  id: string;
  name: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: string;
  balance: number;
  totalPurchases: number;
  totalPaid: number;
  totalReturns: number;
  lastTransactionDate?: string;
  transactionCount: number;
  openingBalanceAmount?: number;
  openingBalanceType?: 'RECEIVABLE' | 'PAYABLE';
  openingBalanceDate?: string;
  openingBalanceNote?: string;
}

const USE_DUMMY_DATA = process.env.NEXT_PUBLIC_USE_DUMMY_DATA === 'true';

const dummySupplierLedgerData: SupplierLedgerSummary[] = [
  {
    id: 'sup-1',
    name: 'MetalCorp Inc.',
    contactPerson: 'John Smith',
    email: 'john@metalcorp.com',
    phone: '+1 555-0123',
    balance: 15000.50,
    totalPurchases: 50000.00,
    totalPaid: 35000.00,
    totalReturns: 500.00,
    lastTransactionDate: new Date().toISOString(),
    transactionCount: 12,
  },
  {
    id: 'sup-2',
    name: 'ElectroParts Ltd.',
    contactPerson: 'Sarah Johnson',
    email: 'sales@electroparts.com',
    phone: '+1 555-0124',
    balance: 2450.50,
    totalPurchases: 25000.00,
    totalPaid: 22550.00,
    totalReturns: 0,
    lastTransactionDate: new Date().toISOString(),
    transactionCount: 8,
  },
  {
    id: 'sup-3',
    name: 'Polymer Solutions',
    contactPerson: 'Mike Ross',
    email: 'mross@polysol.com',
    phone: '+1 555-0125',
    balance: -500.00,
    totalPurchases: 10000.00,
    totalPaid: 10500.00,
    totalReturns: 200.00,
    lastTransactionDate: new Date().toISOString(),
    transactionCount: 5,
  },
];

export const useSupplierLedgerOverview = (searchTerm?: string) => {
  return useQuery({
    queryKey: ['supplier-ledger-overview', searchTerm],
    queryFn: async () => {
      if (USE_DUMMY_DATA) {
        // Filter dummy data based on search term
        let filtered = dummySupplierLedgerData;
        if (searchTerm) {
          const term = searchTerm.toLowerCase();
          filtered = dummySupplierLedgerData.filter(
            s =>
              s.name.toLowerCase().includes(term) ||
              s.contactPerson?.toLowerCase().includes(term) ||
              s.email?.toLowerCase().includes(term) ||
              s.phone?.toLowerCase().includes(term)
          );
        }
        return filtered;
      }

      const { data: response } = await apiClient.get('/suppliers/ledger-overview', {
        params: { search: searchTerm }
      });
      // Backend ResponseInterceptor wraps: { success: true, data: [...], message: "..." }
      // Extract the actual data from the wrapped response
      const responseData = response?.data || response;
      // Ensure we return an array
      return Array.isArray(responseData) ? responseData : (responseData?.data || []) as SupplierLedgerSummary[];
    },
    staleTime: 0,
    refetchOnMount: 'always',
  });
};
