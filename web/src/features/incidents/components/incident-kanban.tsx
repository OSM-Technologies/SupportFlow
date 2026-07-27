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
import { Badge } from '@/components/ui/badge';
import type { Incident } from '@/features/shared/types';

interface Props {
  incidents: Incident[];
  statuses: { id: string; name: string }[];
  priorityMap: Record<string, string>;
  onSelect: (id: string) => void;
  onStatusChange: (incidentId: string, newStatusId: string) => void;
}

const COLUMN_COLORS = [
  'border-t-blue-500', 'border-t-yellow-500', 'border-t-indigo-500',
  'border-t-orange-500', 'border-t-green-500', 'border-t-gray-500',
  'border-t-cyan-500', 'border-t-red-500', 'border-t-purple-500',
];

function KanbanCard({ incident, priorityMap, onSelect }: {
  incident: Incident;
  priorityMap: Record<string, string>;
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

  return (
    <button
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      type="button"
      className="w-full rounded-md border bg-card p-3 text-left shadow-sm transition hover:shadow-md hover:border-primary/50 cursor-grab active:cursor-grabbing"
      onClick={() => onSelect(incident.id)}
    >
      <p className="text-sm font-medium leading-tight line-clamp-2">{incident.title}</p>
      <div className="mt-2 flex items-center justify-between">
        <Badge variant="secondary" className="text-[10px]">
          {priorityMap[incident.priorityId] ?? incident.priorityId}
        </Badge>
        <span className="text-[10px] text-muted-foreground">
          {(incident.assignedTo as any)?.name ?? 'Sin asignar'}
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

export function IncidentKanban({ incidents, statuses, priorityMap, onSelect, onStatusChange }: Props) {
  const [activeIncident, setActiveIncident] = useState<Incident | null>(null);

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
              <ColumnDropZone statusId={st.id}>
                {items.length === 0 && (
                  <p className="py-8 text-center text-xs text-muted-foreground">Sin incidencias</p>
                )}
                {items.map((inc) => (
                  <KanbanCard
                    key={inc.id}
                    incident={inc}
                    priorityMap={priorityMap}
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
          <div className="w-[280px] rounded-md border bg-card p-3 shadow-lg rotate-2">
            <p className="text-sm font-medium leading-tight line-clamp-2">{activeIncident.title}</p>
            <div className="mt-2 flex items-center justify-between">
              <Badge variant="secondary" className="text-[10px]">
                {priorityMap[activeIncident.priorityId] ?? activeIncident.priorityId}
              </Badge>
              <span className="text-[10px] text-muted-foreground">
                {(activeIncident.assignedTo as any)?.name ?? 'Sin asignar'}
              </span>
            </div>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
