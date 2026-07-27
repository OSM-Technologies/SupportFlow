import { useState } from 'react';
import {
  useProjects,
  useUsersForSelect,
  useCreateProjectMutation,
  useUpdateProjectMutation,
  useRemoveProjectMutation,
  useAssignUserMutation,
  useRemoveUserFromProjectMutation,
} from '@/features/projects/api/projects.api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Plus, Pencil, Trash2, UserPlus, X } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ROLE_LABELS } from '@/features/shared/constants';

interface ProjectItem {
  id: string;
  name: string;
  description?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  users: Array<{
    userId: string;
    userName: string;
    userEmail: string;
    userRole: string;
  }>;
}

interface UserOption {
  id: string;
  name: string;
  email: string;
  role: string;
}

export function ProjectsPage() {
  const { data, loading } = useProjects();
  const [searchTerm, setSearchTerm] = useState('');
  
  const projects: ProjectItem[] = (data as { projects?: ProjectItem[] })?.projects ?? [];

  const filteredProjects = projects
    .filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Proyectos</h1>
          <p className="text-muted-foreground">Gestion de proyectos y asignacion de usuarios</p>
        </div>
        <CreateProjectDialog />
      </div>
      
      <div className="max-w-md">
        <Input 
          placeholder="Buscar proyecto por nombre..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map(() => (
            <Skeleton key={crypto.randomUUID()} className="h-32 w-full" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredProjects.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                {searchTerm ? 'No se encontraron proyectos.' : 'No hay proyectos. Cree uno para comenzar.'}
              </CardContent>
            </Card>
          ) : (
            filteredProjects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))
          )}
        </div>
      )}
    </div>
  );
}

