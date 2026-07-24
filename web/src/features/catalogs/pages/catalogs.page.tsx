import { useCategories, useStatuses, usePriorities, useTags } from '@/features/catalogs/api/catalogs.api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

export function CatalogsPage() {
  const { data: catData, loading: cl } = useCategories();
  const { data: stData, loading: sl } = useStatuses();
  const { data: prData, loading: pl } = usePriorities();
  const { data: tgData, loading: tl } = useTags();
  const categories = (catData as { catalogCategories?: Array<{ id: string; name: string; isActive: boolean; description?: string }> })?.catalogCategories;
  const statuses = (stData as { catalogStatuses?: Array<{ id: string; name: string }> })?.catalogStatuses;
  const priorities = (prData as { catalogPriorities?: Array<{ id: string; name: string; responseTimeTarget?: number }> })?.catalogPriorities;
  const tags = (tgData as { catalogTags?: Array<{ id: string; name: string; color?: string }> })?.catalogTags;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Catálogos</h1>
        <p className="text-muted-foreground">Categorías, prioridades, estados y etiquetas del sistema</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Categorías</CardTitle></CardHeader>
          <CardContent>
            {cl ? <Skeleton className="h-20" /> : (
              <div className="flex flex-wrap gap-2">
                {categories?.map((c) => (
                  <Badge key={c.id} variant={c.isActive ? 'secondary' : 'outline'} className="text-sm px-3 py-1">
                    {c.name}{!c.isActive ? ' (inactivo)' : ''}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Prioridades</CardTitle></CardHeader>
          <CardContent>
            {pl ? <Skeleton className="h-20" /> : (
              <div className="flex flex-col gap-1">
                {priorities?.map((p) => (
                  <span key={p.id} className="text-sm text-muted-foreground">{p.name}{p.responseTimeTarget ? ` — ${p.responseTimeTarget}min` : ''}</span>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Estados</CardTitle></CardHeader>
          <CardContent>
            {sl ? <Skeleton className="h-20" /> : (
              <div className="flex flex-col gap-1">
                {statuses?.map((s) => <span key={s.id} className="text-sm text-muted-foreground">{s.name}</span>)}
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Etiquetas</CardTitle></CardHeader>
          <CardContent>
            {tl ? <Skeleton className="h-20" /> : (
              <div className="flex flex-wrap gap-2">
                {tags?.map((t) => (
                  <Badge key={t.id} variant="outline" className="text-xs" style={t.color ? { borderColor: t.color, color: t.color } : {}}>{t.name}</Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
