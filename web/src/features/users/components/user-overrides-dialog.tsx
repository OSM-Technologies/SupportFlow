import { useState, useMemo } from 'react';
import { useQuery, useMutation, useApolloClient } from '@apollo/client/react';
import { gql } from '@apollo/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Shield, X } from 'lucide-react';
import { toast } from 'sonner';
import type { User } from '@/features/shared/types';

const OVERRIDES_QUERY = gql`query UserOverrides($userId: String!) { userOverrides(userId: $userId) { id effect reason startsAt expiresAt maxUses currentUses permissionKey } }`;
const PERMISSIONS_QUERY = gql`query { permissions { id key description category } }`;
const CREATE_OVERRIDE = gql`mutation CreateOverride($userId: String!, $input: OverrideInput!) { createOverride(userId: $userId, input: $input) { id effect permissionKey } }`;
const REMOVE_OVERRIDE = gql`mutation RemoveOverride($id: String!) { removeOverride(id: $id) }`;

export function UserOverridesDialog({ user, open, onOpenChange }: { user: User; open: boolean; onOpenChange: (v: boolean) => void }) {
  const client = useApolloClient();
  const { data: overridesData } = useQuery(OVERRIDES_QUERY, { variables: { userId: user.id }, skip: !open });
  const { data: permissionsData } = useQuery(PERMISSIONS_QUERY, { skip: !open });
  const [createOverride] = useMutation(CREATE_OVERRIDE);
  const [removeOverride] = useMutation(REMOVE_OVERRIDE);
  const [form, setForm] = useState({ permissionId: '', effect: 'ALLOW', reason: '', maxUses: '', startsAt: '', expiresAt: '' });

  const overrides = (overridesData as { userOverrides?: Array<{ id: string; effect: string; reason: string; startsAt?: string; expiresAt?: string; maxUses?: number; currentUses: number; permissionKey: string }> })?.userOverrides ?? [];
  const permissions = (permissionsData as { permissions?: Array<{ id: string; key: string; description: string; category: string }> })?.permissions ?? [];

  const availablePermissions = useMemo(() => {
    return permissions.filter(p => {
      for (const o of overrides) if (o.permissionKey === p.key) return false;
      return true;
    });
  }, [permissions, overrides]);

  const handleAdd = async () => {
    if (!form.permissionId) return;
    try {
      await createOverride({ variables: {
        userId: user.id,
        input: {
          permissionId: form.permissionId,
          effect: form.effect,
          reason: form.reason || undefined,
          maxUses: form.maxUses ? parseInt(form.maxUses) : undefined,
          startsAt: form.startsAt || undefined,
          expiresAt: form.expiresAt || undefined,
        },
      }});
      client.refetchQueries({ include: ['UserOverrides'] });
      setForm({ permissionId: '', effect: 'ALLOW', reason: '', maxUses: '', startsAt: '', expiresAt: '' });
      toast.success('Override agregado');
    } catch (e: any) { toast.error(e.message); }
  };

  const handleRemove = async (id: string) => {
    await removeOverride({ variables: { id } });
    client.refetchQueries({ include: ['UserOverrides'] });
    toast.success('Override removido');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Overrides — {user.name}</DialogTitle></DialogHeader>
        <div className="space-y-4 pt-4">
          {overrides.length > 0 && (
            <div className="space-y-2">
              <Label>Overrides actuales</Label>
              {overrides.map(o => (
                <div key={o.id} className="flex items-center justify-between rounded border p-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant={o.effect === 'DENY' ? 'destructive' : 'default'} className="text-xs">{o.effect}</Badge>
                      <span className="text-sm font-medium">{o.permissionKey}</span>
                    </div>
                    {o.reason && <p className="text-xs text-muted-foreground">{o.reason}</p>}
                    {o.maxUses && <p className="text-xs text-muted-foreground">Usos: {o.currentUses}/{o.maxUses}</p>}
                    {o.startsAt && <p className="text-xs text-muted-foreground">Desde: {new Date(o.startsAt).toLocaleDateString()}</p>}
                    {o.expiresAt && <p className="text-xs text-muted-foreground">Hasta: {new Date(o.expiresAt).toLocaleDateString()}</p>}
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => handleRemove(o.id)}><X className="size-4" /></Button>
                </div>
              ))}
            </div>
          )}
          <div className="space-y-2">
            <Label>Permiso</Label>
            <Select value={form.permissionId} onValueChange={(v) => setForm({ ...form, permissionId: v ?? '' })}>
              <SelectTrigger>
                {form.permissionId ? <span>{permissions.find(p => p.id === form.permissionId)?.key ?? form.permissionId}</span> : <SelectValue placeholder="Seleccionar permiso..." />}
              </SelectTrigger>
              <SelectContent>
                {availablePermissions.map(p => (<SelectItem key={p.id} value={p.id}>{p.key} — {p.description}</SelectItem>))}
                {availablePermissions.length === 0 && permissions.length > 0 && <div className="px-2 py-4 text-sm text-muted-foreground text-center">Todos los permisos tienen override asignado</div>}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Efecto</Label>
            <Select value={form.effect} onValueChange={(v) => setForm({ ...form, effect: v ?? 'ALLOW' })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="ALLOW">Permitir</SelectItem><SelectItem value="DENY">Denegar</SelectItem></SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Desde</Label>
              <Input type="date" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Hasta</Label>
              <Input type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Motivo (opcional)</Label>
            <Input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>Usos maximos (opcional)</Label>
            <Input type="number" value={form.maxUses} onChange={(e) => setForm({ ...form, maxUses: e.target.value })} />
          </div>
          <Button className="w-full gap-2" onClick={handleAdd} disabled={availablePermissions.length === 0}>
            <Shield className="size-4" />Agregar Override
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
