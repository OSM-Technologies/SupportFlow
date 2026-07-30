import { useState, useMemo, useRef, useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import { gql } from '@apollo/client';
import { useParams, useNavigate } from '@tanstack/react-router';
import { useIncidentQuery, useUpdateStatusMutation, useAddCommentMutation, useIncidentEvents } from '@/features/incidents/api/incidents.api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { ArrowLeft, Send, Paperclip, Download, X } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { useMutation } from '@apollo/client/react';
import api from '@/lib/axios';
import type { Incident } from '@/features/shared/types';
import { StarRating } from '@/components/ui/star-rating';
interface EventInfo { id: string; type: string; actorId: string; metadata?: Record<string, unknown>; createdAt: string; }
interface AttachmentPreview { url: string; name: string; mimeType: string; }

import { useAuth } from '@/stores/auth';

export function IncidentDetailPage() {
  const { user } = useAuth();
  const { incidentId } = useParams({ from: '/app/incidents/$incidentId' });
  const navigate = useNavigate();
  const { data, loading: isLoading, refetch } = useIncidentQuery(incidentId);
  const [updateStatusMutate] = useUpdateStatusMutation();
  const [addCommentMutate, { loading: commentLoading }] = useAddCommentMutation();
  const { data: eventsData } = useIncidentEvents(incidentId);
  const [submitFeedback] = useMutation(gql`mutation SubmitFeedback($incidentId: String!, $rating: Int!, $comment: String) { submitFeedback(incidentId: $incidentId, rating: $rating, comment: $comment) { id rating } }`);
  const { data: fbData } = useQuery(gql`query IncidentFeedback($incidentId: String!) { incidentFeedback(incidentId: $incidentId) { id rating } }`, { variables: { incidentId }, skip: !incidentId, fetchPolicy: 'cache-and-network' });
  const feedback = (fbData as any)?.incidentFeedback;
  const [feedbackRating, setFeedbackRating] = useState(0);
  useEffect(() => { if (feedback?.length > 0) setFeedbackRating(feedback[0].rating); }, [feedback]);
  const [comment, setComment] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<AttachmentPreview | null>(null);

  const handleViewAttachment = async (attId: string, name: string, mimeType: string) => {
    const token = localStorage.getItem('accessToken');
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    try {
      const res = await fetch(`${apiUrl}/incidents/${incidentId}/attachments/${attId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) { toast.error('No se pudo abrir el archivo'); return; }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setPreview({ url, name, mimeType });
    } catch { toast.error('Error al abrir archivo'); }
  };

  const incident = (data as { incident?: Incident })?.incident;
  const events = (eventsData as { incidentEvents?: EventInfo[] })?.incidentEvents ?? [];

  const { data: stData } = useQuery(gql`query { catalogStatuses { id name } }`, { fetchPolicy: 'cache-and-network' });
  const { data: prData } = useQuery(gql`query { catalogPriorities { id name color } }`, { fetchPolicy: 'cache-and-network' });
  const { data: catData } = useQuery(gql`query { catalogCategories { id name } }`, { fetchPolicy: 'cache-and-network' });
  const statuses = (stData as { catalogStatuses?: Array<{ id: string; name: string }> })?.catalogStatuses ?? [];
  const priorities = (prData as { catalogPriorities?: Array<{ id: string; name: string; color?: string }> })?.catalogPriorities ?? [];
  const categories = (catData as { catalogCategories?: Array<{ id: string; name: string }> })?.catalogCategories ?? [];
  const statusMap = useMemo(() => { const m: Record<string, string> = {}; statuses.forEach(s => { m[s.id] = s.name }); return m; }, [statuses]);
  const priorityMap = useMemo(() => { const m: Record<string, string> = {}; priorities.forEach(p => { m[p.id] = p.name }); return m; }, [priorities]);
  const priorityColorMap = useMemo(() => { const m: Record<string, string> = {}; priorities.forEach(p => { if (p.color) m[p.id] = p.color }); return m; }, [priorities]);
  const categoryMap = useMemo(() => { const m: Record<string, string> = {}; categories.forEach(c => { m[c.id] = c.name }); return m; }, [categories]);

  if (isLoading) return <div className="space-y-6"><Skeleton className="h-8 w-64" /><Skeleton className="h-64 rounded-lg" /></div>;
  if (!incident) return null;

  const handleAddComment = async () => { if (!comment.trim()) return; await addCommentMutate({ variables: { input: { content: comment, incidentId } } }); setComment(''); };
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => { const file = e.target.files?.[0]; if (!file) return; setUploading(true); try { const fd = new FormData(); fd.append('file', file); await api.post(`/incidents/${incidentId}/attachments`, fd, { headers: { 'Content-Type': 'multipart/form-data' } }); toast.success('Archivo subido'); refetch(); } catch { toast.error('Error al subir archivo'); } finally { setUploading(false); } };

  const eventLabel: Record<string, string> = { CREATED: 'Creada', STATUS_CHANGED: 'Cambio de estado', ASSIGNED: 'Asignada', UNASSIGNED: 'Desasignada', COMMENT_ADDED: 'Comentario', RESOLVED: 'Resuelta', CLOSED: 'Cerrada', REOPENED: 'Reabierta', PRIORITY_CHANGED: 'Cambio de prioridad' };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate({ to: '/incidents' })}><ArrowLeft className="size-5" /></Button>
        <div className="flex-1"><h1 className="text-2xl font-bold">{incident.title}</h1>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge variant="secondary">{statusMap[incident.statusId] ?? incident.statusId}</Badge>
            <Badge variant="secondary" style={priorityColorMap[incident.priorityId] ? { borderColor: priorityColorMap[incident.priorityId], color: priorityColorMap[incident.priorityId] } : undefined}>{priorityMap[incident.priorityId] ?? incident.priorityId}</Badge>
            <Badge variant="outline">{categoryMap[incident.categoryId] ?? incident.categoryId}</Badge>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card><CardHeader><CardTitle className="text-lg">Descripcion</CardTitle></CardHeader><CardContent><p className="whitespace-pre-wrap text-muted-foreground">{incident.description}</p></CardContent></Card>

          {events.length > 0 && (
            <Card><CardHeader><CardTitle className="text-lg">Historial de eventos</CardTitle></CardHeader>
              <CardContent>
                <div className="max-h-80 overflow-y-auto space-y-4">
                  {events.map((ev) => (
                    <div key={ev.id} className="relative flex gap-3 pl-8">
                      <div className="absolute left-1.5 top-1.5 size-3 rounded-full border-2 border-primary bg-background" />
                      <div className="flex-1"><p className="text-sm font-medium">{eventLabel[ev.type] ?? ev.type}</p>
                        {ev.metadata && Object.keys(ev.metadata).length > 0 && (
                          <p className="text-xs text-muted-foreground">
                            {Object.entries(ev.metadata as Record<string, unknown>).map(([k, v]) => {
                              const resolved = statusMap[String(v)] ?? priorityMap[String(v)] ?? categoryMap[String(v)] ?? String(v);
                              return `${k}: ${resolved}`;
                            }).join(' → ')}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">{format(new Date(ev.createdAt), 'dd/MM/yyyy HH:mm')}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <Card><CardHeader><CardTitle className="text-lg">Comentarios</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {(!incident.comments || incident.comments.length === 0) && <p className="py-8 text-center text-sm text-muted-foreground">No hay comentarios</p>}
              {incident.comments?.map((c) => (
                <div key={c.id} className="flex gap-3"><Avatar className="size-8"><AvatarImage src={c.author?.id ? `${import.meta.env.VITE_AUTH_API_URL ?? 'http://localhost:3001'}/users/${c.author.id}/avatar` : undefined} alt={c.author?.name ?? ''} /><AvatarFallback className="text-xs">{c.author?.name ? c.author.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2) : 'U'}</AvatarFallback></Avatar>
                  <div className="flex-1"><div className="rounded-lg border p-3"><p className="text-sm">{c.content}</p></div><p className="mt-1 text-xs text-muted-foreground">{format(new Date(c.createdAt), 'dd/MM/yyyy HH:mm')}</p></div>
                </div>
              ))}
              <Separator />
              <div className="flex gap-3"><Input placeholder="Agregar un comentario..." value={comment} onChange={(e) => setComment(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddComment()} /><Button size="icon" onClick={handleAddComment} disabled={commentLoading}><Send className="size-4" /></Button></div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card><CardHeader><CardTitle className="text-lg">Estado</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <Select value={incident.statusId} onValueChange={(v) => { if (v && v !== incident.statusId) updateStatusMutate({ variables: { id: incidentId, status: v } }); }}>
                <SelectTrigger><span>{statusMap[incident.statusId] ?? incident.statusId}</span></SelectTrigger>
                <SelectContent>{statuses.map(s => (<SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>))}</SelectContent>
              </Select>
            </CardContent>
          </Card>

          <Card><CardHeader><CardTitle className="text-lg">Detalles</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div><span className="text-muted-foreground">Creado por:</span><p className="font-medium">{incident.createdBy?.name ?? '—'}</p></div>
              <div><span className="text-muted-foreground">Asignado a:</span><p className="font-medium">{incident.assignedTo?.name ?? 'Sin asignar'}</p></div>
              <div><span className="text-muted-foreground">Fecha de creacion:</span><p className="font-medium">{format(new Date(incident.createdAt), 'dd/MM/yyyy HH:mm')}</p></div>
              <div><span className="text-muted-foreground">Ultima actualizacion:</span><p className="font-medium">{format(new Date(incident.updatedAt), 'dd/MM/yyyy HH:mm')}</p></div>
            </CardContent>
          </Card>

          <Card><CardHeader><CardTitle className="text-lg">Archivos</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {incident.attachments && incident.attachments.length > 0 && (
                <div className="space-y-2">
                  {incident.attachments.map((att: { id: string; originalName: string; mimeType: string; sizeBytes: number; createdAt: string; storageKey: string }) => (
                    <div key={att.id} className="flex items-center justify-between rounded border p-2">
                      <div>
                        <p className="text-sm font-medium">{att.originalName}</p>
                        <p className="text-xs text-muted-foreground">
                          {att.mimeType} · {(att.sizeBytes / 1024).toFixed(1)} KB · {format(new Date(att.createdAt), 'dd/MM/yyyy HH:mm')}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="inline-flex h-8 items-center rounded-md px-3 text-xs font-medium text-primary hover:underline disabled:opacity-50"
                        onClick={() => handleViewAttachment(att.id, att.originalName, att.mimeType)}
                      >Ver</button>
                    </div>
                  ))}
                </div>
              )}
              <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileUpload} />
              <Button variant="outline" className="w-full gap-2" disabled={uploading} onClick={() => fileInputRef.current?.click()}><Paperclip className="size-4" />{uploading ? 'Subiendo...' : 'Adjuntar archivo'}</Button>
              <p className="text-xs text-muted-foreground">Imagenes, PDFs, logs (max 10MB)</p>
            </CardContent>
          </Card>

          {user?.role === 'USER' && (
            <Card><CardHeader><CardTitle className="text-lg">Satisfaccion</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">Califica la resolucion de esta incidencia</p>
                <StarRating rating={feedbackRating} onRate={async (r) => {
                  setFeedbackRating(r);
                  try {
                    await submitFeedback({ variables: { incidentId, rating: r } });
                    toast.success(`Calificacion ${r} de 5 registrada`);
                  } catch { toast.error('Error al guardar calificacion'); }
                }} />
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" role="dialog" aria-modal="true" onClick={() => setPreview(null)} onKeyDown={(e) => e.key === 'Escape' && setPreview(null)}>
          <div className="relative mx-4 max-h-[90vh] max-w-[90vw] overflow-auto rounded-lg bg-background p-1 shadow-xl" role="document" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b px-4 py-2">
              <span className="text-sm font-medium truncate">{preview.name}</span>
              <div className="flex gap-1">
                <a href={preview.url} download={preview.name}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-muted"
                  title="Descargar">
                  <Download className="size-4" />
                </a>
                <button type="button"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-muted"
                  onClick={() => setPreview(null)}>
                  <X className="size-4" />
                </button>
              </div>
            </div>
            <div className="flex items-center justify-center p-4">
              {preview.mimeType.startsWith('image/') ? (
                <img src={preview.url} alt={preview.name} className="max-h-[75vh] max-w-full object-contain" />
              ) : preview.mimeType === 'application/pdf' ? (
                <iframe src={preview.url} title={preview.name} className="h-[80vh] w-[85vw]" />
              ) : (
                <div className="flex flex-col items-center gap-4 py-12 text-muted-foreground">
                  <p className="text-sm">No se puede previsualizar este tipo de archivo</p>
                  <a href={preview.url} download={preview.name}
                    className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground hover:bg-primary/90">
                    <Download className="size-4" /> Descargar archivo
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
