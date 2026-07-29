import { useState } from 'react';
import { useQuery, useMutation } from '@apollo/client/react';
import { gql } from '@apollo/client';
import { authApolloClient } from '@/lib/auth-apollo';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2 } from 'lucide-react';

const ROLES_QUERY = gql`query Roles { roles { id name description permissions { id key description category } } }`;
const PERMISSIONS_QUERY = gql`query Permissions { permissions { id key description category } }`;
const CREATE_ROLE = gql`mutation CreateRole($input: RoleInput!) { createRole(input: $input) { id name description permissions { id key } } }`;
const UPDATE_ROLE = gql`mutation UpdateRole($id: String!, $input: RoleInput!) { updateRole(id: $id, input: $input) { id name description permissions { id key } } }`;
const DELETE_ROLE = gql`mutation DeleteRole($id: String!) { deleteRole(id: $id) }`;

const categoryLabels: Record<string, string> = { incidents: 'Incidencias', users: 'Usuarios', roles: 'Roles', dashboard: 'Dashboard', reports: 'Reportes', settings: 'Configuración', general: 'General' };

export function RolesPage() {
  const { data: rolesData, loading } = useQuery(ROLES_QUERY, { client: authApolloClient });
  const { data: permsData } = useQuery(PERMISSIONS_QUERY, { client: authApolloClient });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', description: '' });
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);
  const [createRoleMutate] = useMutation(CREATE_ROLE, { client: authApolloClient, onCompleted: () => { authApolloClient.refetchQueries({ include: ['Roles'] }); toast.success('Rol creado'); setDialogOpen(false); }, onError: (e) => toast.error(e.message) });
  const [updateRoleMutate] = useMutation(UPDATE_ROLE, { client: authApolloClient, onCompleted: () => { authApolloClient.refetchQueries({ include: ['Roles'] }); toast.success('Rol actualizado'); setDialogOpen(false); }, onError: (e) => toast.error(e.message) });
  const [deleteRoleMutate] = useMutation(DELETE_ROLE, { client: authApolloClient, onCompleted: () => { authApolloClient.refetchQueries({ include: ['Roles'] }); toast.success('Rol eliminado'); }, onError: (e) => toast.error(e.message) });

  const roles = (rolesData as { roles?: Array<{ id: string; name: string; description: string; isSystem: boolean; permissions: Array<{ id: string; key: string; description: string; category: string }> }> })?.roles ?? [];
  const permissions = (permsData as { permissions?: Array<{ id: string; key: string; description: string; category: string }> })?.permissions ?? [];

  const groupedPerms: Record<string, Array<{ id: string; key: string; description: string }>> = {};
  for (const p of permissions) { const cat = p.category || 'general'; if (!groupedPerms[cat]) groupedPerms[cat] = []; groupedPerms[cat].push(p); }

  const openCreate = () => { setEditingRole(null); setForm({ name: '', description: '' }); setSelectedPerms([]); setDialogOpen(true); };
  const openEdit = (role: typeof roles[0]) => { setEditingRole(role.id); setForm({ name: role.name, description: role.description }); setSelectedPerms(role.permissions.map(p => p.id)); setDialogOpen(true); };

  const handleSave = async () => {
    if (!form.name) { toast.error('El nombre es requerido'); return; }
    if (editingRole) await updateRoleMutate({ variables: { id: editingRole, input: { name: form.name, description: form.description, permissionIds: selectedPerms } } });
    else await createRoleMutate({ variables: { input: { name: form.name, description: form.description, permissionIds: selectedPerms } } });
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Eliminar el rol "${name}"?`)) return;
    await deleteRoleMutate({ variables: { id } });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold">Roles y Permisos</h1><p className="text-muted-foreground">Gestión de roles del sistema</p></div>
        <Button className="gap-2" onClick={openCreate}><Plus className="size-4" />Nuevo Rol</Button>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Roles</CardTitle></CardHeader>
        <CardContent>
          {loading ? <Skeleton className="h-20" /> : (
            <Table><TableHeader><TableRow><TableHead>Nombre</TableHead><TableHead>Descripción</TableHead><TableHead>Permisos</TableHead><TableHead /></TableRow></TableHeader>
              <TableBody>
                {roles.map((r) => (
                  <TableRow key={r.id}><TableCell className="font-medium">{r.name}</TableCell><TableCell>{r.description}</TableCell><TableCell><div className="flex flex-wrap gap-1">{r.permissions.slice(0, 5).map(p => (<Badge key={p.id} variant="secondary" className="text-xs">{p.key}</Badge>))}{r.permissions.length > 5 && <Badge variant="outline" className="text-xs">+{r.permissions.length - 5}</Badge>}</div></TableCell>
                  <TableCell><div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(r)}><Pencil className="size-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(r.id, r.name)}><Trash2 className="size-4 text-red-500" /></Button>
                  </div></TableCell></TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editingRole ? 'Editar Rol' : 'Crear Nuevo Rol'}</DialogTitle></DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2"><Label htmlFor="rn">Nombre *</Label><Input id="rn" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="space-y-2"><Label htmlFor="rd">Descripción</Label><Textarea id="rd" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>

            <div className="space-y-3">
              <Label>Permisos</Label>
              {Object.entries(groupedPerms).map(([cat, perms]) => (
                <div key={cat} className="rounded-lg border p-3">
                  <p className="mb-2 text-sm font-medium">{categoryLabels[cat] ?? cat}</p>
                  <div className="space-y-1">{perms.map(p => (
                    <label key={p.id} className="flex items-center gap-2 cursor-pointer">
                      <Checkbox checked={selectedPerms.includes(p.id)} onCheckedChange={(c) => setSelectedPerms(c ? [...selectedPerms, p.id] : selectedPerms.filter(id => id !== p.id))} />
                      <span className="text-sm">{p.description}</span>
                      <span className="text-xs text-muted-foreground ml-auto">{p.key}</span>
                    </label>
                  ))}</div>
                </div>
              ))}
            </div>

            <Button className="w-full" onClick={handleSave}>{editingRole ? 'Guardar Cambios' : 'Crear Rol'}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
