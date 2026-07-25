import { useMemo, useState } from 'react';
import { useQuery } from '@apollo/client/react';
import { gql } from '@apollo/client';
import { useDashboardMetrics } from '@/features/dashboard/api/dashboard.api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line,
} from 'recharts';
import { AlertCircle } from 'lucide-react';

const CHART_PALETTE = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#a855f7', '#06b6d4', '#ec4899', '#84cc16', '#f97316'];

const GLASS_CARD = 'rounded-2xl border border-white/20 bg-white/70 backdrop-blur-lg shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.01] dark:bg-gray-900/60 dark:border-gray-700/30';
const INNER_GLASS = 'rounded-xl border border-white/10 bg-white/40 backdrop-blur-sm p-3 dark:bg-gray-800/30 dark:border-gray-700/20';

function formatMonth(month: string): string {
  const [y, m] = month.split('-');
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  return `${months[parseInt(m, 10) - 1]} ${y}`;
}

export function DashboardPage() {
  const [range, setRange] = useState(30);
  const { data: metricsData, loading: isLoading } = useDashboardMetrics();
  const metrics = (metricsData as { dashboardMetrics?: { totalIncidents: number; byStatus: Array<{ statusId: string; count: number }>; byPriority: Array<{ priorityId: string; count: number }>; byCategory: Array<{ categoryId: string; count: number }>; byTechnician: Array<{ technicianId: string; count: number }>; byMonth: Array<{ month: string; count: number }>; userStats: { total: number; byRole: Array<{ role: string; count: number }> }; resolutionRate: number; avgResolutionDays: number } })?.dashboardMetrics;

  const { data: stData } = useQuery(gql`query { catalogStatuses { id name } }`, { fetchPolicy: 'cache-and-network' });
  const { data: prData } = useQuery(gql`query { catalogPriorities { id name } }`, { fetchPolicy: 'cache-and-network' });
  const { data: catData } = useQuery(gql`query { catalogCategories { id name } }`, { fetchPolicy: 'cache-and-network' });
  const statuses = (stData as { catalogStatuses?: Array<{ id: string; name: string }> })?.catalogStatuses ?? [];
  const priorities = (prData as { catalogPriorities?: Array<{ id: string; name: string }> })?.catalogPriorities ?? [];
  const cats = (catData as { catalogCategories?: Array<{ id: string; name: string }> })?.catalogCategories ?? [];
  const statusMap = useMemo(() => { const m: Record<string, string> = {}; statuses.forEach(s => { m[s.id] = s.name }); return m; }, [statuses]);
  const priorityMap = useMemo(() => { const m: Record<string, string> = {}; priorities.forEach(p => { m[p.id] = p.name }); return m; }, [priorities]);
  const catMap = useMemo(() => { const m: Record<string, string> = {}; cats.forEach(c => { m[c.id] = c.name }); return m; }, [cats]);

  const { data: satData } = useQuery(gql`query { satisfactionMetrics { average total } }`, { fetchPolicy: 'cache-and-network' });
  const satisfaction = (satData as { satisfactionMetrics?: { average: number; total: number } })?.satisfactionMetrics;
  const { data: actData } = useQuery(gql`query { recentActivity(limit: 8) { id type incidentId createdAt } }`, { fetchPolicy: 'cache-and-network' });
  const activity = (actData as { recentActivity?: Array<{ id: string; type: string; incidentId: string; createdAt: string }> })?.recentActivity ?? [];

  if (isLoading) {
    return (
      <div className="space-y-6 p-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map(() => (
            <Skeleton key={crypto.randomUUID()} className="h-28 rounded-2xl" />
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-72 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!metrics) return null;

  if (metrics.totalIncidents === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="flex size-20 items-center justify-center rounded-full bg-muted">
          <AlertCircle className="size-10 text-muted-foreground" />
        </div>
        <h2 className="mt-6 text-xl font-semibold">No hay incidencias</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Crea tu primera incidencia para ver estadisticas aqui.
        </p>
      </div>
    );
  }

  const pendingCount = metrics.byStatus.find((s) => statusMap[s.statusId] === 'Nuevo' || statusMap[s.statusId] === 'Asignado')?.count ?? 0;
  const inProgressCount = metrics.byStatus.find((s) => statusMap[s.statusId] === 'En Progreso')?.count ?? 0;
  const resolvedCount = metrics.byStatus.find((s) => statusMap[s.statusId] === 'Resuelta')?.count ?? 0;
  const closedCount = metrics.byStatus.find((s) => statusMap[s.statusId] === 'Cerrada')?.count ?? 0;
  const criticalCount = metrics.byPriority.reduce((sum, p) => sum + (priorityMap[p.priorityId] === 'Critica' ? p.count : 0), 0);

  const statusData = metrics.byStatus.map((s, i) => ({
    name: statusMap[s.statusId] ?? s.statusId,
    value: s.count,
    color: CHART_PALETTE[i % CHART_PALETTE.length],
  }));

  const priorityData = metrics.byPriority.map((p, i) => ({
    name: priorityMap[p.priorityId] ?? p.priorityId,
    value: p.count,
    color: CHART_PALETTE[i % CHART_PALETTE.length],
  }));

  const categoryData = metrics.byCategory.map((c) => ({
    name: catMap[c.categoryId] ?? c.categoryId,
    count: c.count,
  }));

  const monthData = metrics.byMonth.map((m) => ({
    name: formatMonth(m.month),
    count: m.count,
  }));

  return (
    <div className="space-y-6 p-4">
      <div className="flex items-center gap-4">
        <div className="flex-1" />
        <div className="flex items-center gap-2">
          <Label className="text-xs text-muted-foreground">Periodo</Label>
          <Select value={String(range)} onValueChange={(v) => setRange(Number(v))}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="7">7 dias</SelectItem>
              <SelectItem value="15">15 dias</SelectItem>
              <SelectItem value="30">30 dias</SelectItem>
              <SelectItem value="90">90 dias</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className={`${GLASS_CARD} !border-l-4 !border-l-blue-500`}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Total</p>
                <p className="text-3xl font-bold tabular-nums">{metrics.totalIncidents}</p>
              </div>
              <div className="flex size-12 items-center justify-center rounded-2xl bg-blue-100 dark:bg-blue-900/40">
                <span className="text-blue-600 dark:text-blue-400 text-xl font-bold">{metrics.totalIncidents}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={`${GLASS_CARD} !border-l-4 !border-l-amber-500`}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Abiertas</p>
                <p className="text-3xl font-bold tabular-nums">{pendingCount + inProgressCount}</p>
              </div>
              <div className="flex size-12 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-900/40">
                <span className="text-amber-600 dark:text-amber-400 text-sm font-medium">{pendingCount}p · {inProgressCount}x</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={`${GLASS_CARD} !border-l-4 !border-l-green-500`}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Resueltas</p>
                <p className="text-3xl font-bold tabular-nums">{resolvedCount + closedCount}</p>
              </div>
              <div className="flex size-12 items-center justify-center rounded-2xl bg-green-100 dark:bg-green-900/40">
                <span className="text-green-600 dark:text-green-400 text-sm font-medium">{metrics.resolutionRate}%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={`${GLASS_CARD} !border-l-4 !border-l-red-500`}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Criticas</p>
                <p className="text-3xl font-bold tabular-nums text-destructive">{criticalCount}</p>
              </div>
              <div className="flex size-12 items-center justify-center rounded-2xl bg-red-100 dark:bg-red-900/40">
                <span className="text-red-600 dark:text-red-400 text-xl font-bold">{criticalCount}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className={GLASS_CARD}>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Por Estado</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%" cy="50%" innerRadius={48} outerRadius={76}
                    paddingAngle={3} dataKey="value" strokeWidth={2}
                    stroke="rgba(255,255,255,0.8)"
                  >
                    {statusData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend
                    formatter={(value) => <span className="text-xs">{value}</span>}
                    iconSize={8}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className={GLASS_CARD}>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Por Prioridad</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={priorityData} margin={{ top: 0, right: 4, bottom: 0, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128,128,128,0.15)" />
                  <XAxis dataKey="name" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={40}>
                    {priorityData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className={GLASS_CARD}>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Indicadores</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className={INNER_GLASS}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Tasa de resolucion</span>
                <span className="text-lg font-bold text-blue-600 dark:text-blue-400">{metrics.resolutionRate}%</span>
              </div>
            </div>
            <div className={INNER_GLASS}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Promedio resolucion</span>
                <span className="text-lg font-bold text-amber-600 dark:text-amber-400">{metrics.avgResolutionDays} dias</span>
              </div>
            </div>
            <div className={INNER_GLASS}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Total usuarios</span>
                <span className="text-lg font-bold text-green-600 dark:text-green-400">{metrics.userStats.total}</span>
              </div>
            </div>
            <div className="border-t border-white/10 pt-2 dark:border-gray-700/20">
              <p className="text-xs text-muted-foreground mb-1">Tendencia mensual</p>
              <div className="flex gap-1">
                {monthData.slice(-6).map((m) => (
                  <div
                    key={m.name}
                    className="flex-1 flex flex-col items-center gap-0.5"
                    title={`${m.name}: ${m.count}`}
                  >
                    <div className="w-full rounded-t-sm bg-blue-500/60 dark:bg-blue-400/60" style={{ height: `${Math.max(8, (m.count / Math.max(...monthData.map(d => d.count), 1)) * 32)}px` }} />
                    <span className="text-[9px] text-muted-foreground">{m.name.split(' ')[1] ?? m.name.slice(-2)}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className={GLASS_CARD}>
          <CardHeader className="pb-2"><CardTitle className="text-base font-semibold">Carga por Responsable</CardTitle></CardHeader>
          <CardContent>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.byTechnician.map((t) => ({ name: t.technicianId.slice(-6), count: t.count }))} margin={{ top: 0, right: 4, bottom: 0, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128,128,128,0.15)" />
                  <XAxis dataKey="name" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#a855f7" radius={[4, 4, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
        <Card className={GLASS_CARD}>
          <CardHeader className="pb-2"><CardTitle className="text-base font-semibold">Volumen Mensual</CardTitle></CardHeader>
          <CardContent>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128,128,128,0.15)" />
                  <XAxis dataKey="name" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className={GLASS_CARD}>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">Incidencias por Categoria</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} layout="vertical" margin={{ top: 0, right: 4, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(128,128,128,0.15)" />
                <XAxis type="number" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis dataKey="name" type="category" fontSize={10} tickLine={false} axisLine={false} width={80} />
                <Tooltip />
                <Bar dataKey="count" fill="#3b82f6" radius={[0, 4, 4, 0]} maxBarSize={28}>
                  {categoryData.map((entry) => (
                    <Cell key={entry.name} fill={`hsl(${Math.random() * 60 + 210}, 85%, 65%)`} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className={GLASS_CARD}>
          <CardHeader className="pb-2"><CardTitle className="text-base font-semibold">Satisfaccion de Usuarios</CardTitle></CardHeader>
          <CardContent>
            <div className="text-center">
              <p className="text-4xl font-bold text-amber-500">{satisfaction?.average?.toFixed(1) ?? '—'}</p>
              <p className="text-sm text-muted-foreground">Promedio de {satisfaction?.total ?? 0} calificaciones</p>
              <div className="mt-2 flex justify-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <span key={s} className={`text-lg ${s <= (satisfaction?.average ?? 0) ? 'text-amber-500' : 'text-gray-300 dark:text-gray-600'}`}>★</span>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className={GLASS_CARD}>
          <CardHeader className="pb-2"><CardTitle className="text-base font-semibold">Actividad Reciente</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {activity.length === 0 && <p className="text-sm text-muted-foreground">Sin actividad reciente</p>}
              {activity.map((a) => {
                const labels: Record<string, string> = { CREATED: 'Incidencia creada', STATUS_CHANGED: 'Cambio de estado', ASSIGNED: 'Asignada', COMMENT_ADDED: 'Comentario agregado', RESOLVED: 'Resuelta', CLOSED: 'Cerrada' };
                return (
                  <div key={a.id} className="flex items-center gap-2 text-sm">
                    <div className="size-2 rounded-full bg-primary shrink-0" />
                    <span>{labels[a.type] ?? a.type}</span>
                    <span className="text-xs text-muted-foreground ml-auto">{new Date(a.createdAt).toLocaleDateString()}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
