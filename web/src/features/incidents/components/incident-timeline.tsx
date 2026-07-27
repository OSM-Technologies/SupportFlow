import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import type { Incident } from '@/features/shared/types';

interface Props {
  incidents: Incident[];
  statusMap: Record<string, string>;
  priorityMap: Record<string, string>;
  onSelect: (id: string) => void;
}

const PRIORITY_COLORS: Record<string, string> = {
  Baja: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  Media: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  Alta: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
  Critica: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
};

export function IncidentTimeline({ incidents, statusMap, priorityMap, onSelect }: Props) {
  const sorted = [...incidents].sort(
    (a, b) => new Date(b.createdAt as string).getTime() - new Date(a.createdAt as string).getTime()
  );

  if (sorted.length === 0) {
    return <p className="py-12 text-center text-muted-foreground">No se encontraron incidencias</p>;
  }

  return (
    <div className="relative ml-4 border-l-2 border-muted pl-8 space-y-6">
      {sorted.map((inc) => {
        const statusName = statusMap[inc.statusId] ?? inc.statusId;
        const priorityName = priorityMap[inc.priorityId] ?? inc.priorityId;
        return (
          <div key={inc.id} className="relative">
            <div className="absolute -left-[2.55rem] top-1 size-4 rounded-full border-2 border-primary bg-background" />
            <button
              type="button"
              className="w-full rounded-lg border bg-card p-4 text-left shadow-sm transition hover:shadow-md hover:border-primary/50"
              onClick={() => onSelect(inc.id)}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-medium text-sm leading-tight">{inc.title}</h3>
                <span className="shrink-0 text-[10px] text-muted-foreground">
                  {format(new Date(inc.createdAt as string), 'dd/MM/yyyy HH:mm')}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge variant="secondary">{statusName}</Badge>
                <Badge className={PRIORITY_COLORS[priorityName] ?? ''}>{priorityName}</Badge>
              </div>
              <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
                <span>Creado por: {(inc.createdBy as any)?.name ?? '—'}</span>
                <span>Asignado a: {(inc.assignedTo as any)?.name ?? 'Sin asignar'}</span>
              </div>
            </button>
          </div>
        );
      })}
    </div>
  );
}
