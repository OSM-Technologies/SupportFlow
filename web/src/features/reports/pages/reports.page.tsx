import { Button } from '@/components/ui/button';
import { FileDown } from 'lucide-react';

export function ReportsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reportes</h1>
        <p className="text-muted-foreground">Generacion de reportes en PDF</p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border p-6">
          <h3 className="font-semibold">Reporte General</h3>
          <p className="mt-1 text-sm text-muted-foreground">Todas las incidencias del sistema</p>
          <Button className="mt-4 gap-2" variant="outline">
            <FileDown className="size-4" />
            Descargar PDF
          </Button>
        </div>
        <div className="rounded-lg border p-6">
          <h3 className="font-semibold">Reporte por Usuario</h3>
          <p className="mt-1 text-sm text-muted-foreground">Incidencias de un usuario especifico</p>
          <Button className="mt-4 gap-2" variant="outline">
            <FileDown className="size-4" />
            Descargar PDF
          </Button>
        </div>
        <div className="rounded-lg border p-6">
          <h3 className="font-semibold">Reporte por Tecnico</h3>
          <p className="mt-1 text-sm text-muted-foreground">Incidencias asignadas a un tecnico</p>
          <Button className="mt-4 gap-2" variant="outline">
            <FileDown className="size-4" />
            Descargar PDF
          </Button>
        </div>
      </div>
    </div>
  );
}
