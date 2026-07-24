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
import { FileDown, FileText, User, Wrench } from 'lucide-react';

const API_URL = 'http://localhost:3000';

export function ReportsPage() {
  const [userId, setUserId] = useState('');
  const [technicianId, setTechnicianId] = useState('');

  const downloadReport = (url: string) => {
    const token = localStorage.getItem('accessToken');
    const link = document.createElement('a');
    link.href = `${API_URL}${url}`;
    link.target = '_blank';

    const xhr = new XMLHttpRequest();
    xhr.open('GET', `${API_URL}${url}`);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.responseType = 'blob';
    xhr.onload = () => {
      const blob = xhr.response;
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
              const filename = url.split('/').pop() ?? 'reporte';
              a.download = filename.replace('.pdf', '') + '.pdf';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    };
    xhr.send();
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
              onClick={() => downloadReport('/reports/general/pdf')}
            >
              <FileDown className="size-4" />
              Descargar PDF
            </Button>
          </CardContent>
        </Card>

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
            <Select value={userId} onValueChange={(v) => setUserId(v ?? '')}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar usuario..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="search">Buscar usuario...</SelectItem>
              </SelectContent>
            </Select>
            <Button
              className="w-full gap-2"
              disabled={!userId || userId === 'search'}
              onClick={() => downloadReport(`/reports/user/${userId}/pdf`)}
            >
              <FileDown className="size-4" />
              Descargar PDF
            </Button>
          </CardContent>
        </Card>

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
            <Select value={technicianId} onValueChange={(v) => setTechnicianId(v ?? '')}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar tecnico..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="search">Buscar tecnico...</SelectItem>
              </SelectContent>
            </Select>
            <Button
              className="w-full gap-2"
              disabled={!technicianId || technicianId === 'search'}
              onClick={() => downloadReport(`/reports/technician/${technicianId}/pdf`)}
            >
              <FileDown className="size-4" />
              Descargar PDF
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
