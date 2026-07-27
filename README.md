# SupportFlow

Sistema de gestion de incidencias tecnologicas con roles (Admin, Tecnico, Usuario).

## Stack

| Capa      | Tecnologia                                         |
| --------- | -------------------------------------------------- |
| Backend   | NestJS, GraphQL (Code First), Prisma ORM, MongoDB  |
| Frontend  | React 19, Vite 8, TypeScript 6, shadcn/ui, Tailwind CSS v4 |
| Auth      | JWT (Access + Refresh tokens), Passport             |
| Estado    | TanStack Query, TanStack Router, TanStack Table     |
| Contenedores | Docker + Docker Compose                         |

## Arquitectura

```
Superflow/
  api/                  # Backend NestJS
    src/
      infrastructure/   # Modulos compartidos (Prisma, GraphQL, Config, Guards, Scalars)
      modules/
        auth/           # Autenticacion REST (login, refresh, logout, me)
        users/          # CRUD de usuarios (GraphQL)
        incidents/      # CRUD de incidencias y comentarios (GraphQL + DataLoaders)
        dashboard/      # Metricas (GraphQL)
        reports/        # Reportes PDF (REST)
    prisma/
      schema.prisma     # Schema MongoDB
      seed.ts           # Datos de prueba
  web/                  # Frontend React + Vite
    src/
      features/         # Feature-first: auth, dashboard, incidents, users, reports
      components/       # Componentes compartidos y shadcn/ui
      lib/              # Axios, GraphQL client, utils
      routes/           # TanStack Router
      stores/           # Auth store
```

## Requisitos

- Docker y Docker Compose
- Node.js 22+ (solo para desarrollo local sin Docker)

## Inicio rapido con Docker

### Desarrollo (hot-reload)

```bash
docker compose -f docker-compose.dev.yml up -d --build
docker compose -f docker-compose.dev.yml exec api npx tsx prisma/seed.ts
```

- **API**: http://localhost:3000
- **GraphQL Playground**: http://localhost:3000/graphql
- **Web**: http://localhost:5173
- **MongoDB**: localhost:27017

### Produccion

```bash
JWT_ACCESS_SECRET=tu-secreto JWT_REFRESH_SECRET=otro-secreto \
  docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml exec api npx tsx prisma/seed.ts
```

- **Web + API**: http://localhost (nginx en puerto 80 con proxy a /api y /graphql)

## Desarrollo local sin Docker

### API

```bash
cd api
cp .env.example .env
npm install
npx prisma generate
npm run start:dev
npm run seed    # poblar base de datos
```

### Web

```bash
cd web
npm install
npm run dev
```

Abre http://localhost:5173

## Credenciales de prueba

| Rol        | Email                       | Contrasena  |
| ---------- | --------------------------- | ----------- |
| Admin      | admin@supportflow.com       | Admin123.   |
| Tecnico    | tecnico@supportflow.com     | Tech123.    |
| Usuario    | usuario@supportflow.com     | User123.    |

## API REST

```
POST /auth/login         # Iniciar sesion
POST /auth/refresh       # Refrescar token
POST /auth/logout        # Cerrar sesion
GET  /auth/me            # Perfil del usuario autenticado
GET  /reports/general/pdf
GET  /reports/user/:userId/pdf
GET  /reports/technician/:technicianId/pdf
```

Todas las rutas de reportes requieren JWT en `Authorization: Bearer <token>`.

## API GraphQL

```
POST /graphql            # Queries y Mutations (requiere JWT)
```

Queries principales:

```graphql
query {
  me { id name email role }
  users(page: 1, limit: 10) { items { id name email role } total }
  incidents(page: 1, limit: 10) { items { id title status priority createdBy { name } } total }
  incident(id: "...") { id title description comments { content authorId } }
  myIncidents { id title status }
  technicians { id name }
  dashboardMetrics { totalIncidents byStatus { status count } byPriority { priority count } }
}
```

Mutations:

```graphql
mutation {
  createIncident(input: { title: "...", description: "...", category: "..." }) { id }
  updateIncident(id: "...", input: { status: IN_PROGRESS }) { id }
  updateIncidentStatus(id: "...", status: RESOLVED) { id }
  assignIncident(id: "...", technicianId: "...") { id }
  addComment(input: { content: "...", incidentId: "..." }) { id }
  createUser(input: { email: "...", password: "...", name: "...", role: TECHNICIAN }) { id }
}
```

