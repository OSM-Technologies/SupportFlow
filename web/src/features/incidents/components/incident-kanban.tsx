import { useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import type { Incident } from '@/features/shared/types';

interface Props {
  incidents: Incident[];
  statuses: { id: string; name: string }[];
  priorityMap: Record<string, string>;
  categoryMap?: Record<string, string>;
  viewMode?: 'compact' | 'detailed';
  onSelect: (id: string) => void;
  onStatusChange: (incidentId: string, newStatusId: string) => void;
}

const COLUMN_COLORS = [
  'border-t-sky-400 shadow-sky-100 dark:border-t-sky-500 dark:shadow-sky-950/30',
  'border-t-amber-400 shadow-amber-100 dark:border-t-amber-500 dark:shadow-amber-950/30',
  'border-t-violet-400 shadow-violet-100 dark:border-t-violet-500 dark:shadow-violet-950/30',
  'border-t-rose-400 shadow-rose-100 dark:border-t-rose-500 dark:shadow-rose-950/30',
  'border-t-emerald-400 shadow-emerald-100 dark:border-t-emerald-500 dark:shadow-emerald-950/30',
  'border-t-slate-400 shadow-slate-100 dark:border-t-slate-500 dark:shadow-slate-950/30',
  'border-t-cyan-400 shadow-cyan-100 dark:border-t-cyan-500 dark:shadow-cyan-950/30',
  'border-t-red-400 shadow-red-100 dark:border-t-red-500 dark:shadow-red-950/30',
  'border-t-fuchsia-400 shadow-fuchsia-100 dark:border-t-fuchsia-500 dark:shadow-fuchsia-950/30',
];

const PRIORITY_COLORS: Record<string, string> = {
  Baja: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800',
  Media: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800',
  Alta: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950 dark:text-orange-300 dark:border-orange-800',
  Critica: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800',
};

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function KanbanCard({
  incident,
  priorityMap,
  categoryMap,
  mode,
  onSelect,
}: {
  incident: Incident;
  priorityMap: Record<string, string>;
  categoryMap?: Record<string, string>;
  mode: 'compact' | 'detailed';
  onSelect: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: incident.id,
    data: { type: 'incident', incident },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const priorityName = priorityMap[incident.priorityId] ?? incident.priorityId;
  const priorityColor = PRIORITY_COLORS[priorityName] ?? 'bg-muted text-muted-foreground border-border';
  const categoryName = categoryMap?.[incident.categoryId] ?? incident.categoryId;
  const userName = incident.assignedTo?.name ?? 'Sin asignar';

  if (mode === 'compact') {
    return (
      <button
        ref={setNodeRef}
        style={style}
        {...attributes}
        {...listeners}
        type="button"
        className="w-full rounded-lg border bg-card p-3 text-left shadow-sm transition-all hover:shadow-md hover:border-primary/40 cursor-grab active:cursor-grabbing"
        onClick={() => onSelect(incident.id)}
      >
        <p className="text-sm font-medium leading-tight line-clamp-2">{incident.title}</p>
        <div className="mt-2 flex items-center gap-2">
          <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-medium ${priorityColor}`}>
            {priorityName}
          </span>
        </div>
      </button>
    );
  }

  return (
    <button
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      type="button"
      className="w-full rounded-lg border bg-card p-3 text-left shadow-sm transition-all hover:shadow-md hover:border-primary/40 cursor-grab active:cursor-grabbing"
      onClick={() => onSelect(incident.id)}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium leading-tight line-clamp-2 flex-1">{incident.title}</p>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <Badge variant="outline" className="text-[10px] h-5 px-1.5 font-normal">
          {categoryName}
        </Badge>
        <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-medium ${priorityColor}`}>
          {priorityName}
        </span>
      </div>
      <div className="mt-2.5 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Avatar size="sm" className="size-5">
            <AvatarFallback className="text-[9px] bg-primary/10 text-primary">
              {getInitials(userName)}
            </AvatarFallback>
          </Avatar>
          <span className="text-[11px] text-muted-foreground truncate max-w-[120px]">
            {userName}
          </span>
        </div>
        <span className="text-[10px] text-muted-foreground">
          {format(new Date(incident.createdAt), 'dd/MM/yyyy')}
        </span>
      </div>
    </button>
  );
}

function ColumnDropZone({ statusId, children }: { statusId: string; children: React.ReactNode }) {
  const { setNodeRef } = useSortable({
    id: `column-${statusId}`,
    data: { type: 'column', statusId },
    disabled: true,
  });

  return (
    <div ref={setNodeRef} className="space-y-2 p-2 max-h-[60vh] overflow-y-auto min-h-[100px]">
      {children}
    </div>
  );
}

export function IncidentKanban({
  incidents,
  statuses,
  priorityMap,
  categoryMap,
  viewMode,
  onSelect,
  onStatusChange,
}: Props) {
  const [activeIncident, setActiveIncident] = useState<Incident | null>(null);
  const [mode, setMode] = useState<'compact' | 'detailed'>(viewMode ?? 'detailed');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  const grouped = useMemo(() => {
    const map = new Map<string, Incident[]>();
    for (const st of statuses) map.set(st.id, []);
    for (const inc of incidents) {
      const list = map.get(inc.statusId) ?? [];
      list.push(inc);
      map.set(inc.statusId, list);
    }
    return map;
  }, [incidents, statuses]);

  const handleDragStart = (event: DragStartEvent) => {
    const incident = incidents.find((i) => i.id === event.active.id);
    if (incident) setActiveIncident(incident);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveIncident(null);
    const { active, over } = event;
    if (!over) return;

    const incident = incidents.find((i) => i.id === active.id);
    if (!incident) return;

    let newStatusId: string;

    if (typeof over.id === 'string' && over.id.startsWith('column-')) {
      newStatusId = over.id.replace('column-', '');
    } else {
      const overIncident = incidents.find((i) => i.id === over.id);
      if (!overIncident) return;
      newStatusId = overIncident.statusId;
    }

    if (newStatusId === incident.statusId) return;
    onStatusChange(incident.id, newStatusId);
  };

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-1 rounded-lg border bg-muted/40 p-0.5">
          <button
            type="button"
            onClick={() => setMode('compact')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-all ${
              mode === 'compact'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Compacta
          </button>
          <button
            type="button"
            onClick={() => setMode('detailed')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-all ${
              mode === 'detailed'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Detallada
          </button>
        </div>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4">
        {statuses.map((st, i) => {
          const items = grouped.get(st.id) ?? [];
          return (
            <div
              key={st.id}
              className={`min-w-[286px] max-w-[320px] shrink-0 rounded-xl border border-t-[3px] bg-muted/20 shadow-sm ${COLUMN_COLORS[i % COLUMN_COLORS.length]}`}
            >
              <div className="flex items-center justify-between px-3 pt-3 pb-1.5">
                <h3 className="text-sm font-semibold tracking-tight">{st.name}</h3>
                <Badge variant="secondary" className="text-[11px] h-5 min-w-5 px-1.5 rounded-full">
                  {items.length}
                </Badge>
              </div>
              <ColumnDropZone statusId={st.id}>
                {items.length === 0 && (
                  <p className="py-8 text-center text-[11px] text-muted-foreground/60">
                    Sin incidencias
                  </p>
                )}
                {items.map((inc) => (
                  <KanbanCard
                    key={inc.id}
                    incident={inc}
                    priorityMap={priorityMap}
                    categoryMap={categoryMap}
                    mode={mode}
                    onSelect={onSelect}
                  />
                ))}
              </ColumnDropZone>
            </div>
          );
        })}
      </div>

      <DragOverlay>
        {activeIncident ? (
          <div className="w-[280px] rounded-lg border bg-card p-3 shadow-xl rotate-2">
            <p className="text-sm font-medium leading-tight line-clamp-2">{activeIncident.title}</p>
            <div className="mt-2 flex items-center gap-2">
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-medium ${
                  PRIORITY_COLORS[priorityMap[activeIncident.priorityId] ?? activeIncident.priorityId] ??
                  'bg-muted text-muted-foreground border-border'
                }`}
              >
                {priorityMap[activeIncident.priorityId] ?? activeIncident.priorityId}
              </span>
              {categoryMap && (
                <span className="inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] text-muted-foreground">
                  {categoryMap[activeIncident.categoryId] ?? activeIncident.categoryId}
                </span>
              )}
            </div>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
