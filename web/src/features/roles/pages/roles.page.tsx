import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Plus } from 'lucide-react';

const MOCK_ROLES = [
  { id: '1', name: 'ADMIN', description: 'Administrador del sistema', isSystem: true },
  { id: '2', name: 'TECHNICIAN', description: 'Técnico de soporte', isSystem: true },
  { id: '3', name: 'USER', description: 'Usuario regular', isSystem: true },
];

export function RolesPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Roles y Permisos</h1>
          <p className="text-muted-foreground">Gestión de roles del sistema</p>
        </div>
        <Button className="gap-2">
          <Plus className="size-4" />
          Nuevo Rol
        </Button>
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">Roles del sistema</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Descripción</TableHead>
                <TableHead>Tipo</TableHead>
              </TableRow>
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
    </div>
  );
}
