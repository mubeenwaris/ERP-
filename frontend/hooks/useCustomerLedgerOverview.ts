import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';

export interface CustomerLedgerSummary {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  customerNumber: string;
  address?: string;
  balance: number;
  totalSales: number;
  totalPaid: number;
  totalRefunds: number;
  lastTransactionDate?: string;
  transactionCount: number;
}

export const useCustomerLedgerOverview = (searchTerm?: string) => {
  return useQuery({
    queryKey: ['customer-ledger-overview', searchTerm],
    queryFn: async () => {
      const { data: response } = await apiClient.get('/customers/ledger-overview', {
        params: { search: searchTerm }
      });
      // Backend ResponseInterceptor wraps: { success: true, data: [...], message: "..." }
      // Extract the actual data from the wrapped response
      const responseData = response?.data || response;
      // Ensure we return an array
      return Array.isArray(responseData) ? responseData : (responseData?.data || []) as CustomerLedgerSummary[];
    },
    staleTime: 0, // Always consider data stale to ensure fresh data on page visit
    refetchOnMount: 'always', // Always refetch when component mounts
    refetchOnWindowFocus: true, // Refetch when window regains focus
    refetchOnReconnect: true, // Refetch when network reconnects
  });
};
