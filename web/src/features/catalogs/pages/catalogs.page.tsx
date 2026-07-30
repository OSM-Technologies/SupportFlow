import { useState } from 'react';
import { useCategories, useStatuses, usePriorities, useTags, useCategoryMutations, usePriorityMutations, useStatusMutations, useTagMutations } from '@/features/catalogs/api/catalogs.api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { Plus, Pencil } from 'lucide-react';
import { useAuth } from '@/stores/auth';

interface CatalogItem { id: string; name: string; description?: string | null; isActive?: boolean; order?: number; color?: string | null; responseTimeTarget?: number | null; }

function CatalogSection({ title, items, loading, onCreate, onUpdate, colorKey }: {
  title: string; items: CatalogItem[]; loading: boolean;
  onCreate: (name: string, desc?: string, color?: string) => Promise<void>;
  onUpdate: (id: string, data: Record<string, unknown>) => Promise<void>;
  colorKey?: string;
}) {
  const canManage = useAuth().user?.permissions?.includes('catalogs:manage') ?? false;
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', color: '' });
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleSave = async () => {
    if (!form.name) return;
    if (editingId) { await onUpdate(editingId, { name: form.name, description: form.description || null, ...(colorKey ? { [colorKey]: form.color || null } : {}) }); toast.success('Actualizado'); }
    else { await onCreate(form.name, form.description || undefined, form.color || undefined); toast.success('Creado'); }
    setOpen(false); setEditingId(null); setForm({ name: '', description: '', color: '' });
  };

  const openEdit = (item: CatalogItem) => { setEditingId(item.id); setForm({ name: item.name, description: item.description ?? '', color: item.color ?? '' }); setOpen(true); };
  const openCreate = () => { setEditingId(null); setForm({ name: '', description: '', color: '' }); setOpen(true); };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">{title}</CardTitle>
        {canManage && <Button size="sm" className="gap-1" onClick={openCreate}><Plus className="size-3" />Agregar</Button>}
        {!canManage && <span className="text-xs text-muted-foreground">Solo lectura</span>}
      </CardHeader>
      <CardContent>
        {loading ? <Skeleton className="h-20" /> : (
          <div className="space-y-2">
            {items.map((item) => (
              <div key={item.id} className="flex items-center justify-between rounded border p-2">
                <div>
                  <span className="text-sm font-medium">{item.name}</span>
                  {item.description && <span className="ml-2 text-xs text-muted-foreground">{item.description}</span>}
                  {colorKey && item.color && <Badge variant="outline" className="ml-2 text-xs" style={{ borderColor: item.color, color: item.color }}>{item.color}</Badge>}
                </div>
                <div className="flex items-center gap-2">
                  {canManage && <Switch checked={item.isActive !== false} onCheckedChange={(v) => onUpdate(item.id, { isActive: v })} />}
                  {canManage && <Button variant="ghost" size="icon" onClick={() => openEdit(item)}><Pencil className="size-3" /></Button>}
                </div>
              </div>
            ))}
          </div>
        )}
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogHeader><DialogTitle>{editingId ? 'Editar' : 'Crear'} {title}</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2"><Label>Nombre *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="space-y-2"><Label>Descripción</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              {colorKey && <div className="space-y-2"><Label>Color</Label><Input value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} placeholder="#ef4444" /></div>}
              <Button className="w-full" onClick={handleSave}>{editingId ? 'Guardar' : 'Crear'}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}

export function CatalogsPage() {
  const { data: catData, loading: cl } = useCategories();
  const { data: stData, loading: sl } = useStatuses();
  const { data: prData, loading: pl } = usePriorities();
  const { data: tgData, loading: tl } = useTags();
  const catMuts = useCategoryMutations();
  const prMuts = usePriorityMutations();
  const stMuts = useStatusMutations();
  const tgMuts = useTagMutations();

  const categories = (catData as { catalogCategories?: CatalogItem[] })?.catalogCategories ?? [];
  const statuses = (stData as { catalogStatuses?: CatalogItem[] })?.catalogStatuses ?? [];
  const priorities = (prData as { catalogPriorities?: CatalogItem[] })?.catalogPriorities ?? [];
  const tags = (tgData as { catalogTags?: CatalogItem[] })?.catalogTags ?? [];

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold">Catálogos</h1><p className="text-muted-foreground">Administrar categorías, prioridades, estados y etiquetas</p></div>
      <div className="grid gap-4 md:grid-cols-2">
        <CatalogSection title="Categorías" items={categories} loading={cl}
          onCreate={async (n, d) => { await catMuts.create[0]({ variables: { input: { name: n, description: d } } }); }}
          onUpdate={async (id, data) => { await catMuts.update[0]({ variables: { id, input: data } }); }}
        />
        <CatalogSection title="Prioridades" items={priorities} loading={pl} colorKey="color"
          onCreate={async (n, d, c) => { await prMuts.create[0]({ variables: { input: { name: n, description: d, color: c } } }); }}
          onUpdate={async (id, data) => { await prMuts.update[0]({ variables: { id, input: data } }); }}
        />
        <CatalogSection title="Estados" items={statuses} loading={sl}
          onCreate={async (n, d) => { await stMuts.create[0]({ variables: { input: { name: n, description: d } } }); }}
          onUpdate={async (id, data) => { await stMuts.update[0]({ variables: { id, input: data } }); }}
        />
        <CatalogSection title="Etiquetas" items={tags} loading={tl} colorKey="color"
          onCreate={async (n, d, c) => { await tgMuts.create[0]({ variables: { input: { name: n, description: d, color: c } } }); }}
          onUpdate={async (id, data) => { await tgMuts.update[0]({ variables: { id, input: data } }); }}
        />
      </div>
    </div>
  );
}
