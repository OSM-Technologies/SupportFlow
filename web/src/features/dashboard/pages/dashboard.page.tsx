import { useDashboardMetrics } from '@/features/dashboard/api/dashboard.api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  TrendingUp,
  Users,
  AlertTriangle,
  Zap,
} from 'lucide-react';

const priorityColors: Record<string, string> = {
  LOW: 'bg-blue-100 text-blue-800',
  MEDIUM: 'bg-yellow-100 text-yellow-800',
  HIGH: 'bg-orange-100 text-orange-800',
  CRITICAL: 'bg-red-100 text-red-800',
};

const statusColors: Record<string, string> = {
  PENDING: 'bg-gray-100 text-gray-800',
  IN_PROGRESS: 'bg-blue-100 text-blue-800',
  RESOLVED: 'bg-green-100 text-green-800',
  CLOSED: 'bg-purple-100 text-purple-800',
};

const statusLabels: Record<string, string> = {
  PENDING: 'Pendiente',
  IN_PROGRESS: 'En Progreso',
  RESOLVED: 'Resuelta',
  CLOSED: 'Cerrada',
};

const priorityLabels: Record<string, string> = {
  LOW: 'Baja',
  MEDIUM: 'Media',
  HIGH: 'Alta',
  CRITICAL: 'Critica',
};

export function DashboardPage() {
  const { data: metrics, isLoading } = useDashboardMetrics();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map(() => (
            <Skeleton key={crypto.randomUUID()} className="h-32 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (!metrics) return null;

  const openCount = metrics.byStatus.find((s) => s.status === 'PENDING' || s.status === 'IN_PROGRESS')?.count ?? 0;
  const resolvedCount = metrics.byStatus.find((s) => s.status === 'RESOLVED')?.count ?? 0;
  const closedCount = metrics.byStatus.find((s) => s.status === 'CLOSED')?.count ?? 0;
  const criticalCount = metrics.byPriority.find((p) => p.priority === 'CRITICAL')?.count ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Resumen del sistema de incidencias</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Incidencias</CardTitle>
            <AlertCircle className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalIncidents}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Abiertas</CardTitle>
            <Clock className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{openCount}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Resueltas</CardTitle>
            <CheckCircle2 className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{resolvedCount + closedCount}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Criticas</CardTitle>
            <AlertTriangle className="size-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{criticalCount}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Por Estado</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {metrics.byStatus.map((s) => (
              <div key={s.status} className="flex items-center justify-between">
                <Badge variant="secondary" className={statusColors[s.status]}>
                  {statusLabels[s.status] ?? s.status}
                </Badge>
                <span className="font-medium">{s.count}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Por Prioridad</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {metrics.byPriority.map((p) => (
              <div key={p.priority} className="flex items-center justify-between">
                <Badge variant="secondary" className={priorityColors[p.priority]}>
                  {priorityLabels[p.priority] ?? p.priority}
                </Badge>
                <span className="font-medium">{p.count}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Indicadores</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="size-4 text-green-600" />
                <span className="text-sm">Tasa de resolucion</span>
              </div>
              <span className="font-bold">{metrics.resolutionRate}%</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="size-4 text-yellow-600" />
                <span className="text-sm">Promedio resolucion</span>
              </div>
              <span className="font-bold">{metrics.avgResolutionDays} dias</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="size-4 text-blue-600" />
                <span className="text-sm">Total usuarios</span>
              </div>
              <span className="font-bold">{metrics.userStats.total}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Por Categoria</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {metrics.byCategory.map((c) => (
              <div key={c.category} className="flex items-center justify-between">
                <span className="text-sm">{c.category}</span>
                <span className="font-medium">{c.count}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Incidencias por Mes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {metrics.byMonth.map((m) => (
              <div key={m.month} className="flex items-center justify-between">
                <span className="text-sm">{m.month}</span>
                <span className="font-medium">{m.count}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
