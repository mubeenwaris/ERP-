import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'

export interface DashboardMetrics {
  totalRevenue: number
  totalCost: number
  netProfit: number
  profitMargin: number
  totalProducts: number
  totalStockQuantity: number
  totalStockValue: number
  pendingPurchases: number
  completedPurchases: number
  totalSuppliers: number
  lowStockAlerts: number
}

export interface FactoryDashboardMetrics {
  totalProductionOrders: number
  inProgressOrders: number
  completedOrders: number
  totalProductionQuantity: number
  totalWaste: number
  totalQualityInspections: number
  passedInspections: number
  failedInspections: number
  qualityPassRate: number
}

export function useDashboard() {
  return useQuery<DashboardMetrics>({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const response = await apiClient.get('/dashboard')
      return response.data
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function useFactoryDashboard(plantId?: string) {
  return useQuery<FactoryDashboardMetrics>({
    queryKey: ['dashboard', 'factory', plantId],
    queryFn: async () => {
      const params = plantId ? { plantId } : {}
      const response = await apiClient.get('/dashboard/factory', { params })
      return response.data
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

