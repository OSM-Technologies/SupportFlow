# Tareas Pendientes — SupportFlow

## Estado actual (Fase 1 completada ✅)

- Todos los resolvers GraphQL ya tienen `@UseGuards(GqlAuthGuard, PermissionGuard)` + `@RequirePermission('permiso:key')`
- `/auth/me` ya devuelve `permissions: string[]` con los permisos efectivos del usuario
- El seed tiene 25 permisos y las asignaciones correctas por rol
- El `PermissionsModule` es `@Global()` y exporta `PermissionGuard`
- La query `myPermissions` existe en el resolver de permisos (sin guard, personal)
- **El build del API pasa correctamente**

---

## Fase 2: Frontend — Sidebar filtrado por permisos

### Qué hacer
El sidebar actualmente muestra TODOS los items porque `navigationConfig.filter(() => true)`.
Hay que filtrar según los permisos reales del usuario.

### Archivos a modificar

#### 1. `web/src/features/auth/types/auth.types.ts`
Agregar `permissions` al tipo `User`:

```typescript
export interface User {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'TECHNICIAN' | 'USER';
  roleId: string;
  isActive: boolean;
  avatarStorageKey?: string | null;
  createdAt: string;
  permissions: string[];  // ← AGREGAR
}
```

#### 2. `web/src/stores/auth.tsx`
No necesita cambios de código. El tipo `User` se importa de auth.types.ts y como `/auth/me` ya devuelve `permissions`, se almacenará automáticamente en el state y localStorage.

#### 3. `web/src/components/layout/app-layout.tsx`
Cambiar la línea 53 donde dice `navigationConfig.filter(() => true)`:

```typescript
// ANTES (línea 53):
const filtered = navigationConfig.filter(() => true);

// DESPUÉS:
const userPermissions = user?.permissions ?? [];
const filtered = navigationConfig.filter(
  (item) => !item.permission || userPermissions.includes(item.permission)
);
```

Nota: El `useMemo` de línea 52 tiene `[]` como deps, cambiar a `[user]`:
```typescript
// ANTES:
}, []);

// DESPUÉS:
}, [user]);
```

#### 4. `web/src/routes/index.tsx`
Reemplazar el guard hardcodeado de `/users` (líneas 62-68) con uno basado en permisos. Agregar guards similares a las rutas que necesitan permisos: `/roles` (`roles:read`), `/catalogs` (`catalogs:read`), `/reports` (`reports:read`), `/settings` (`settings:read`).

---

## Fase 3: Frontend — 3 vistas adicionales de incidencias

### Qué hacer
Actualmente `web/src/features/incidents/pages/incidents.page.tsx` solo tiene vista de tabla.
Agregar 3 tabs: **Timeline**, **Kanban**, **Gantt** (además de la tabla existente).

*(Ver la implementación previa en el historial si necesitas el código exacto de estos componentes, o genéralos usando Tailwind, Radix/Base UI y date-fns).*

---

## Fase 4: Backend — Nuevas métricas para el Dashboard

### Qué hacer
Actualizar el GraphQL y los servicios del backend para soportar los nuevos widgets visuales del dashboard (Deltas de métricas, Buckets de antigüedad de incidencias, y SLA/Satisfacción real).

### Archivos a modificar

#### 1. `api/src/modules/dashboard/entities/dashboard.entity.ts`
Agrega campos de deltas a las métricas y nuevas entidades para el aging:
```typescript
@ObjectType()
export class DashboardMetrics {
  @Field(() => Int)
  totalIncidents: number;

  @Field(() => Int, { nullable: true })
  totalIncidentsDelta?: number; // Para mostrar ↑↓ vs mes anterior

  // (conserva byStatus, byPriority, byCategory, byTechnician, byMonth, userStats)
  
  @Field(() => Float)
  resolutionRate: number;

  @Field(() => Float, { nullable: true })
  resolutionRateDelta?: number;

  @Field(() => Float)
  avgResolutionDays: number;

  @Field(() => [AgingBucket])
  agingBuckets: AgingBucket[]; // Para el gráfico de antigüedad
}

@ObjectType()
export class AgingBucket {
  @Field()
  label: string; // "< 1 día", "1-3 días", etc.
  @Field(() => Int)
  count: number;
}
```

#### 2. `api/src/modules/dashboard/services/dashboard.service.ts`
Implementa la lógica para calcular deltas (comparar count actual vs mes pasado) y los buckets de antigüedad (Aging):
- **Aging buckets**: Busca las incidencias no resueltas, calcula `differenceInDays(now, createdAt)`, y agrúpalas en "< 1 día", "1-3 días", "3-7 días", "7-15 días", "> 15 días".
- **Deltas**: Obtén el count del mes pasado y calcula la diferencia.

---

## Fase 5: Frontend — Dashboard renovado y basado en permisos

