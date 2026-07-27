import { Badge } from '@/components/ui/badge';
import type { Incident } from '@/features/shared/types';

interface Props {
  incidents: Incident[];
  statuses: { id: string; name: string }[];
  priorityMap: Record<string, string>;
  onSelect: (id: string) => void;
}

const COLUMN_COLORS = [
  'border-t-blue-500', 'border-t-yellow-500', 'border-t-indigo-500',
  'border-t-orange-500', 'border-t-green-500', 'border-t-gray-500',
  'border-t-cyan-500', 'border-t-red-500', 'border-t-purple-500',
];

export function IncidentKanban({ incidents, statuses, priorityMap, onSelect }: Props) {
  const grouped = new Map<string, Incident[]>();
  for (const st of statuses) grouped.set(st.id, []);
  for (const inc of incidents) {
    const list = grouped.get(inc.statusId) ?? [];
    list.push(inc);
    grouped.set(inc.statusId, list);
  }

  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {statuses.map((st, i) => {
        const items = grouped.get(st.id) ?? [];
        return (
          <div
            key={st.id}
            className={`min-w-[280px] max-w-[320px] shrink-0 rounded-lg border border-t-4 ${COLUMN_COLORS[i % COLUMN_COLORS.length]} bg-muted/30`}
          >
            <div className="flex items-center justify-between p-3">
              <h3 className="text-sm font-semibold">{st.name}</h3>
              <Badge variant="secondary" className="text-xs">{items.length}</Badge>
            </div>
            <div className="space-y-2 p-2 max-h-[60vh] overflow-y-auto">
              {items.length === 0 && (
                <p className="py-8 text-center text-xs text-muted-foreground">Sin incidencias</p>
              )}
              {items.map((inc) => (
                <button
                  key={inc.id}
                  type="button"
                  className="w-full rounded-md border bg-card p-3 text-left shadow-sm transition hover:shadow-md hover:border-primary/50"
                  onClick={() => onSelect(inc.id)}
                >
                  <p className="text-sm font-medium leading-tight line-clamp-2">{inc.title}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <Badge variant="secondary" className="text-[10px]">
                      {priorityMap[inc.priorityId] ?? inc.priorityId}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground">
                      {(inc.assignedTo as any)?.name ?? 'Sin asignar'}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
