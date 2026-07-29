import { LayoutDashboard, AlertCircle, Users, FileText, Shield, Settings, ListTree, Briefcase } from 'lucide-react';

export interface NavItem {
  label: string;
  path: string;
  icon: typeof LayoutDashboard;
  category: string;
  permission?: string;
}

export const navigationConfig: NavItem[] = [
  {
    label: 'Dashboard',
    path: '/',
    icon: LayoutDashboard,
    category: 'operation',
    permission: 'dashboard:read',
  },
  {
    label: 'Incidencias',
    path: '/incidents',
    icon: AlertCircle,
    category: 'operation',
    permission: 'incidents:create',
  },
  {
    label: 'Usuarios',
    path: '/users',
    icon: Users,
    category: 'administration',
    permission: 'users:read',
  },
  {
    label: 'Roles',
    path: '/roles',
    icon: Shield,
    category: 'administration',
    permission: 'roles:read',
  },
  {
    label: 'Catálogos',
    path: '/catalogs',
    icon: ListTree,
    category: 'administration',
    permission: 'catalogs:read',
  },
  {
    label: 'Reportes',
    path: '/reports',
    icon: FileText,
    category: 'analytics',
    permission: 'reports:read',
  },
  {
    label: 'Proyectos',
    path: '/projects',
    icon: Briefcase,
    category: 'administration',
    permission: 'projects:read',
  },
  {
    label: 'Configuración',
    path: '/settings',
    icon: Settings,
    category: 'system',
    permission: 'settings:read',
  },
];

export const categoryLabels: Record<string, string> = {
  operation: 'Operación',
  administration: 'Administración',
  analytics: 'Analítica',
  system: 'Sistema',
};
