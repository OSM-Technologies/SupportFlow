# AGENTS.md

## Start & verify

```bash
# Dev (hot-reload)
docker compose -f docker-compose.dev.yml up -d --build
docker compose -f docker-compose.dev.yml exec api npx tsx prisma/seed.ts       # business data
docker compose -f docker-compose.dev.yml exec auth-api npx tsx prisma/seed.ts  # auth data

# Prod
JWT_ACCESS_SECRET=xxx JWT_REFRESH_SECRET=yyy docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml exec api npx tsx prisma/seed.ts
docker compose -f docker-compose.prod.yml exec auth-api npx tsx prisma/seed.ts
```

After dependency changes, dev containers need `--build` (deps are baked into images).

### URLs
- Business API: `http://localhost:3000`
- Auth Service: `http://localhost:3001`
- GraphQL (Business): `http://localhost:3000/graphql`
- GraphQL (Auth): `http://localhost:3001/graphql`
- Web: `http://localhost:5173`

## Project layout

```
api/         NestJS CJS (business logic, GraphQL Code First, Prisma 6 + MongoDB)
api-auth/    NestJS CJS (auth microservice, JWT, REST + GraphQL, Prisma 6 + MongoDB)
web/         React 19 ESM (Vite 8, TanStack Router/Query, shadcn/ui Base UI)
```

`api/` and `api-auth/` are **CommonJS** (no `"type":"module"`), `web/` is **ESM** (`"type":"module"`).

## Build & verify

```bash
cd api      && npx nest build          # must pass before commit
cd api-auth && npx nest build          # must pass before commit
cd web      && tsc -b && vite build    # must pass before commit
```

## Gotchas

### MongoDB must be a replica set
Prisma 6 requires MongoDB as a replica set for transactions (`upsert`, `create`).
The docker-compose files handle this via `--replSet rs0` + `mongo-init` container.
If running MongoDB locally without Docker, start it with `mongod --replSet rs0` and run `rs.initiate()`.

### Prisma version locked to 6
Prisma 7 was tried but has no MongoDB driver adapter yet. Do NOT upgrade.
Schema uses `url = env("DATABASE_URL")` directly (no `prisma.config.ts`).

### Shared JWT secrets
Both `api/` and `api-auth/` must have the **same** `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`.
`api/` validates tokens locally via `LocalJwtStrategy` (no DB call).

### Two GraphQL endpoints
- **Business API** (:3000/graphql): incidents, dashboard, reports, projects, catalogs, etc.
- **Auth Service** (:3001/graphql): users CRUD, roles, permissions, overrides.

Auth REST endpoints (login, refresh, logout, me) are only on the Auth Service (:3001).

### Two axios instances in frontend
- `@/lib/auth-api.ts` → Auth Service (`VITE_AUTH_API_URL`, default `:3001`)
- `@/lib/axios.ts` → Business API (`VITE_API_URL`, default `:3000`)
- `@/lib/apollo.ts` → Business API GraphQL
- Auto-refresh on 401 is routed through `authApi.post('/auth/refresh')`

### Redis
Both services connect to Redis. Auth Service **publishes** events when auth data changes.
Business API **subscribes** to keep its local cache synchronized.

### shadcn/ui uses Base UI, not Radix
Check before touching any UI component. The `base` field in `components.json` is `"base"`.
- `DropdownMenu`: items and labels **must** be wrapped in `<DropdownMenuGroup>` (Base UI requires `MenuGroupContext`).
- `DropdownMenuTrigger` renders a `<button>` — never put a `<div>` inside.

### GraphQL PaginatedResponse needs unique names
Use `PaginatedResponse(UserEntity, 'User')` and `PaginatedResponse(IncidentEntity, 'Incident')`.
The second argument must be unique per entity or the schema will have duplicate type names.

### Auth is REST, not GraphQL
`POST /auth/login`, `/auth/refresh`, `/auth/logout`, `GET /auth/me`.
All GraphQL queries/mutations require JWT in `Authorization: Bearer <token>` header.

### Web axios auto-handles tokens
`@/lib/auth-api` injects `accessToken` from localStorage and auto-refreshes on 401.
Business API axios (`@/lib/axios`) and Apollo use `authApi` for token refresh.
API URL comes from `import.meta.env.VITE_API_URL` (defaults to `http://localhost:3000`).

### PDF reports use CJS require
`jspdf` and `jspdf-autotable` only work with `require()` (ESM `import()` breaks the constructor).
The plugin must be applied via `autoTable(doc, options)` not `doc.autoTable(options)`.

### Charts use recharts
`recharts` is installed (shadcn chart wrapper is `@/components/ui/chart.tsx`).
Use hex colors in SVG props — CSS `hsl(var(--...))` does not resolve in SVG attributes.

### Dev Docker: src/ is a bind mount
Only `api/src/` and `web/src/` are mounted for hot-reload.
`api-auth/src/` is also mounted for hot-reload.
Changes to `package.json`, `prisma/`, `vite.config.ts` require `--build`.

### Route access control
Route guards check `localStorage` for `accessToken` (no server round-trip).
Role checks on `/users` route guard against `localStorage` user JSON.
`beforeLoad` returns `redirect()` from `@tanstack/react-router`.

### No .gitignore at root? Use the existing one
`.gitignore` excludes `node_modules`, `dist`, `.env`, `*.log`, `mongo-data`.

## Seed data

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@supportflow.com | Admin123. |
| Technician | tecnico@supportflow.com | Tech123. |
| User | usuario@supportflow.com | User123. |

## Key npm scripts

| Dir | Command | Purpose |
|-----|---------|---------|
| api | `npm run start:dev` | NestJS watch mode |
| api-auth | `npm run start:dev` | Auth service watch mode |
| api | `npm run seed` | Populate business data |
| api-auth | `npm run seed` | Populate auth data (users, roles, permissions) |
| api | `npx prisma generate` | Generate Prisma client (required after schema changes) |
| api-auth | `npx prisma generate` | Generate Prisma client (required after schema changes) |
| web | `npm run dev` | Vite dev server |
| web | `npm run build` | `tsc -b && vite build` |
