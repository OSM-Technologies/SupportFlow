import { useQuery } from '@apollo/client/react';
import { gql } from '@apollo/client';

const DASHBOARD_QUERY = gql`
  query DashboardMetrics {
    dashboardMetrics {
      totalIncidents byStatus { statusId count } byPriority { priorityId count }
      byCategory { categoryId count } byTechnician { technicianId count }
      byMonth { month count } userStats { total byRole { role count } }
      resolutionRate avgResolutionDays
    }
  }
`;

export function useDashboardMetrics() {
  return useQuery(DASHBOARD_QUERY, { fetchPolicy: 'cache-and-network' });
}
