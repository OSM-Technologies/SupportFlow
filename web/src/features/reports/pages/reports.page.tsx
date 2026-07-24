import { useState } from 'react';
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
import { FileDown, FileText, User, Wrench } from 'lucide-react';
import { useAuth } from '@/stores/auth';
import { useTechniciansList, useUsersList } from '@/features/reports/api/reports.api';
import api from '@/lib/axios';

export function ReportsPage() {
  const { user } = useAuth();
  const [userId, setUserId] = useState('');
  const [technicianId, setTechnicianId] = useState('');
  const [downloading, setDownloading] = useState<string | null>(null);

  const isAdmin = user?.role === 'ADMIN';

  const { data: techData, loading: techniciansLoading } = useTechniciansList();
  const { data: userData, loading: usersLoading } = useUsersList(isAdmin);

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
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reportes</h1>
        <p className="text-muted-foreground">Generacion de reportes en PDF</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-primary/10">
              <FileText className="size-5 text-primary" />
            </div>
            <CardTitle>Reporte General</CardTitle>
            <CardDescription>
              Todas las incidencias registradas en el sistema con estadisticas.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              className="w-full gap-2"
              disabled={downloading !== null}
              onClick={() => downloadReport('/reports/general/pdf', 'reporte-general.pdf')}
            >
              <FileDown className="size-4" />
              {downloading === '/reports/general/pdf' ? 'Descargando...' : 'Descargar PDF'}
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
                onClick={() => downloadReport(`/reports/user/${userId}/pdf`, `reporte-usuario-${userId}.pdf`)}
              >
                <FileDown className="size-4" />
                {downloading === `/reports/user/${userId}/pdf` ? 'Descargando...' : 'Descargar PDF'}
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
              onClick={() => downloadReport(`/reports/technician/${technicianId}/pdf`, `reporte-tecnico-${technicianId}.pdf`)}
            >
              <FileDown className="size-4" />
              {downloading === `/reports/technician/${technicianId}/pdf` ? 'Descargando...' : 'Descargar PDF'}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
