import { useState, useMemo } from 'react';
import { useNavigate } from '@tanstack/react-router';
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  createColumnHelper,
  flexRender,
  type SortingState,
  type PaginationState,
  type ColumnFiltersState,
} from '@tanstack/react-table';
import { useIncidentsQuery, useCreateIncidentMutation } from '@/features/incidents/api/incidents.api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { Plus, Search, ArrowUpDown, Eye } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import type { Incident } from '@/features/shared/types';
import { STATUS_LABELS, PRIORITY_LABELS, STATUS_COLORS, PRIORITY_COLORS } from '@/features/shared/constants';

const columnHelper = createColumnHelper<Incident>();

export function IncidentsPage() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newIncident, setNewIncident] = useState({ title: '', description: '', category: '', priority: 'MEDIUM' });

  const filter = useMemo<Record<string, unknown>>(() => {
    const f: Record<string, unknown> = {};
    if (search) f.search = search;
    if (statusFilter !== 'all') f.status = statusFilter;
    if (priorityFilter !== 'all') f.priority = priorityFilter;
    return f;
  }, [search, statusFilter, priorityFilter]);

  const sort = useMemo<Record<string, string> | undefined>(
    () => sorting.length > 0 ? { field: sorting[0].id, direction: sorting[0].desc ? 'desc' : 'asc' } : undefined,
    [sorting],
  );

  const { data: queryData, loading: isLoading } = useIncidentsQuery(pagination.pageIndex + 1, pagination.pageSize, filter, sort);
  const [createIncidentMutate, { loading: isCreating }] = useCreateIncidentMutation();

  const data = (queryData as Record<string, unknown>)?.incidents as { items: Incident[]; total: number; totalPages: number } | undefined;

  const columns = useMemo(
    () => [
      columnHelper.accessor('title', {
        header: 'Titulo',
        cell: (info) => (
          <button
            type="button"
            className="text-left font-medium text-primary hover:underline"
            onClick={() => navigate({ to: '/incidents/$incidentId', params: { incidentId: info.row.original.id } })}
          >
            {info.getValue()}
          </button>
        ),
      }),
      columnHelper.accessor('status', {
        header: 'Estado',
        cell: (info) => (
          <Badge variant="secondary" className={STATUS_COLORS[info.getValue()]}>
            {STATUS_LABELS[info.getValue()] ?? info.getValue()}
          </Badge>
        ),
      }),
      columnHelper.accessor('priority', {
        header: 'Prioridad',
        cell: (info) => (
          <Badge variant="secondary" className={PRIORITY_COLORS[info.getValue()]}>
            {PRIORITY_LABELS[info.getValue()] ?? info.getValue()}
          </Badge>
        ),
      }),
      columnHelper.accessor('category', {
        header: 'Categoria',
        cell: (info) => info.getValue(),
      }),
      columnHelper.accessor('createdBy', {
        header: 'Creado por',
        cell: (info) => info.getValue()?.name ?? '—',
      }),
      columnHelper.accessor('assignedTo', {
        header: 'Asignado a',
        cell: (info) => info.getValue()?.name ?? 'Sin asignar',
      }),
      columnHelper.accessor('createdAt', {
        header: 'Fecha',
        cell: (info) => format(new Date(info.getValue()), 'dd/MM/yyyy'),
      }),
      columnHelper.display({
        id: 'actions',
        header: '',
        cell: (info) => (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate({ to: '/incidents/$incidentId', params: { incidentId: info.row.original.id } })}
          >
            <Eye className="size-4" />
          </Button>
        ),
      }),
    ],
    [navigate],
  );

  const table = useReactTable({
    data: data?.items ?? [],
    columns,
    pageCount: data?.totalPages ?? 0,
    state: { pagination, sorting, columnFilters },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
  });

  const handleCreate = async () => {
    try {
      await createIncidentMutate({ variables: { input: newIncident } });
      setPagination({ pageIndex: 0, pageSize: 10 });
      setDialogOpen(false);
      setNewIncident({ title: '', description: '', category: '', priority: 'MEDIUM' });
      toast.success('Incidencia creada correctamente');
    } catch {
      toast.error('Error al crear la incidencia');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Incidencias</h1>
          <p className="text-muted-foreground">Gestion de incidencias del sistema</p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger>
              <Button type="button" className="gap-2">
                <Plus className="size-4" />
                Nueva Incidencia
              </Button>
            </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Crear Nueva Incidencia</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="title">Titulo</Label>
                <Input
                  id="title"
                  value={newIncident.title}
                  onChange={(e) => setNewIncident({ ...newIncident, title: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Descripcion</Label>
                <Textarea
                  id="description"
                  value={newIncident.description}
                  onChange={(e) => setNewIncident({ ...newIncident, description: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Categoria</Label>
                <Input
                  id="category"
                  value={newIncident.category}
                  onChange={(e) => setNewIncident({ ...newIncident, category: e.target.value })}
                  placeholder="Hardware, Software, Redes, etc."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="priority">Prioridad</Label>
                <Select
                  value={newIncident.priority}
                  onValueChange={(v) => setNewIncident({ ...newIncident, priority: v ?? 'MEDIUM' })}
                >
                  <SelectTrigger>
                    {newIncident.priority ? (
                      <span>{PRIORITY_LABELS[newIncident.priority] ?? newIncident.priority}</span>
                    ) : (
                      <SelectValue placeholder="Seleccionar..." />
                    )}
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LOW">{PRIORITY_LABELS.LOW}</SelectItem>
                    <SelectItem value="MEDIUM">{PRIORITY_LABELS.MEDIUM}</SelectItem>
                    <SelectItem value="HIGH">{PRIORITY_LABELS.HIGH}</SelectItem>
                    <SelectItem value="CRITICAL">{PRIORITY_LABELS.CRITICAL}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full" onClick={handleCreate} disabled={isCreating}>
                {isCreating ? 'Creando...' : 'Crear Incidencia'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder="Buscar incidencias..."
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v ?? 'all')}>
          <SelectTrigger className="w-40">
            {statusFilter !== 'all' ? (
              <span>{STATUS_LABELS[statusFilter] ?? statusFilter}</span>
            ) : (
              <SelectValue placeholder="Estado" />
            )}
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="PENDING">{STATUS_LABELS.PENDING}</SelectItem>
            <SelectItem value="IN_PROGRESS">{STATUS_LABELS.IN_PROGRESS}</SelectItem>
            <SelectItem value="RESOLVED">{STATUS_LABELS.RESOLVED}</SelectItem>
            <SelectItem value="CLOSED">{STATUS_LABELS.CLOSED}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={priorityFilter} onValueChange={(v) => setPriorityFilter(v ?? 'all')}>
          <SelectTrigger className="w-40">
            {priorityFilter !== 'all' ? (
              <span>{PRIORITY_LABELS[priorityFilter] ?? priorityFilter}</span>
            ) : (
              <SelectValue placeholder="Prioridad" />
            )}
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas</SelectItem>
            <SelectItem value="LOW">{PRIORITY_LABELS.LOW}</SelectItem>
            <SelectItem value="MEDIUM">{PRIORITY_LABELS.MEDIUM}</SelectItem>
            <SelectItem value="HIGH">{PRIORITY_LABELS.HIGH}</SelectItem>
            <SelectItem value="CRITICAL">{PRIORITY_LABELS.CRITICAL}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map(() => (
            <Skeleton key={crypto.randomUUID()} className="h-12 w-full" />
          ))}
        </div>
      ) : (
        <>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead
                        key={header.id}
                        className={header.column.getCanSort() ? 'cursor-pointer select-none' : ''}
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        <div className="flex items-center gap-1">
                          {header.isPlaceholder ? null : header.column.columnDef.header as string}
                          {header.column.getIsSorted() && <ArrowUpDown className="size-3" />}
                        </div>
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                      No se encontraron incidencias
                    </TableCell>
                  </TableRow>
                ) : (
                  table.getRowModel().rows.map((row) => (
                    <TableRow key={row.id}>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Mostrando {data?.items.length ?? 0} de {data?.total ?? 0} resultados
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                Anterior
              </Button>
              <span className="text-sm">
                Pagina {pagination.pageIndex + 1} de {data?.totalPages ?? 1}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                Siguiente
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
