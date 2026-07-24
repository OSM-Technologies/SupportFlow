# DEPENDENCY-MAP.md — SupportFlow (Superflow)

## Critical Dependency Chains

### Auth Chain
```
web/src/stores/auth.tsx
    ↓
web/src/lib/axios.ts (interceptor)
    ↓
POST /auth/login → api/src/modules/auth/controllers/auth.controller.ts
    ↓
api/src/modules/auth/services/auth.service.ts
    ↓
api/src/infrastructure/prisma/prisma.service.ts → MongoDB (users, refresh_tokens)
    ↓
api/src/modules/auth/strategies/jwt.strategy.ts (validates on subsequent requests)
```

### GraphQL Data Chain
```
web/src/features/*/api/*.api.ts (useQuery hooks)
    ↓
web/src/lib/graphql.ts (gqlRequest)
    ↓
web/src/lib/axios.ts (POST /graphql)
    ↓
NestJS GraphQL → Resolvers
    ↓
Services → PrismaService → MongoDB
    ↓
ResolveField → DataLoaders (batch loading)
```

### Incident Lifecycle
```
IncidentsResolver
    ├── createIncident → IncidentsService.create
    ├── updateIncident → IncidentsService.update (checks ownership for USER role)
    ├── updateIncidentStatus → IncidentsService.updateStatus (TECHNICIAN/ADMIN only)
    ├── assignIncident → IncidentsService.assign (TECHNICIAN/ADMIN only)
    ├── removeIncident → IncidentsService.remove (ADMIN only)
    ├── addComment → IncidentsService.addComment
    ├── createdBy (ResolveField) → UsersLoader
    ├── assignedTo (ResolveField) → UsersLoader
    └── comments (ResolveField) → CommentsLoader
```

### Dashboard Metrics Chain
```
DashboardResolver.getMetrics
    ↓
DashboardService.getMetrics
    ↓
PrismaService → MongoDB aggregations on incidents + users
```

### PDF Reports Chain
```
web/src/features/reports/pages/reports.page.tsx
    ↓
api (axios) → GET /reports/*/pdf
    ↓
ReportsController → ReportsService → PrismaService → MongoDB
    ↓
jsPDF + jspdf-autotable → PDF Buffer → Response
```

## Module Coupling

### High Coupling
- `IncidentsResolver` ↔ `UsersLoader` (resolves createdBy/assignedTo via DataLoader)
- `IncidentsResolver` ↔ `CommentsLoader` (resolves comments via DataLoader)
- `DashboardService` ↔ Prisma (direct aggregation queries, no shared service)
- `ReportsService` ↔ Prisma (direct queries, duplicates some dashboard logic)

### Medium Coupling
- All GraphQL modules → `GqlAuthGuard`, `RolesGuard`, `@CurrentUser()`
- All services → `PrismaService`
- Frontend pages → `gqlRequest` via `@/lib/graphql`
- Frontend ↔ `@/lib/axios` (all HTTP traffic)

### Shared Infrastructure (modify with caution)
- `PrismaService` — all data access depends on it
- `gql-error.filter.ts` — all GraphQL error formatting
- `paginated.type.ts` — used by users and incidents resolvers
- `@/lib/axios` — all frontend API calls pass through
- `@/lib/graphql` — all frontend GraphQL calls
- `@/stores/auth` — consumed by AppLayout, route guards, login page
- `@/features/shared/types.ts` — consumed by all feature APIs and pages

### Independent Modules
- Auth module is self-contained (REST, not GraphQL)
- Dashboard module depends only on PrismaService
- Reports module is independent REST (not GraphQL)
- Reports page (web) depends only on axios + auth store

## Frontend/Backend Contracts

### REST Endpoints
```
POST /auth/login          → { accessToken, refreshToken, expiresIn }
POST /auth/refresh        → { accessToken, refreshToken, expiresIn }
POST /auth/logout         → 204 (No Content)
GET  /auth/me             → { id, email, name, role, isActive, createdAt }
GET  /reports/general/pdf       → PDF
GET  /reports/user/:id/pdf       → PDF
GET  /reports/technician/:id/pdf → PDF
```

### GraphQL Schema (auto-generated in schema.gql)
All GraphQL queries/mutations are defined Code First via decorators. The schema.gql is the source of truth for the API contract.

### Type Safety Gap
- Frontend types in `@/features/shared/types.ts` are manually maintained
- No code generation from GraphQL schema to TypeScript types
- This is a risk for frontend/backend contract drift
