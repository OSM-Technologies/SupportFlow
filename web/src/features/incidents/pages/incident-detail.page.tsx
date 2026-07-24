import { useState } from 'react';
import { useParams, useNavigate } from '@tanstack/react-router';
import { useIncident, useUpdateIncidentStatus, useAddComment } from '@/features/incidents/api/incidents.api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ArrowLeft, Send } from 'lucide-react';
import { format } from 'date-fns';

const statusLabels: Record<string, string> = {
  PENDING: 'Pendiente',
  IN_PROGRESS: 'En Progreso',
  RESOLVED: 'Resuelta',
  CLOSED: 'Cerrada',
};

const statusColors: Record<string, string> = {
  PENDING: 'bg-gray-100 text-gray-800',
  IN_PROGRESS: 'bg-blue-100 text-blue-800',
  RESOLVED: 'bg-green-100 text-green-800',
  CLOSED: 'bg-purple-100 text-purple-800',
};

const priorityColors: Record<string, string> = {
  LOW: 'bg-blue-100 text-blue-800',
  MEDIUM: 'bg-yellow-100 text-yellow-800',
  HIGH: 'bg-orange-100 text-orange-800',
  CRITICAL: 'bg-red-100 text-red-800',
};

const priorityLabels: Record<string, string> = {
  LOW: 'Baja',
  MEDIUM: 'Media',
  HIGH: 'Alta',
  CRITICAL: 'Critica',
};

export function IncidentDetailPage() {
  const { incidentId } = useParams({ from: '/app/incidents/$incidentId' });
  const navigate = useNavigate();
  const { data: incident, isLoading } = useIncident(incidentId);
  const updateStatus = useUpdateIncidentStatus();
  const addComment = useAddComment();
  const [comment, setComment] = useState('');

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
    );
  }

  if (!incident) return null;

  const initials = (name: string) =>
    name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

  const handleAddComment = async () => {
    if (!comment.trim()) return;
    await addComment.mutateAsync({ content: comment, incidentId });
    setComment('');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate({ to: '/incidents' })}>
          <ArrowLeft className="size-5" />
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{incident.title}</h1>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge variant="secondary" className={statusColors[incident.status]}>
              {statusLabels[incident.status]}
            </Badge>
            <Badge variant="secondary" className={priorityColors[incident.priority]}>
              {priorityLabels[incident.priority]}
            </Badge>
            <Badge variant="outline">{incident.category}</Badge>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Descripcion</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap text-muted-foreground">{incident.description}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Comentarios</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {(!incident.comments || incident.comments.length === 0) && (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No hay comentarios
                </p>
              )}
              {incident.comments?.map((c) => (
                <div key={c.id} className="flex gap-3">
                  <Avatar className="size-8">
                    <AvatarFallback className="text-xs">
                      {initials(c.authorId.slice(0, 2))}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="rounded-lg border p-3">
                      <p className="text-sm">{c.content}</p>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {format(new Date(c.createdAt), 'dd/MM/yyyy HH:mm')}
                    </p>
                  </div>
                </div>
              ))}

              <Separator />

              <div className="flex gap-3">
                <Input
                  placeholder="Agregar un comentario..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                />
                <Button size="icon" onClick={handleAddComment} disabled={addComment.isPending}>
                  <Send className="size-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Estado</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Select
                value={incident.status}
                onValueChange={(v) => v && updateStatus.mutate({ id: incidentId, status: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PENDING">Pendiente</SelectItem>
                  <SelectItem value="IN_PROGRESS">En Progreso</SelectItem>
                  <SelectItem value="RESOLVED">Resuelta</SelectItem>
                  <SelectItem value="CLOSED">Cerrada</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Detalles</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <span className="text-muted-foreground">Creado por:</span>
                <p className="font-medium">{incident.createdBy?.name ?? '—'}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Asignado a:</span>
                <p className="font-medium">{incident.assignedTo?.name ?? 'Sin asignar'}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Fecha de creacion:</span>
                <p className="font-medium">
                  {format(new Date(incident.createdAt), 'dd/MM/yyyy HH:mm')}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Ultima actualizacion:</span>
                <p className="font-medium">
                  {format(new Date(incident.updatedAt), 'dd/MM/yyyy HH:mm')}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
