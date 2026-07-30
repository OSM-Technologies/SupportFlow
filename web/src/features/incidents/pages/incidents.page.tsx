import { useState, useMemo, useRef } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useReactTable, getCoreRowModel, getFilteredRowModel, getSortedRowModel, createColumnHelper, flexRender, type SortingState, type PaginationState, type ColumnFiltersState } from '@tanstack/react-table';
import { useIncidentsQuery, useCreateIncidentMutation } from '@/features/incidents/api/incidents.api';
import { useCategories, usePriorities } from '@/features/catalogs/api/catalogs.api';
import { useQuery, useMutation, useApolloClient } from '@apollo/client/react';
import { gql } from '@apollo/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Search, ArrowUpDown, Eye, Paperclip, X, Table2, Clock, Columns3, GanttChart } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { IncidentTimeline } from '../components/incident-timeline';
import { IncidentKanban } from '../components/incident-kanban';
import { IncidentGantt } from '../components/incident-gantt';
import { FilterPopover } from '../components/filter-popover';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { useAuth } from '@/stores/auth';
import { useProjectContext } from '@/stores/project';
import api from '@/lib/axios';
import type { Incident } from '@/features/shared/types';

const columnHelper = createColumnHelper<Incident>();

export function IncidentsPage() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [priorityFilter, setPriorityFilter] = useState<string[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newIncident, setNewIncident] = useState({ title: '', description: '', categoryId: '', subcategoryId: '', priorityId: '' });
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [viewMode, setViewMode] = useState<'table' | 'timeline' | 'kanban' | 'gantt'>('table');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();
  const { selectedProjectId } = useProjectContext();
  const hasIncidentsRead = user?.permissions?.includes('incidents:read') ?? true;

  const filter = useMemo(() => { const f: Record<string, unknown> = {}; if (search) f.search = search; if (statusFilter.length > 0) f.statusIds = statusFilter; if (priorityFilter.length > 0) f.priorityIds = priorityFilter; if (categoryFilter.length > 0) f.categoryIds = categoryFilter; if (selectedProjectId) f.projectId = selectedProjectId; return f; }, [search, statusFilter, priorityFilter, categoryFilter, selectedProjectId]);
  const sort = useMemo(() => sorting.length > 0 ? { field: sorting[0].id, direction: sorting[0].desc ? 'desc' : 'asc' } : undefined, [sorting]);

  const { data: queryData, loading: incidentsLoading } = useIncidentsQuery(pagination.pageIndex + 1, pagination.pageSize, filter, sort, !hasIncidentsRead);
  const { data: myData, loading: myLoading } = useQuery(gql`query MyIncidents($page: Int!, $limit: Int!, $status: String) { myIncidents(page: $page, limit: $limit, status: $status) { id title description categoryId subcategoryId projectId priorityId statusId createdById assignedToId createdAt updatedAt createdBy { id name email role } assignedTo { id name email role } comments { id content authorId createdAt updatedAt } attachments { id originalName mimeType sizeBytes createdAt } } }`, {
    variables: { page: pagination.pageIndex + 1, limit: pagination.pageSize, status: statusFilter.length === 1 ? statusFilter[0] : null },
    skip: hasIncidentsRead || !user,
    fetchPolicy: 'cache-and-network',
  });
  const [createIncidentMutate, { loading: isCreating }] = useCreateIncidentMutation();
  const client = useApolloClient();
  const [updateStatusMutate] = useMutation(gql`mutation UpdateIncidentStatus($id: String!, $status: String!) { updateIncidentStatus(id: $id, status: $status) { id statusId updatedAt } }`);
  const effectiveLoading = incidentsLoading || myLoading;
  const { data: catData } = useCategories();
  const { data: prData } = usePriorities();
  const { data: stData } = useQuery(gql`query { catalogStatuses { id name } }`, { fetchPolicy: 'cache-and-network' });
  const categories = (catData as { catalogCategories?: Array<{ id: string; name: string }> })?.catalogCategories;
  const priorities = (prData as { catalogPriorities?: Array<{ id: string; name: string; color?: string }> })?.catalogPriorities;
  const statuses = (stData as { catalogStatuses?: Array<{ id: string; name: string }> })?.catalogStatuses;

  const statusMap = useMemo(() => { const m: Record<string, string> = {}; statuses?.forEach(s => { m[s.id] = s.name }); return m; }, [statuses]);
  const priorityMap = useMemo(() => { const m: Record<string, string> = {}; priorities?.forEach(p => { m[p.id] = p.name }); return m; }, [priorities]);
  const priorityColorMap = useMemo(() => { const m: Record<string, string> = {}; priorities?.forEach(p => { if (p.color) m[p.id] = p.color }); return m; }, [priorities]);
  const categoryMap = useMemo(() => { const m: Record<string, string> = {}; categories?.forEach(c => { m[c.id] = c.name }); return m; }, [categories]);

  const data = hasIncidentsRead
    ? (queryData as Record<string, unknown>)?.incidents as { items: Incident[]; total: number; totalPages: number } | undefined
    : (() => {
        const items = ((myData as Record<string, unknown>)?.myIncidents ?? []) as Incident[];
        return { items, total: items.length, totalPages: 1 };
      })();

  const columns = useMemo(() => [
    columnHelper.accessor('title', { header: 'Titulo', cell: (info) => (<button type="button" className="text-left font-medium text-primary hover:underline" onClick={() => navigate({ to: '/incidents/$incidentId', params: { incidentId: info.row.original.id } })}>{info.getValue()}</button>) }),
    columnHelper.accessor('statusId', { header: 'Estado', cell: (info) => (<Badge variant="secondary">{statusMap[info.getValue()] ?? info.getValue()}</Badge>) }),
    columnHelper.accessor('priorityId', { header: 'Prioridad', cell: (info) => {
      const color = priorityColorMap[info.getValue()];
      return <Badge variant="secondary" style={color ? { borderColor: color, color } : undefined}>{priorityMap[info.getValue()] ?? info.getValue()}</Badge>;
    } }),
    columnHelper.accessor('categoryId', { header: 'Categoria', cell: (info) => categoryMap[info.getValue()] ?? info.getValue() }),
    columnHelper.accessor('createdBy', { header: 'Creado por', cell: (info) => (info.getValue() as { name: string } | null)?.name ?? '—' }),
    columnHelper.accessor('assignedTo', { header: 'Asignado a', cell: (info) => (info.getValue() as { name: string } | null)?.name ?? 'Sin asignar' }),
    columnHelper.accessor('createdAt', { header: 'Fecha', cell: (info) => format(new Date(info.getValue() as string), 'dd/MM/yyyy') }),
    columnHelper.display({ id: 'actions', header: '', cell: (info) => (<Button variant="ghost" size="icon" onClick={() => navigate({ to: '/incidents/$incidentId', params: { incidentId: info.row.original.id } })}><Eye className="size-4" /></Button>) }),
  ], [navigate, statusMap, priorityMap, priorityColorMap, categoryMap]);

  const table = useReactTable({ data: data?.items ?? [], columns, pageCount: data?.totalPages ?? 0, state: { pagination, sorting, columnFilters }, onPaginationChange: setPagination, onSortingChange: setSorting, onColumnFiltersChange: setColumnFilters, getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getFilteredRowModel: getFilteredRowModel(), manualPagination: true, manualSorting: true, manualFiltering: true });

  const handleCreate = async () => {
    if (newIncident.title.length < 3 || newIncident.description.length < 10) { toast.error('Titulo (min 3) y Descripcion (min 10 caracteres) son requeridos'); return; }
    try {
      const result = await createIncidentMutate({ variables: { input: { title: newIncident.title, description: newIncident.description, categoryId: newIncident.categoryId || '', priorityId: newIncident.priorityId || '', subcategoryId: newIncident.subcategoryId || null, projectId: selectedProjectId ?? null } } });
      const incId = (result?.data as { createIncident?: { id: string } })?.createIncident?.id;
      if (incId && selectedFiles.length > 0) {
        for (const file of selectedFiles) {
          const fd = new FormData(); fd.append('file', file);
          await api.post(`/incidents/${incId}/attachments`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        }
      }
      setPagination({ pageIndex: 0, pageSize: 10 }); setDialogOpen(false);
      setNewIncident({ title: '', description: '', categoryId: '', subcategoryId: '', priorityId: '' });
      setSelectedFiles([]);
      toast.success(incId && selectedFiles.length > 0 ? `Incidencia creada con ${selectedFiles.length} archivos` : 'Incidencia creada');
    } catch { toast.error('Error al crear la incidencia'); }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) setSelectedFiles(prev => [...prev, ...Array.from(e.target.files!)]);
  };
  const removeFile = (idx: number) => setSelectedFiles(prev => prev.filter((_, i) => i !== idx));

  const handleIncidentSelect = (id: string) => {
    navigate({ to: '/incidents/$incidentId', params: { incidentId: id } });
  };

  const handleStatusChange = async (incidentId: string, newStatusId: string) => {
    const prev = data?.items ?? [];
    const optimisticItems = prev.map((inc: Incident) =>
      inc.id === incidentId ? { ...inc, statusId: newStatusId } : inc,
    );

    client.cache.modify({
      fields: {
        incidents(existing: any) {
          return { ...existing, items: optimisticItems };
        },
      },
    });

    try {
      await updateStatusMutate({ variables: { id: incidentId, status: newStatusId } });
      client.refetchQueries({ include: ['Incidents'] });
    } catch {
      client.refetchQueries({ include: ['Incidents'] });
      toast.error('Error al cambiar el estado');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold">Incidencias</h1><p className="text-muted-foreground">Gestion de incidencias del sistema</p></div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger><Button type="button" className="gap-2"><Plus className="size-4" />Nueva Incidencia</Button></DialogTrigger>
          <DialogContent className="max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Crear Nueva Incidencia</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2"><Label htmlFor="title">Titulo *</Label><Input id="title" value={newIncident.title} onChange={(e) => setNewIncident({ ...newIncident, title: e.target.value })} /></div>
              <div className="space-y-2"><Label htmlFor="desc">Descripcion *</Label><Textarea id="desc" value={newIncident.description} onChange={(e) => setNewIncident({ ...newIncident, description: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Categoria</Label>
                  <Select value={newIncident.categoryId || ''} onValueChange={(v) => setNewIncident({ ...newIncident, categoryId: v || '' })}>
                    <SelectTrigger>{newIncident.categoryId ? <span>{categories?.find(c => c.id === newIncident.categoryId)?.name ?? 'Seleccionar...'}</span> : <SelectValue placeholder="Seleccionar..." />}</SelectTrigger>
                    <SelectContent>{categories?.map(c => (<SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>))}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Prioridad</Label>
                  <Select value={newIncident.priorityId || ''} onValueChange={(v) => setNewIncident({ ...newIncident, priorityId: v || '' })}>
                    <SelectTrigger>{newIncident.priorityId ? <span>{priorityMap[newIncident.priorityId] ?? 'Seleccionar...'}</span> : <SelectValue placeholder="Seleccionar..." />}</SelectTrigger>
                    <SelectContent>{priorities?.map(p => (<SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>))}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Archivos adjuntos</Label>
                <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleFileSelect} />
                <Button type="button" variant="outline" className="w-full gap-2" onClick={() => fileInputRef.current?.click()}><Paperclip className="size-4" />Seleccionar archivos</Button>
                {selectedFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {selectedFiles.map((f, i) => (<Badge key={i} variant="secondary" className="gap-1 pr-1">{f.name}<button type="button" onClick={() => removeFile(i)}><X className="size-3" /></button></Badge>))}
                  </div>
                )}
              </div>
              <Button className="w-full" onClick={handleCreate} disabled={isCreating}>{isCreating ? 'Creando...' : 'Crear Incidencia'}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="relative flex-1 min-w-[200px]"><Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" /><Input placeholder="Buscar incidencias..." className="pl-8" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <FilterPopover
          label="Estado"
          options={statuses?.map((s: any) => ({ id: s.id, name: s.name })) ?? []}
          selected={statusFilter}
          onChange={setStatusFilter}
        />
        <FilterPopover
          label="Prioridad"
          options={priorities?.map((p: any) => ({ id: p.id, name: p.name })) ?? []}
          selected={priorityFilter}
          onChange={setPriorityFilter}
        />
        <FilterPopover
          label="Categoria"
          options={categories?.map((c: any) => ({ id: c.id, name: c.name })) ?? []}
          selected={categoryFilter}
          onChange={setCategoryFilter}
        />
      </div>

      <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as any)}>
        <TabsList>
          <TabsTrigger value="table" className="gap-1.5">
            <Table2 className="size-3.5" /> Tabla
          </TabsTrigger>
          <TabsTrigger value="timeline" className="gap-1.5">
            <Clock className="size-3.5" /> Timeline
          </TabsTrigger>
          <TabsTrigger value="kanban" className="gap-1.5">
            <Columns3 className="size-3.5" /> Kanban
          </TabsTrigger>
          <TabsTrigger value="gantt" className="gap-1.5">
            <GanttChart className="size-3.5" /> Gantt
          </TabsTrigger>
        </TabsList>

        {effectiveLoading ? (
          <div className="space-y-2 mt-4">
            {Array.from({ length: 5 }).map(() => (<Skeleton key={crypto.randomUUID()} className="h-12 w-full" />))}
          </div>
        ) : (
          <>
            <TabsContent value="table">
              <div className="rounded-md border"><Table><TableHeader>{table.getHeaderGroups().map(hg => (<TableRow key={hg.id}>{hg.headers.map(h => (<TableHead key={h.id} className={h.column.getCanSort() ? 'cursor-pointer select-none' : ''} onClick={h.column.getToggleSortingHandler()}><div className="flex items-center gap-1">{h.isPlaceholder ? null : h.column.columnDef.header as string}{h.column.getIsSorted() && <ArrowUpDown className="size-3" />}</div></TableHead>))}</TableRow>))}</TableHeader>
                <TableBody>{table.getRowModel().rows.length === 0 ? (<TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">No se encontraron incidencias</TableCell></TableRow>) : (table.getRowModel().rows.map(row => (<TableRow key={row.id}>{row.getVisibleCells().map(cell => (<TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>))}</TableRow>)))}</TableBody></Table></div>
            </TabsContent>
            <TabsContent value="timeline">
              <IncidentTimeline
                incidents={data?.items ?? []}
                statusMap={statusMap}
                priorityMap={priorityMap}
                onSelect={handleIncidentSelect}
              />
            </TabsContent>
            <TabsContent value="kanban">
              <IncidentKanban
                incidents={data?.items ?? []}
                statuses={statuses ?? []}
                priorityMap={priorityMap}
                categoryMap={categoryMap}
                onSelect={handleIncidentSelect}
                onStatusChange={handleStatusChange}
              />
            </TabsContent>
            <TabsContent value="gantt">
              <IncidentGantt
                incidents={data?.items ?? []}
                statusMap={statusMap}
                priorityMap={priorityMap}
                onSelect={handleIncidentSelect}
              />
            </TabsContent>
          </>
        )}
      </Tabs>

      {viewMode === 'table' && !effectiveLoading && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">Mostrando {data?.items.length ?? 0} de {data?.total ?? 0} resultados</p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>Anterior</Button>
            <span className="text-sm">Pagina {pagination.pageIndex + 1} de {data?.totalPages ?? 1}</span>
            <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>Siguiente</Button>
          </div>
        </div>
      )}
    </div>
  );
}
