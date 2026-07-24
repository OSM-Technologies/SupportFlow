import { useState, useRef } from 'react';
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
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ArrowLeft, Send, Paperclip } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import api from '@/lib/axios';
import { STATUS_LABELS, PRIORITY_LABELS, STATUS_COLORS, PRIORITY_COLORS } from '@/features/shared/constants';

export function IncidentDetailPage() {
  const { incidentId } = useParams({ from: '/app/incidents/$incidentId' });
  const navigate = useNavigate();
  const { data: incident, isLoading } = useIncident(incidentId);
  const updateStatus = useUpdateIncidentStatus();
  const addComment = useAddComment();
  const [comment, setComment] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      await api.post(`/incidents/${incidentId}/attachments`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Archivo subido correctamente');
    } catch {
      toast.error('Error al subir el archivo');
    } finally {
      setUploading(false);
    }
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
            <Badge variant="secondary" className={STATUS_COLORS[incident.status]}>
              {STATUS_LABELS[incident.status]}
            </Badge>
            <Badge variant="secondary" className={PRIORITY_COLORS[incident.priority]}>
              {PRIORITY_LABELS[incident.priority]}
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

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Archivos adjuntos</CardTitle>
            </CardHeader>
            <CardContent>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={handleFileUpload}
              />
              <Button
                variant="outline"
                className="w-full gap-2"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                <Paperclip className="size-4" />
                {uploading ? 'Subiendo...' : 'Adjuntar archivo'}
              </Button>
              <p className="mt-2 text-xs text-muted-foreground">
                Imágenes, PDFs, logs, documentos (max 10MB)
              </p>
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
                  <span>{STATUS_LABELS[incident.status] ?? incident.status}</span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PENDING">{STATUS_LABELS.PENDING}</SelectItem>
                  <SelectItem value="IN_PROGRESS">{STATUS_LABELS.IN_PROGRESS}</SelectItem>
                  <SelectItem value="RESOLVED">{STATUS_LABELS.RESOLVED}</SelectItem>
                  <SelectItem value="CLOSED">{STATUS_LABELS.CLOSED}</SelectItem>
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
