import { useQuery } from '@apollo/client/react';
import { gql } from '@apollo/client';

const DASHBOARD_QUERY = gql`
  query DashboardMetrics($period: String, $startDate: String, $endDate: String, $projectId: String) {
    dashboardMetrics(filter: { period: $period, startDate: $startDate, endDate: $endDate, projectId: $projectId }) {
      totalIncidents
      totalIncidentsDelta
      byStatus { statusId count }
      byPriority { priorityId count }
      byCategory { categoryId count }
      byTechnician { technicianId count }
      byMonth { month count }
      userStats { total byRole { role count } }
      resolutionRate
      resolutionRateDelta
      avgResolutionDays
      agingBuckets { label count }
    }
  }
`;

export function useDashboardMetrics(options?: { skip?: boolean; period?: string; startDate?: string; endDate?: string; projectId?: string | null }) {
  return useQuery(DASHBOARD_QUERY, {
    variables: {
      period: options?.period,
      startDate: options?.startDate,
      endDate: options?.endDate,
      projectId: options?.projectId ?? null,
    },
    fetchPolicy: 'cache-and-network',
    skip: options?.skip,
  });
}