function ProjectCard({ project }: { project: ProjectItem }) {
  const [editOpen, setEditOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [removeMutation] = useRemoveProjectMutation();
  const [assignMutation] = useAssignUserMutation();
  const [removeUserMutation] = useRemoveUserFromProjectMutation();
  const { data: usersData } = useUsersForSelect();
  const users: UserOption[] = (usersData as { users?: { items: UserOption[] } })?.users?.items ?? [];

  const handleRemove = async () => {
    try {
      await removeMutation({ variables: { id: project.id } });
      toast.success('Proyecto eliminado');
    } catch (e: unknown) {
      const msg = (e as { message?: string })?.message ?? 'Error al eliminar';
      toast.error(msg);
    }
  };

  const handleAssignUser = async () => {
    if (!selectedUserId) return;
    try {
      await assignMutation({
        variables: { projectId: project.id, userId: selectedUserId },
      });
      toast.success('Usuario asignado');
      setSelectedUserId('');
      setAssignOpen(false);
    } catch (e: unknown) {
      const msg = (e as { message?: string })?.message ?? 'Error al asignar';
      toast.error(msg);
    }
  };

  const handleRemoveUser = async (userId: string) => {
    try {
      await removeUserMutation({
        variables: { projectId: project.id, userId },
      });
      toast.success('Usuario removido');
    } catch (e: unknown) {
      const msg = (e as { message?: string })?.message ?? 'Error al remover';
      toast.error(msg);
    }
  };

  const availableUsers = users.filter(
    (u) => !project.users.some((pu) => pu.userId === u.id),
  );

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <CardTitle className="text-base">{project.name}</CardTitle>
            {!project.isActive && (
              <Badge variant="secondary" className="text-xs">
                Inactivo
              </Badge>
            )}
          </div>
          {project.description && (
            <p className="text-sm text-muted-foreground">{project.description}</p>
          )}
          <p className="text-xs text-muted-foreground">
            Creado {format(new Date(project.createdAt), 'dd/MM/yyyy')}
          </p>
        </div>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setSelectedUserId('');
              setAssignOpen(true);
            }}
          >
            <UserPlus className="size-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setEditOpen(true)}>
            <Pencil className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive"
            onClick={handleRemove}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <p className="mb-2 text-xs font-medium text-muted-foreground">
          Usuarios asignados ({project.users.length})
        </p>
        {project.users.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin usuarios asignados</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {project.users.map((u) => (
              <Badge
                key={u.userId}
                variant="secondary"
                className="flex items-center gap-1 pr-1"
              >
                {u.userName}
                <span className="text-[10px] text-muted-foreground">
                  ({ROLE_LABELS[u.userRole] ?? u.userRole})
                </span>
                <button
                  type="button"
                  className="ml-0.5 rounded-full p-0.5 hover:bg-muted-foreground/20"
                  onClick={() => handleRemoveUser(u.userId)}
                >
                  <X className="size-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}
      </CardContent>

      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Asignar usuario a {project.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label>Usuario</Label>
              <Select value={selectedUserId} onValueChange={(v) => setSelectedUserId(v ?? '')}>
                <SelectTrigger>
                  {selectedUserId ? (
                    <span>{availableUsers.find((u) => u.id === selectedUserId)?.name}</span>
                  ) : (
                    <SelectValue placeholder="Seleccionar usuario..." />
                  )}
                </SelectTrigger>
                <SelectContent>
                  {availableUsers.length === 0 ? (
                    <div className="px-2 py-4 text-sm text-muted-foreground text-center">
                      Todos los usuarios ya estan asignados
                    </div>
                  ) : (
                    availableUsers.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.name} ({u.email})
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <Button className="w-full" onClick={handleAssignUser} disabled={!selectedUserId}>
              Asignar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <EditProjectDialog
        project={project}
        open={editOpen}
        onOpenChange={setEditOpen}
      />
    </Card>
  );
}

function CreateProjectDialog() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });
  const [createMutation] = useCreateProjectMutation();

  const handleCreate = async () => {
    if (!form.name.trim()) return;
    try {
      await createMutation({
        variables: {
          input: { name: form.name.trim(), description: form.description.trim() || null },
        },
      });
      toast.success('Proyecto creado');
      setForm({ name: '', description: '' });
      setOpen(false);
    } catch (e: unknown) {
      const msg = (e as { message?: string })?.message ?? 'Error al crear';
      toast.error(msg);
    }
  };

  return (
    <>
      <Button type="button" className="gap-2" onClick={() => setOpen(true)}>
        <Plus className="size-4" />
        Nuevo Proyecto
      </Button>
      
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
        <DialogHeader>
          <DialogTitle>Crear Proyecto</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="projectName">Nombre *</Label>
            <Input
              id="projectName"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Nombre del proyecto"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="projectDesc">Descripcion</Label>
            <Input
              id="projectDesc"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Descripcion opcional"
            />
          </div>
          <Button className="w-full" onClick={handleCreate} disabled={!form.name.trim()}>
            Crear Proyecto
          </Button>
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
}

function EditProjectDialog({
  project,
  open,
  onOpenChange,
}: {
  project: ProjectItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [form, setForm] = useState({
    name: project.name,
    description: project.description ?? '',
    isActive: project.isActive,
  });
  const [updateMutation] = useUpdateProjectMutation();

  const handleSave = async () => {
    if (!form.name.trim()) return;
    try {
      await updateMutation({
        variables: {
          id: project.id,
          input: {
            name: form.name.trim(),
            description: form.description.trim() || null,
            isActive: form.isActive,
          },
        },
      });
      toast.success('Proyecto actualizado');
      onOpenChange(false);
    } catch (e: unknown) {
      const msg = (e as { message?: string })?.message ?? 'Error al actualizar';
      toast.error(msg);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar Proyecto</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="editProjectName">Nombre *</Label>
            <Input
              id="editProjectName"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="editProjectDesc">Descripcion</Label>
            <Input
              id="editProjectDesc"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="editProjectActive">Activo</Label>
            <Switch
              id="editProjectActive"
              checked={form.isActive}
              onCheckedChange={(v) => setForm({ ...form, isActive: v })}
            />
          </div>
          <Button className="w-full" onClick={handleSave} disabled={!form.name.trim()}>
            Guardar Cambios
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
