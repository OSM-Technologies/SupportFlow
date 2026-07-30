export interface DashboardMetrics {
  totalIncidents: number;
  byStatus: Array<{ statusId: string; count: number }>;
  byPriority: Array<{ priorityId: string; count: number }>;
  byCategory: Array<{ categoryId: string; count: number }>;
  byTechnician: Array<{ technicianId: string; count: number }>;
  byMonth: Array<{ month: string; count: number }>;
  userStats: { total: number; byRole: Array<{ role: string; count: number }> };
  resolutionRate: number;
  avgResolutionDays: number;
}

export interface User {
  id: string; email: string; name: string; role: string; roleId: string;
  isActive: boolean; avatarStorageKey?: string | null;
  createdAt: string; updatedAt: string;
}

export interface Incident {
  id: string; title: string; description: string;
  categoryId: string; priorityId: string; statusId: string;
  createdById: string; assignedToId?: string | null;
  projectId?: string | null;
  createdBy?: User; assignedTo?: User | null; comments?: Comment[];
  attachments?: Attachment[];
  createdAt: string; updatedAt: string;
}

export interface Attachment {
  id: string; originalName: string; mimeType: string;
  sizeBytes: number; createdAt: string; storageKey: string;
}

export interface Comment {
  id: string;
  content: string;
  authorId: string;
  incidentId: string;
  createdAt: string;
  updatedAt: string;
  author?: { id: string; name: string; email: string; avatarStorageKey?: string };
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
