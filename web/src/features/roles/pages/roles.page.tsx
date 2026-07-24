import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus } from 'lucide-react';

const MOCK_ROLES = [
  { id: '1', name: 'ADMIN', description: 'Administrador del sistema', isSystem: true },
  { id: '2', name: 'TECHNICIAN', description: 'Técnico de soporte', isSystem: true },
  { id: '3', name: 'USER', description: 'Usuario regular', isSystem: true },
];

export function RolesPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Roles y Permisos</h1>
          <p className="text-muted-foreground">Gestión de roles del sistema</p>
        </div>
        <Button className="gap-2" onClick={() => { setForm({ name: '', description: '' }); setDialogOpen(true); }}>
          <Plus className="size-4" />
          Nuevo Rol
        </Button>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Roles del sistema</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow><TableHead>Nombre</TableHead><TableHead>Descripción</TableHead><TableHead>Tipo</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_ROLES.map((role) => (
                <TableRow key={role.id}>
                  <TableCell className="font-medium">{role.name}</TableCell>
                  <TableCell>{role.description}</TableCell>
                  <TableCell>{role.isSystem ? 'Sistema' : 'Personalizado'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Crear Nuevo Rol</DialogTitle></DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="roleName">Nombre</Label>
              <Input id="roleName" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="roleDesc">Descripción</Label>
              <Textarea id="roleDesc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <Button className="w-full" onClick={() => setDialogOpen(false)}>Crear Rol</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