### Qué hacer
Reconstruir el Dashboard con métricas de alto impacto (Tier 1) y condicionar su renderizado basado en los permisos del usuario (`dashboard:read` y `incidents:read`).

### Cambios visuales (Nuevos Widgets)
1. **Cards con Deltas**: Usa `totalIncidentsDelta` para mostrar texto verde/rojo (e.g., `Total: 15 ↑3 vs mes pasado`).
2. **Donut de Estado (Reemplaza al Pie Chart)**: Usa un `PieChart` de Recharts con `innerRadius={60}` para hacerlo donut. Pon una leyenda clara a la derecha (Nombre, Count, %).
3. **Gauge de Satisfacción**: Reemplaza el Line Chart inútil con un Medidor Semicircular. Se puede hacer usando un `PieChart` de Recharts configurando `startAngle={180}` y `endAngle={0}`. Muestra el número promedio al centro (ej: "4.2 ★").
4. **Gráfico de Antigüedad (Aging)**: Un `BarChart` horizontal simple usando `agingBuckets` (ej: "< 1 día", "1-3 días", etc.).
5. **Feed de Actividad (Timeline mini)**: Consume la query de `recentActivity` del `FeedbackResolver` (o una query de eventos) para mostrar un log en vivo: "Carlos asignó Incidencia #5", "María comentó...".

### Archivos a modificar
#### `web/src/features/dashboard/pages/dashboard.page.tsx`
- **Importar useAuth**: `const { user } = useAuth();`
- **Extraer permisos**: `const hasDashboardRead = user?.permissions?.includes('dashboard:read'); const hasIncidentsRead = user?.permissions?.includes('incidents:read');`
- **Condicionar queries**: Aplica `skip: !hasDashboardRead` a las llamadas de apollo o reacciona devolviendo null temprano.
- **Renderizado condicional**:
  - Si `hasDashboardRead`, renderiza el nuevo layout (Cards con deltas en fila 1, Donut y Priority Bar en fila 2, Aging y Area Chart en fila 3, Feed de actividad al final).
  - Si `!hasDashboardRead && hasIncidentsRead`, muestra un botón simple "Ver Mis Incidencias" que lleve a `/incidents`.
  - Si no tiene ninguno, muestra un "Bienvenido a SupportFlow. No tienes permisos para ver el dashboard."

---

## Fase 6: Corrección de Bugs Críticos (Auto-refresh Token y Exceso de Privilegios)

### Qué hacer
1. **Auto Refresh Token en GraphQL:** El archivo `web/src/lib/apollo.ts` tiene un `errorLink` que detecta el 401, pero si hay refreshToken **no hace nada** para renovar el token y reintentar la operación (a diferencia de axios que sí lo intenta). Hay que implementar la lógica de refresh y reintento en Apollo usando la librería `@apollo/client/link/error` de forma asíncrona, o cambiar el HTTP link para que use la instancia de `api` de axios.
2. **Privilegios excesivos del Rol USER:** Actualmente el rol de usuario común (USER) tiene los permisos `incidents:read` y `catalogs:read` en el seed.
   - Quitarle `catalogs:read` (no deben ver el módulo de catálogos).
   - Quitarle `incidents:read` de `api/prisma/seed.ts`. Al quitárselo ya no podrán llamar a la query `incidents()` (que muestra TODAS las incidencias).
   - Asegurarse de que el frontend del usuario común utilice **únicamente** la query `myIncidents()` (que no tiene guard de permisos y trae solo las creadas por él). Deberás actualizar `web/src/features/incidents/pages/incidents.page.tsx` para que si el usuario **no tiene** `incidents:read`, consuma el query `myIncidents` en vez de `incidents`.
   - Modificar la mutation de `getIncident` (el detalle de incidencia) en el backend (`incidents.resolver.ts`) para validar que si el usuario **no tiene** `incidents:read`, el `createdById` de la incidencia solicitada **debe ser igual a su ID**.

### Archivos a modificar
- `web/src/lib/apollo.ts` (Implementar `promise` retry al renovar token con `/auth/refresh`).
- `api/prisma/seed.ts` (Quitar `incidents:read` y `catalogs:read` de `userPerms`).
- `api/src/modules/incidents/graphql/incidents.resolver.ts` (Validar propiedad en `getIncident` o quitar el guard y validar internamente).
- `web/src/features/incidents/pages/incidents.page.tsx` (Condicionar query `incidents` vs `myIncidents`).

---

## Fase 7: Mejoras Avanzadas en Incidencias (Filtros Notion y Kanban DnD)

### Qué hacer
Para darle una estética y usabilidad premium al apartado de incidencias, implementaremos dos funcionalidades clave:

