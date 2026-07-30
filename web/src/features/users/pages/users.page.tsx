import { useState, useRef, type ChangeEvent } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  createColumnHelper,
  flexRender,
  type PaginationState,
} from '@tanstack/react-table';
import { useUsersQuery, useCreateUserMutation, useUpdateUserMutation, useChangePasswordMutation } from '@/features/users/api/users.api';
import { useQuery } from '@apollo/client/react';
import { authApolloClient } from '@/lib/auth-apollo';
import { gql } from '@apollo/client';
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
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Plus, Search, Pencil, Key, Shield, Upload } from 'lucide-react';
import { toast } from 'sonner';
import authApi from '@/lib/auth-api';
import { format } from 'date-fns';
import type { User } from '@/features/shared/types';
import { ROLE_LABELS, ROLE_COLORS } from '@/features/shared/constants';
import { UserOverridesDialog } from '@/features/users/components/user-overrides-dialog';

const columnHelper = createColumnHelper<User>();

export function UsersPage() {
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form, setForm] = useState<{ name: string; email: string; password: string; roleId: string; avatarStorageKey?: string }>({ name: '', email: '', password: '', roleId: '' });
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const avatarRef = useRef<HTMLInputElement>(null);

  const { data: usersData, loading: isLoading } = useUsersQuery(pagination.pageIndex + 1, pagination.pageSize, roleFilter !== 'all' ? roleFilter : undefined, search || undefined);
  const data = (usersData as { users?: { items: User[]; total: number; totalPages: number } })?.users;
  const [createUserMutate] = useCreateUserMutation();
  const [updateUserMutate] = useUpdateUserMutation();
  const [changePasswordMutate] = useChangePasswordMutation();
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [overrideUser, setOverrideUser] = useState<User | null>(null);
  const [passwordTarget, setPasswordTarget] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const { data: rolesData } = useQuery(gql`query { roles { id name description } }`, { fetchPolicy: 'cache-and-network', client: authApolloClient });
  const roles = (rolesData as { roles?: Array<{ id: string; name: string; description: string }> })?.roles ?? [];

  const columns = [
    columnHelper.display({
      id: 'avatar',
      header: '',
      cell: (info) => {
        const avatarKey = info.row.original.avatarStorageKey;
        const initials = info.row.original.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) ?? '?';
        const authApiUrl = import.meta.env.VITE_AUTH_API_URL ?? 'http://localhost:3001';
        return (
          <div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted">
            {avatarKey ? (
              <img src={`${authApiUrl}/users/${info.row.original.id}/avatar`}
                alt={info.row.original.name}
                className="size-full object-cover"
              />
            ) : (
              <span className="text-xs text-muted-foreground">{initials}</span>
            )}
          </div>
        );
      },
    }),
    columnHelper.accessor('name', { header: 'Nombre', cell: (info) => info.getValue() }),
    columnHelper.accessor('email', { header: 'Correo', cell: (info) => info.getValue() }),
    columnHelper.accessor('role', {
      header: 'Rol',
      cell: (info) => (
        <Badge variant="secondary" className={ROLE_COLORS[info.getValue()]}>
          {ROLE_LABELS[info.getValue()] ?? info.getValue()}
        </Badge>
      ),
    }),
    columnHelper.accessor('isActive', {
      header: 'Activo',
      cell: (info) => (
        <Switch
          checked={info.getValue()}
          onCheckedChange={(checked) =>
            updateUserMutate({ variables: { id: info.row.original.id, input: { isActive: checked } } })
          }
        />
      ),
    }),
    columnHelper.accessor('createdAt', {
      header: 'Registro',
      cell: (info) => format(new Date(info.getValue()), 'dd/MM/yyyy'),
    }),
    columnHelper.display({
      id: 'actions',
      header: '',
      cell: (info) => (
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setEditingUser(info.row.original);
              setForm({ name: info.row.original.name, email: info.row.original.email, password: '', roleId: info.row.original.roleId, avatarStorageKey: info.row.original.avatarStorageKey ?? '' });
              setAvatarPreview(null);
              setAvatarFile(null);
              setDialogOpen(true);
            }}
          >
            <Pencil className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setPasswordTarget(info.row.original);
              setNewPassword('');
              setPasswordDialogOpen(true);
            }}
          >
            <Key className="size-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setOverrideUser(info.row.original)}>
            <Shield className="size-4" />
          </Button>
        </div>
      ),
    }),
  ];

  const table = useReactTable({
    data: data?.items ?? [],
    columns,
    pageCount: data?.totalPages ?? 0,
    state: { pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
  });

  const validatePassword = (pw: string): string | null => {
    if (pw.length < 8) return 'La contraseña debe tener al menos 8 caracteres';
    if (!/[A-Z]/.test(pw)) return 'Debe contener al menos una mayúscula';
    if (!/[a-z]/.test(pw)) return 'Debe contener al menos una minúscula';
    if (!/[0-9]/.test(pw)) return 'Debe contener al menos un número';
    if (!/[^A-Za-z0-9]/.test(pw)) return 'Debe contener al menos un caracter especial';
    return null;
  };

  const handleSave = async () => {
    if (editingUser) {
      const { password: _p, ...rest } = form;
      if (avatarFile) {
        const key = await uploadAvatar(avatarFile, editingUser.id);
        if (key) rest.avatarStorageKey = key;
      }
      await updateUserMutate({ variables: { id: editingUser.id, input: rest } });
    } else {
      const pwError = validatePassword(form.password);
      if (pwError) { toast.error(pwError); return; }
      const result = await createUserMutate({ variables: { input: { name: form.name, email: form.email, password: form.password, roleId: form.roleId } } });
      authApolloClient.refetchQueries({ include: ['Users'] });
      const newUserId = (result.data as { createUser?: { id: string } })?.createUser?.id;
      if (newUserId && avatarFile) {
        const key = await uploadAvatar(avatarFile, newUserId);
        if (key) {
          await updateUserMutate({ variables: { id: newUserId, input: { avatarStorageKey: key } } });
        }
      }
    }
    setDialogOpen(false); setEditingUser(null); setForm({ name: '', email: '', password: '', roleId: '' }); setAvatarPreview(null); setAvatarFile(null);
  };
  const handlePasswordChange = async () => {
    if (!passwordTarget || !newPassword) return;
    await changePasswordMutate({ variables: { id: passwordTarget.id, input: { newPassword } } });
    setPasswordDialogOpen(false); setPasswordTarget(null);
  };

  const openCreate = () => {
    setEditingUser(null);
    setForm({ name: '', email: '', password: '', roleId: '' });
    setAvatarPreview(null);
    setAvatarFile(null);
    setDialogOpen(true);
  };

  const handleAvatarSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Solo imagenes permitidas'); return; }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const uploadAvatar = async (file: File, userId: string): Promise<string | null> => {
    setAvatarUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('userId', userId);
      const res = await authApi.post('/users/avatar', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      const key = (res.data as { avatarStorageKey: string }).avatarStorageKey;
      return key;
    } catch {
      toast.error('Error al subir imagen de perfil');
      return null;
    } finally {
      setAvatarUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Usuarios</h1>
          <p className="text-muted-foreground">Administracion de usuarios del sistema</p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger>
              <Button type="button" className="gap-2" onClick={openCreate}>
                <Plus className="size-4" />
                Nuevo Usuario
              </Button>
            </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingUser ? 'Editar Usuario' : 'Crear Usuario'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nombre</Label>
                <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Correo</Label>
                <Input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              {!editingUser && (
                <div className="space-y-2">
                  <Label htmlFor="password">Contrasena</Label>
                  <Input id="password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="role">Rol</Label>
                <Select value={form.roleId} onValueChange={(v) => setForm({ ...form, roleId: v ?? '' })}>
                  <SelectTrigger><span>{roles?.find(r => r.id === form.roleId)?.name ?? 'Seleccionar rol...'}</span></SelectTrigger>
                  <SelectContent>{roles.map(r => (<SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>))}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Foto de perfil (opcional)</Label>
                <div className="flex items-center gap-4">
                  <div className="flex size-16 items-center justify-center overflow-hidden rounded-full bg-muted border">
                    {avatarPreview ? (
                      <img src={avatarPreview} alt="Avatar preview" className="size-full object-cover" />
                    ) : (
                      <Upload className="size-6 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1">
                    <input ref={avatarRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarSelect} />
                    <Button type="button" variant="outline" size="sm" disabled={avatarUploading}
                      onClick={() => avatarRef.current?.click()}>
                      {avatarUploading ? 'Subiendo...' : 'Seleccionar imagen'}
                    </Button>
                    <p className="mt-1 text-xs text-muted-foreground">Max 5 MB. JPG, PNG, GIF, WebP</p>
                  </div>
                </div>
              </div>
              <Button className="w-full" onClick={handleSave}>
                {editingUser ? 'Guardar Cambios' : 'Crear Usuario'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder="Buscar usuarios..."
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={roleFilter} onValueChange={(v) => setRoleFilter(v ?? 'all')}>
          <SelectTrigger className="w-40">
            {roleFilter !== 'all' ? (
              <span>{ROLE_LABELS[roleFilter] ?? roleFilter}</span>
            ) : (
              <SelectValue placeholder="Rol" />
            )}
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="ADMIN">{ROLE_LABELS.ADMIN}</SelectItem>
            <SelectItem value="TECHNICIAN">{ROLE_LABELS.TECHNICIAN}</SelectItem>
            <SelectItem value="USER">{ROLE_LABELS.USER}</SelectItem>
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
                      <TableHead key={header.id}>
                        {header.isPlaceholder ? null : header.column.columnDef.header as string}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                      No se encontraron usuarios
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
              Mostrando {data?.items.length ?? 0} de {data?.total ?? 0} usuarios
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

      <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cambiar Contrasena</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <p className="text-sm text-muted-foreground">
              Usuario: {passwordTarget?.name} ({passwordTarget?.email})
            </p>
            <div className="space-y-2">
              <Label htmlFor="newPassword">Nueva contrasena</Label>
              <Input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimo 6 caracteres"
              />
            </div>
            <Button className="w-full" onClick={handlePasswordChange} disabled={false}>
              Cambiar Contrasena
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      {overrideUser && <UserOverridesDialog user={overrideUser} open={!!overrideUser} onOpenChange={(v) => { if (!v) setOverrideUser(null); }} />}
    </div>
  );
}
