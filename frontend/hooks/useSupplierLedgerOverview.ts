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

export const useSupplierLedgerOverview = (searchTerm?: string) => {
  return useQuery({
    queryKey: ['supplier-ledger-overview', searchTerm],
    queryFn: async () => {
      const response = await apiClient.get('/suppliers/ledger-overview', {
        params: { search: searchTerm }
      });
      return response.data as SupplierLedgerSummary[];
    },
    staleTime: 0, // Always consider data stale to ensure fresh data on page visit
    refetchOnMount: 'always', // Always refetch when component mounts
  });
};