1. **Filtros avanzados estilo Notion**:
   - Actualmente hay simples `Selects` para estado y prioridad.
   - Queremos reemplazarlos por **Faceted Filters** (filtros de facetas multi-selección) que usan un popover (como los de shadcn/ui) donde el usuario puede seleccionar múltiples estados a la vez (ej: Mostrar PENDIENTE y EN_PROGRESO).
   - Agregar filtros para: **Categoría**, **Asignado a** (buscar por técnico) y **Fecha de creación**.
   - Añadir soporte en GraphQL (`IncidentFilterInput`) para recibir arrays de IDs (`statusIds: [String!]`, etc.).

2. **Kanban con Drag & Drop interactivo**:
   - El componente de Kanban actual es puramente visual. Queremos que el usuario pueda arrastrar una tarjeta de incidencia de una columna a otra para cambiar su estado.
   - Instalar `@dnd-kit/core`, `@dnd-kit/sortable` y `@dnd-kit/utilities`.
   - Modificar `IncidentKanban` para que utilice el `DndContext` y en el evento `onDragEnd`, disparar la mutation `updateIncidentStatus` al backend.
   - Para un comportamiento 100% fluido, implementar actualizaciones optimistas en caché (Apollo Client cache).

### Archivos a modificar
- `api/src/modules/incidents/dto/incident.input.ts` (Actualizar inputs para aceptar arrays como `statusIds`, `priorityIds`).
- `api/src/modules/incidents/services/incidents.service.ts` (Modificar `findAll` para soportar búsqueda por múltiples IDs si vienen en array).
- `web/src/features/incidents/pages/incidents.page.tsx` (Implementar `Popover` con `Command` para filtros multi-select).
- `web/src/features/incidents/components/incident-kanban.tsx` (Añadir `DndContext`, estados optimistas y llamadas a la mutation `updateIncidentStatus`).

---

## Resumen de archivos a modificar (LLM Handoff)
- `web/src/features/auth/types/auth.types.ts`
- `web/src/components/layout/app-layout.tsx`
- `web/src/routes/index.tsx`
- `web/src/config/navigation.ts`
- `web/src/features/incidents/pages/incidents.page.tsx` (y sus 3 componentes nuevos)
- `api/src/modules/dashboard/entities/dashboard.entity.ts`
- `api/src/modules/dashboard/services/dashboard.service.ts`
- `web/src/features/dashboard/pages/dashboard.page.tsx`
- `web/src/lib/apollo.ts`
- `api/prisma/seed.ts`
- `api/src/modules/incidents/graphql/incidents.resolver.ts`
- `api/src/modules/incidents/dto/incident.input.ts`
- `api/src/modules/incidents/services/incidents.service.ts`
- `web/src/features/incidents/components/incident-kanban.tsx`

**Verificación final:**
```bash
cd api && npx nest build
cd web && tsc -b && vite build
```

---

## Fase 8: Ideas a Futuro (Proyectos y SLAs)

Cuando el sistema esté estable y las fases anteriores se hayan completado, se recomienda escalar la aplicación añadiendo soporte para:

1. **Gestión de Proyectos (Issue Tracking Completo):**
   - Transforma SupportFlow de un simple Helpdesk a una herramienta robusta (tipo Jira/Linear).
   - Crear entidad `Project`. Las incidencias pertenecerán a un `projectId`.
   - Esto permitirá aislar clientes, departamentos (ej: TI, Recursos Humanos, Mantenimiento) o diferentes productos en un solo sistema.
   - En el frontend, añadir un selector global de proyecto que filtre todo el dashboard e incidencias.

2. **Gestión de Acuerdos de Nivel de Servicio (SLAs):**
   - Reglas automáticas con temporizadores. Por ejemplo: "Si la incidencia es Crítica, debe responderse en < 15 mins y resolverse en < 4 hrs".
   - Crear sistema de notificaciones/escalaciones automáticas cuando un SLA esté a punto de incumplirse o se incumpla.

3. **Sub-tareas y Relaciones (Linked Issues):**
   - Capacidad de crear incidencias hijas para dividir el trabajo.
   - Capacidad de marcar incidencias como "Relacionada con", "Duplicado de" o "Bloquea a".

---

## Fase 9: Bug del Selector de Período en el Dashboard
**Qué hacer:** Actualmente, el selector de período (ej: "Últimos 30 días", "Este Mes") en el frontend del Dashboard no está aplicando el filtro correctamente al llamar al backend, resultando en que siempre muestra datos globales o estáticos.
**Archivos a modificar:**
- `api/src/modules/dashboard/graphql/dashboard.resolver.ts` y `dashboard.service.ts`: Asegurarse de que acepten un argumento `period` o `startDate/endDate` y que apliquen el condicional `createdAt: { gte: startDate }` a las consultas de Prisma.
- `web/src/features/dashboard/pages/dashboard.page.tsx`: Enlazar el estado local del selector de fecha a la variable del query de Apollo (`useDashboardQuery({ variables: { period } })`).
