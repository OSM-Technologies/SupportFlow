import { useQuery } from '@tanstack/react-query';
import { gqlRequest } from '@/lib/graphql';
import type { DashboardMetrics } from '@/features/shared/types';

const DASHBOARD_QUERY = `
  query DashboardMetrics {
    dashboardMetrics {
      totalIncidents
      byStatus { status count }
      byPriority { priority count }
      byCategory { category count }
      byTechnician { technicianId count }
      byMonth { month count }
      userStats { total byRole { role count } }
      resolutionRate
      avgResolutionDays
    }
  }
`;

export function useDashboardMetrics() {
  return useQuery({
    queryKey: ['dashboard', 'metrics'],
    queryFn: () => gqlRequest<{ dashboardMetrics: DashboardMetrics }>(DASHBOARD_QUERY),
    select: (data) => data.dashboardMetrics,
  });
}
