import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const MOCK_CATEGORIES = [
  { name: 'Hardware', items: 0 },
  { name: 'Software', items: 0 },
  { name: 'Redes', items: 0 },
  { name: 'Accesos', items: 0 },
  { name: 'Seguridad', items: 0 },
  { name: 'Otros', items: 0 },
];

const MOCK_PRIORITIES = ['Baja', 'Media', 'Alta', 'Critica'];
const MOCK_STATUSES = ['Nuevo', 'Asignado', 'En Progreso', 'Esperando Usuario', 'Resuelta', 'Cerrada', 'Reabierta', 'Cancelada', 'Duplicada'];
const MOCK_TAGS = ['Urgente', 'Reiterativo', 'Capacitación', 'Mantenimiento', 'Bug', 'Mejora'];

export function CatalogsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Catálogos</h1>
        <p className="text-muted-foreground">Administración de categorías, prioridades, estados y etiquetas</p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Categorías</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {MOCK_CATEGORIES.map((c) => (
              <Badge key={c.name} variant="secondary" className="text-sm px-3 py-1">
                {c.name}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader><CardTitle className="text-base">Prioridades</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-col gap-1">
              {MOCK_PRIORITIES.map((p) => (
                <span key={p} className="text-sm text-muted-foreground">{p}</span>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Estados</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-col gap-1">
              {MOCK_STATUSES.map((s) => (
                <span key={s} className="text-sm text-muted-foreground">{s}</span>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Etiquetas</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {MOCK_TAGS.map((t) => (
                <Badge key={t} variant="outline" className="text-xs">{t}</Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
