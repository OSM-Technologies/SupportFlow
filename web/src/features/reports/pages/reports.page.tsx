import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { FileDown, FileText, User, Wrench, History, RefreshCw, Download } from 'lucide-react';
import { useAuth } from '@/stores/auth';
import { useTechniciansList, useUsersList } from '@/features/reports/api/reports.api';
import { format } from 'date-fns';
import api from '@/lib/axios';

interface ReportRecord { id: string; type: string; storageKey: string; createdAt: string; generatedBy: string; }
const TYPE_LABELS: Record<string, string> = { general: 'General', user: 'Usuario', technician: 'Tecnico' };

export function ReportsPage() {
  const { user } = useAuth();
  const [userId, setUserId] = useState('');
  const [technicianId, setTechnicianId] = useState('');
  const [downloading, setDownloading] = useState<string | null>(null);
  const [history, setHistory] = useState<ReportRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const isAdmin = user?.role === 'ADMIN';

  const { data: techData, loading: techniciansLoading } = useTechniciansList();
  const { data: userData, loading: usersLoading } = useUsersList(isAdmin);

  const fetchHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const { data } = await api.get<ReportRecord[]>('/reports/history');
      setHistory(data);
    } catch { /* ignore */ }
    finally { setHistoryLoading(false); }
  }, []);

  useEffect(() => { fetchHistory(); }, [fetchHistory]);

  const technicians = (techData as { technicians?: Array<{ id: string; name: string; email: string }> })?.technicians;
  const users = (userData as { users?: { items: Array<{ id: string; name: string; email: string }> } })?.users?.items;

  const selectedUser = users?.find((u) => u.id === userId);
  const selectedTechnician = technicians?.find((t) => t.id === technicianId);

  const downloadReport = async (url: string, filename: string) => {
    setDownloading(url);
    try {
      const response = await api.get(url, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
      fetchHistory();
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Reportes</h1>
          <p className="text-muted-foreground">Generacion de reportes en PDF</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-primary/10">
              <FileText className="size-5 text-primary" />
            </div>
            <CardTitle>Reporte General</CardTitle>
            <CardDescription>
              Todas las incidencias registradas en el sistema con estadisticas y graficas.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              className="w-full gap-2"
              disabled={downloading !== null}
              onClick={() => downloadReport('/reports/general/pdf', 'reporte-general.pdf')}
            >
              <FileDown className="size-4" />
              {downloading === '/reports/general/pdf' ? 'Generando...' : 'Generar PDF'}
            </Button>
          </CardContent>
        </Card>

        {isAdmin && (
          <Card>
            <CardHeader>
              <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-primary/10">
                <User className="size-5 text-primary" />
              </div>
              <CardTitle>Reporte por Usuario</CardTitle>
              <CardDescription>
                Incidencias creadas por un usuario especifico.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {usersLoading ? (
                <Skeleton className="h-10 w-full" />
              ) : (
                <Select value={userId} onValueChange={(v) => setUserId(v ?? '')}>
                  <SelectTrigger>
                    {userId && selectedUser ? (
                      <span>{selectedUser.name} ({selectedUser.email})</span>
                    ) : (
                      <SelectValue placeholder="Seleccionar usuario..." />
                    )}
                  </SelectTrigger>
                  <SelectContent>
                    {users?.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.name} ({u.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <Button
                className="w-full gap-2"
                disabled={!userId || downloading !== null}
                onClick={() => downloadReport(`/reports/user/${userId}/pdf`, `reporte-usuario.pdf`)}
              >
                <FileDown className="size-4" />
                {downloading === `/reports/user/${userId}/pdf` ? 'Generando...' : 'Generar PDF'}
              </Button>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-primary/10">
              <Wrench className="size-5 text-primary" />
            </div>
            <CardTitle>Reporte por Tecnico</CardTitle>
            <CardDescription>
              Incidencias asignadas a un tecnico especifico.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {techniciansLoading ? (
              <Skeleton className="h-10 w-full" />
            ) : (
                <Select value={technicianId} onValueChange={(v) => setTechnicianId(v ?? '')}>
                  <SelectTrigger>
                    {technicianId && selectedTechnician ? (
                      <span>{selectedTechnician.name} ({selectedTechnician.email})</span>
                    ) : (
                      <SelectValue placeholder="Seleccionar tecnico..." />
                    )}
                  </SelectTrigger>
                <SelectContent>
                  {technicians?.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name} ({t.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Button
              className="w-full gap-2"
              disabled={!technicianId || downloading !== null}
              onClick={() => downloadReport(`/reports/technician/${technicianId}/pdf`, `reporte-tecnico.pdf`)}
            >
              <FileDown className="size-4" />
              {downloading === `/reports/technician/${technicianId}/pdf` ? 'Generando...' : 'Generar PDF'}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="size-5 text-muted-foreground" />
              <CardTitle className="text-lg">Historial de Reportes</CardTitle>
            </div>
            <Button variant="ghost" size="icon" onClick={fetchHistory} disabled={historyLoading}>
              <RefreshCw className={`size-4 ${historyLoading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
          <CardDescription>Reportes generados anteriormente</CardDescription>
        </CardHeader>
        <CardContent>
          {historyLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map(() => <Skeleton key={crypto.randomUUID()} className="h-12 w-full" />)}
            </div>
          ) : !history.length ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No hay reportes generados</p>
          ) : (
            <div className="space-y-2">
              {history.map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-lg border p-3">
                  <div className="flex items-center gap-3">
                    <Badge variant="secondary">{TYPE_LABELS[r.type] ?? r.type}</Badge>
                    <div>
                      <p className="text-sm font-medium">Generado por {r.generatedBy}</p>
                      <p className="text-xs text-muted-foreground">{format(new Date(r.createdAt), 'dd/MM/yyyy HH:mm')}</p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" className="gap-1"
                    onClick={() => downloadReport(`/reports/download/${r.id}`, `reporte-${r.type}.pdf`)}>
                    <Download className="size-3" /> Descargar
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