## Variables de entorno

Copiar `.env.example` a `.env` y ajustar:

| Variable               | Descripcion                     | Default                          |
| ---------------------- | ------------------------------- | -------------------------------- |
| DATABASE_URL           | URL de conexion MongoDB         | mongodb://localhost:27017/supportflow |
| JWT_ACCESS_SECRET      | Secreto para access token       | (requerido en prod)              |
| JWT_REFRESH_SECRET     | Secreto para refresh token      | (requerido en prod)              |
| JWT_ACCESS_EXPIRATION  | Duracion del access token       | 15m                              |
| JWT_REFRESH_EXPIRATION | Duracion del refresh token      | 7d                               |
| PORT                   | Puerto del servidor API         | 3000                             |
| VITE_API_URL           | URL de la API para el frontend  | http://localhost:3000            |

## Estados y prioridades

| Estado       | Prioridad |
| ------------ | --------- |
| PENDING      | LOW       |
| IN_PROGRESS  | MEDIUM    |
| RESOLVED     | HIGH      |
| CLOSED       | CRITICAL  |

## Permisos

Cada query y mutation de GraphQL requiere un permiso granular evaluado en tiempo real
contra la tabla `RolePermission` (y posibles `PermissionOverride` por usuario).

| Permiso                | Descripcion                 | Admin | Tecnico | Usuario |
| ---------------------- | --------------------------- | ----- | ------- | ------- |
| `incidents:create`     | Crear incidencias           | ✅    | ✅      | ✅      |
| `incidents:read`       | Ver incidencias             | ✅    | ✅      | ✅      |
| `incidents:update`     | Actualizar incidencias      | ✅    | ✅      | ✅      |
| `incidents:delete`     | Eliminar incidencias        | ✅    | ✅      | ❌      |
| `incidents:assign`     | Asignar incidencias         | ✅    | ✅      | ❌      |
| `incidents:change_status` | Cambiar estado           | ✅    | ✅      | ❌      |
| `incidents:resolve`    | Resolver incidencias        | ✅    | ✅      | ❌      |
| `incidents:reopen`     | Reabrir incidencias         | ✅    | ✅      | ❌      |
| `incidents:close`      | Cerrar incidencias          | ✅    | ✅      | ❌      |
| `incidents:comment`    | Comentar incidencias        | ✅    | ✅      | ✅      |
| `users:create`         | Crear usuarios              | ✅    | ❌      | ❌      |
| `users:read`           | Ver usuarios                | ✅    | ❌      | ❌      |
| `users:update`         | Actualizar usuarios         | ✅    | ❌      | ❌      |
| `users:delete`         | Eliminar usuarios           | ✅    | ❌      | ❌      |
| `roles:read`           | Ver roles y permisos        | ✅    | ❌      | ❌      |
| `roles:manage`         | Crear/editar/eliminar roles | ✅    | ❌      | ❌      |
| `dashboard:read`       | Ver dashboard y metricas    | ✅    | ✅      | ❌      |
| `reports:generate`     | Generar reportes PDF        | ✅    | ✅      | ❌      |
| `reports:read`         | Ver reportes                | ✅    | ✅      | ❌      |
| `settings:read`        | Ver configuracion           | ✅    | ❌      | ❌      |
| `settings:update`      | Actualizar configuracion    | ✅    | ❌      | ❌      |
| `catalogs:read`        | Ver catalogos               | ✅    | ✅      | ✅      |
| `catalogs:manage`      | Gestionar catalogos         | ✅    | ❌      | ❌      |
| `feedback:read`        | Ver feedback                | ✅    | ✅      | ✅      |
| `feedback:submit`      | Enviar feedback             | ✅    | ✅      | ✅      |

> **Nota**: Las operaciones personales (`me`, `myIncidents`, `changePassword`, `myNotifications`, `myPermissions`)
> no requieren permiso — solo autenticacion JWT.
> Los permisos se pueden personalizar por usuario via `PermissionOverride` (ALLOW/DENY temporal).
