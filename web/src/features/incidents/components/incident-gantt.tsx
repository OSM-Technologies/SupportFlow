import { useMemo } from 'react';
import { format, differenceInDays } from 'date-fns';
import type { Incident } from '@/features/shared/types';

interface Props {
  incidents: Incident[];
  statusMap: Record<string, string>;
  priorityMap: Record<string, string>;
  onSelect: (id: string) => void;
}

const BAR_COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#a855f7', '#06b6d4', '#ec4899', '#84cc16'];

export function IncidentGantt({ incidents, statusMap, onSelect }: Props) {
  const { sorted, minDate, totalDays } = useMemo(() => {
    const s = [...incidents].sort(
      (a, b) => new Date(a.createdAt as string).getTime() - new Date(b.createdAt as string).getTime()
    );
    if (s.length === 0) return { sorted: s, minDate: new Date(), totalDays: 1 };

    const min = new Date(s[0].createdAt as string);
    const now = new Date();
    const days = Math.max(differenceInDays(now, min), 1);
    return { sorted: s, minDate: min, totalDays: days };
  }, [incidents]);

  if (sorted.length === 0) {
    return <p className="py-12 text-center text-muted-foreground">No se encontraron incidencias</p>;
  }

  return (
    <div className="space-y-1 overflow-x-auto">
      <div className="flex items-center gap-2 mb-2 pl-[200px]">
        <span className="text-[10px] text-muted-foreground">{format(minDate, 'dd/MM/yy')}</span>
        <div className="flex-1" />
        <span className="text-[10px] text-muted-foreground">{format(new Date(), 'dd/MM/yy')}</span>
      </div>
      {sorted.map((inc, i) => {
        const start = new Date(inc.createdAt as string);
        const end = inc.updatedAt ? new Date(inc.updatedAt as string) : new Date();
        const startOffset = Math.max(differenceInDays(start, minDate), 0);
        const duration = Math.max(differenceInDays(end, start), 1);
        const leftPct = (startOffset / totalDays) * 100;
        const widthPct = Math.max((duration / totalDays) * 100, 2);

        return (
          <button
            key={inc.id}
            type="button"
            className="flex items-center gap-2 w-full group hover:bg-accent/50 rounded py-1 px-1 transition text-left"
            onClick={() => onSelect(inc.id)}
          >
            <div className="w-[190px] shrink-0 truncate text-xs font-medium pr-2" title={inc.title}>
              {inc.title}
            </div>
            <div className="relative flex-1 h-6 bg-muted/50 rounded">
              <div
                className="absolute top-0.5 bottom-0.5 rounded"
                style={{
                  left: `${leftPct}%`,
                  width: `${Math.min(widthPct, 100 - leftPct)}%`,
                  backgroundColor: BAR_COLORS[i % BAR_COLORS.length],
                  minWidth: '8px',
                }}
              >
                <span className="absolute inset-0 flex items-center px-1.5 text-[9px] font-medium text-white truncate">
                  {statusMap[inc.statusId] ?? ''}
                </span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
