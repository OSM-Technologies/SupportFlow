export interface DashboardMetrics {
  totalIncidents: number;
  byStatus: Array<{ status: string; count: number }>;
  byPriority: Array<{ priority: string; count: number }>;
  byCategory: Array<{ category: string; count: number }>;
  byTechnician: Array<{ technicianId: string; count: number }>;
  byMonth: Array<{ month: string; count: number }>;
  userStats: {
    total: number;
    byRole: Array<{ role: string; count: number }>;
  };
  resolutionRate: number;
  avgResolutionDays: number;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Incident {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  createdById: string;
  assignedToId?: string | null;
  createdBy?: User;
  assignedTo?: User | null;
  comments?: Comment[];
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  content: string;
  authorId: string;
  incidentId: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedIncidents {
  items: Incident[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedUsers {
  items: User[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
