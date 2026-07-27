import { useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useQuery } from '@apollo/client/react';
import { gql } from '@apollo/client';
import { useDashboardMetrics } from '@/features/dashboard/api/dashboard.api';
import { useAuth } from '@/stores/auth';
import { useProjectContext } from '@/stores/project';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line } from 'recharts';
import { AlertCircle, TrendingUp, TrendingDown } from 'lucide-react';
import { format } from 'date-fns';

const CHART_PALETTE = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#a855f7', '#06b6d4', '#ec4899', '#84cc16', '#f97316'];
const GLASS_CARD = 'rounded-2xl border border-white/20 bg-white/70 backdrop-blur-lg shadow-lg dark:bg-gray-900/60 dark:border-gray-700/30';

function formatMonth(month: string): string {
  const [y, m] = month.split('-');
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  return `${months[parseInt(m, 10) - 1]} ${y}`;
}

export function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { selectedProjectId } = useProjectContext();
  const permissions = user?.permissions ?? [];
  const hasDashboardRead = permissions.includes('dashboard:read');
  const hasIncidentsRead = permissions.includes('incidents:read');

  const [range, setRange] = useState(30);
  const period = `Últimos ${range} días`;
  const { data: metricsData, loading: isLoading } = useDashboardMetrics({ skip: !hasDashboardRead, period, projectId: selectedProjectId });
  const metrics = (metricsData as any)?.dashboardMetrics;

  const { data: stData } = useQuery(gql`query { catalogStatuses { id name } }`, { fetchPolicy: 'cache-and-network' });
  const { data: prData } = useQuery(gql`query { catalogPriorities { id name } }`, { fetchPolicy: 'cache-and-network' });
  const { data: catData } = useQuery(gql`query { catalogCategories { id name } }`, { fetchPolicy: 'cache-and-network' });
  const statuses = (stData as any)?.catalogStatuses ?? [];
  const priorities = (prData as any)?.catalogPriorities ?? [];
  const cats = (catData as any)?.catalogCategories ?? [];
  const statusMap = useMemo(() => { const m: Record<string, string> = {}; statuses.forEach((s: any) => { m[s.id] = s.name }); return m; }, [statuses]);
  const priorityMap = useMemo(() => { const m: Record<string, string> = {}; priorities.forEach((p: any) => { m[p.id] = p.name }); return m; }, [priorities]);
  const catMap = useMemo(() => { const m: Record<string, string> = {}; cats.forEach((c: any) => { m[c.id] = c.name }); return m; }, [cats]);

  const { data: satData } = useQuery(gql`query { satisfactionMetrics { average total } }`, { fetchPolicy: 'cache-and-network', skip: !hasDashboardRead });
  const satisfaction = (satData as any)?.satisfactionMetrics;
  const { data: wlData } = useQuery(gql`query { workloadBreakdown { technicianId byStatus { statusId count } } }`, { fetchPolicy: 'cache-and-network', skip: !hasDashboardRead });
  const workload = (wlData as any)?.workloadBreakdown ?? [];
  const { data: resData } = useQuery(gql`query { resolutionByStatus { statusId avgDays count } }`, { fetchPolicy: 'cache-and-network', skip: !hasDashboardRead });
  const resolution = (resData as any)?.resolutionByStatus ?? [];
  const { data: actData } = useQuery(gql`query { recentActivity(limit: 8) { id type actorId incidentId createdAt } }`, { fetchPolicy: 'cache-and-network', skip: !hasDashboardRead });
  const activities = (actData as any)?.recentActivity ?? [];

  if (!hasDashboardRead) {
    if (hasIncidentsRead) {
      return (
        <div className="flex flex-col items-center justify-center py-20">
          <h2 className="text-xl font-semibold">Mis Incidencias</h2>
          <p className="text-muted-foreground mt-2">
            Consulta tus incidencias desde el menu de Incidencias
          </p>
          <Button className="mt-4" onClick={() => navigate({ to: '/incidents' })}>
            Ver mis incidencias
          </Button>
        </div>
      );
    }
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <h2 className="text-xl font-semibold">Bienvenido a SupportFlow</h2>
        <p className="text-muted-foreground mt-2">
          No tienes permisos para ver el dashboard
        </p>
      </div>
    );
  }

  if (isLoading) return (<div className="space-y-6 p-6"><Skeleton className="h-8 w-64" /><div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }).map(() => (<Skeleton key={crypto.randomUUID()} className="h-28 rounded-2xl" />))}</div></div>);
  if (!metrics) return null;
  if (metrics.totalIncidents === 0) return (<div className="flex flex-col items-center justify-center py-20"><div className="flex size-20 items-center justify-center rounded-full bg-muted"><AlertCircle className="size-10 text-muted-foreground" /></div><h2 className="mt-6 text-xl font-semibold">No hay incidencias</h2></div>);

  const statusData = metrics.byStatus.map((s: any, i: number) => ({ name: statusMap[s.statusId] ?? s.statusId, value: s.count, color: CHART_PALETTE[i % CHART_PALETTE.length] }));
  const priorityData = metrics.byPriority.map((p: any, i: number) => ({ name: priorityMap[p.priorityId] ?? p.priorityId, value: p.count, color: CHART_PALETTE[i % CHART_PALETTE.length] }));
  const categoryData = metrics.byCategory.map((c: any) => ({ name: catMap[c.categoryId] ?? c.categoryId, count: c.count }));
  const monthData = metrics.byMonth.map((m: any) => ({ name: formatMonth(m.month), count: m.count }));

  const workloadBars = workload.map((w: any) => {
    const entry: any = { name: w.technicianId.slice(-8) };
    let total = 0;
    w.byStatus.forEach((s: any) => { entry[s.statusId] = s.count; total += s.count; });
    entry.total = total;
    return entry;
  });
  const workloadStatusIds = [...new Set(workload.flatMap((w: any) => w.byStatus.map((s: any) => s.statusId)))] as string[];

  return (
    <div className="space-y-6 p-4">
      <div className="flex items-center gap-4">
        <div className="flex-1" />
        <div className="flex items-center gap-2">
          <Label className="text-xs text-muted-foreground">Periodo</Label>
          <Select value={String(range)} onValueChange={(v) => setRange(Number(v))}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="7">7 dias</SelectItem><SelectItem value="15">15 dias</SelectItem><SelectItem value="30">30 dias</SelectItem><SelectItem value="90">90 dias</SelectItem></SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total', value: metrics.totalIncidents, color: 'blue', delta: metrics.totalIncidentsDelta },
          { label: 'Abiertas', value: statusData.filter((s: any) => s.name === 'Nuevo' || s.name === 'Asignado' || s.name === 'En Progreso').reduce((a: number, s: any) => a + s.value, 0), color: 'amber', delta: null },
          { label: 'Resueltas', value: metrics.resolutionRate.toFixed(1) + '%', color: 'green', delta: metrics.resolutionRateDelta },
          { label: 'Criticas', value: priorityData.filter((p: any) => p.name === 'Critica').reduce((a: number, p: any) => a + p.value, 0), color: 'red', delta: null },
        ].map((card) => (
          <Card key={card.label} className={`${GLASS_CARD} !border-l-4 !border-l-${card.color}-500`}>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{card.label}</p>
              <div className="flex items-baseline gap-2 mt-1">
                <p className="text-3xl font-bold tabular-nums">{card.value}</p>
                {card.delta != null && card.delta !== 0 && (
                  <span className={`flex items-center gap-0.5 text-xs font-medium ${card.delta > 0 ? 'text-green-600' : 'text-red-500'}`}>
                    {card.delta > 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
                    {card.delta > 0 ? '+' : ''}{card.delta}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className={GLASS_CARD}>
          <CardHeader className="pb-2"><CardTitle className="text-base font-semibold">Por Estado</CardTitle></CardHeader>
          <CardContent>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData} cx="50%" cy="50%" innerRadius={60} outerRadius={75} paddingAngle={3} dataKey="value">
                    {statusData.map((e: any) => (<Cell key={e.name} fill={e.color} />))}
                  </Pie>
                  <Tooltip formatter={(value: any, name: any) => { const total = statusData.reduce((s: number, d: any) => s + d.value, 0); const pct = total > 0 ? (((value ?? 0) / total) * 100).toFixed(1) : '0'; return [`${value} (${pct}%)`, name]; }} />
                  <Legend iconSize={8} formatter={(value: string, entry: any) => { const total = statusData.reduce((s: number, d: any) => s + d.value, 0); const pct = total > 0 ? ((entry.payload?.value ?? 0) / total * 100).toFixed(1) : '0'; return `${value}  ${entry.payload?.value} (${pct}%)`; }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className={GLASS_CARD}>
          <CardHeader className="pb-2"><CardTitle className="text-base font-semibold">Por Prioridad</CardTitle></CardHeader>
          <CardContent>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={priorityData} margin={{ top: 0, right: 4, bottom: 0, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128,128,128,0.15)" />
                  <XAxis dataKey="name" fontSize={10} tickLine={false} axisLine={false} /><YAxis fontSize={10} tickLine={false} axisLine={false} /><Tooltip />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={40}>{priorityData.map((e: any) => (<Cell key={e.name} fill={e.color} />))}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className={GLASS_CARD}>
          <CardHeader className="pb-2"><CardTitle className="text-base font-semibold">Satisfaccion</CardTitle></CardHeader>
          <CardContent className="flex flex-col items-center">
            <div className="h-36 w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[{ name: 'Rating', value: satisfaction?.average ?? 0 }, { name: 'Resto', value: 5 - (satisfaction?.average ?? 0) }]}
                    cx="50%"
                    cy="80%"
                    startAngle={180}
                    endAngle={0}
                    innerRadius={55}
                    outerRadius={75}
                    dataKey="value"
                  >
                    <Cell fill="#f59e0b" />
                    <Cell fill="#e5e7eb" />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex items-end justify-center pb-2">
                <span className="text-2xl font-bold">{satisfaction?.average?.toFixed(1) ?? '0.0'} ★</span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">{satisfaction?.total ?? 0} calificaciones totales</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className={GLASS_CARD}>
          <CardHeader className="pb-2"><CardTitle className="text-base font-semibold">Carga por Responsable</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={workloadBars} margin={{ top: 0, right: 4, bottom: 0, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128,128,128,0.15)" />
                  <XAxis dataKey="name" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(value: any, name: any) => [value, statusMap[name] ?? name]} />
                  {workloadStatusIds.map((sid, i) => (<Bar key={sid} dataKey={sid} stackId="a" fill={CHART_PALETTE[i % CHART_PALETTE.length]} radius={i === workloadStatusIds.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]} maxBarSize={48} />))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className={GLASS_CARD}>
          <CardHeader className="pb-2"><CardTitle className="text-base font-semibold">Volumen Mensual por Categoria</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData} layout="vertical" margin={{ top: 0, right: 4, bottom: 0, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(128,128,128,0.15)" />
                  <XAxis type="number" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis dataKey="name" type="category" fontSize={10} tickLine={false} axisLine={false} width={80} />
                  <Tooltip />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]} maxBarSize={28}>{categoryData.map((_: any, i: number) => (<Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />))}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className={GLASS_CARD}>
          <CardHeader className="pb-2"><CardTitle className="text-base font-semibold">Tiempo de Resolucion por Estado</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={resolution.map((r: any) => ({ name: statusMap[r.statusId] ?? r.statusId, dias: r.avgDays, count: r.count }))} margin={{ top: 0, right: 4, bottom: 0, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128,128,128,0.15)" />
                  <XAxis dataKey="name" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(v: any, k: any) => [k === 'dias' ? `${v} dias` : v, k === 'dias' ? 'Promedio' : 'Cantidad']} />
                  <Bar dataKey="dias" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className={GLASS_CARD}>
          <CardHeader className="pb-2"><CardTitle className="text-base font-semibold">Tendencia de Incidencias</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128,128,128,0.15)" />
                  <XAxis dataKey="name" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2.5} dot={{ r: 4, fill: '#3b82f6' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className={GLASS_CARD}>
          <CardHeader className="pb-2"><CardTitle className="text-base font-semibold">Antiguedad de Incidencias</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.agingBuckets ?? []} layout="vertical" margin={{ top: 0, right: 4, bottom: 0, left: 48 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(128,128,128,0.15)" />
                  <XAxis type="number" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis dataKey="label" type="category" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]} maxBarSize={28}>{(metrics.agingBuckets ?? []).map((_: any, i: number) => (<Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />))}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className={GLASS_CARD}>
          <CardHeader className="pb-2"><CardTitle className="text-base font-semibold">Actividad Reciente</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64 overflow-y-auto">
              {activities.length === 0 ? (
                <p className="py-12 text-center text-sm text-muted-foreground">Sin actividad reciente</p>
              ) : (
                <div className="relative ml-2 border-l-2 border-muted pl-6 space-y-4">
                  {activities.map((a: any) => (
                    <div key={a.id} className="relative">
                      <div className="absolute -left-[1.6rem] top-1.5 size-2 rounded-full bg-primary" />
                      <p className="text-xs font-medium">{a.type}</p>
                      <p className="text-[10px] text-muted-foreground">Incidencia {a.incidentId.slice(-8)}</p>
                      <p className="text-[10px] text-muted-foreground">{format(new Date(a.createdAt), 'dd/MM HH:mm')}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
