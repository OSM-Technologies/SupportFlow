# SupportFlow

Sistema de gestión de incidencias tecnológicas con roles (Admin, Técnico, Usuario).

## Stack

| Capa         | Tecnología                                        |
| ------------ | ------------------------------------------------- |
| Backend      | NestJS, GraphQL (Code First), Prisma ORM, MongoDB |
| Auth Service | NestJS, JWT (Access + Refresh), Passport, Redis   |
| Frontend     | React 19, Vite 8, TypeScript 6, shadcn/ui (Base UI), Tailwind CSS v4 |
| Estado       | TanStack Query, TanStack Router, TanStack Table   |
| Contenedores | Docker + Docker Compose                           |
| Cache/Sync   | Redis Pub/Sub                                     |

## Arquitectura

```
Superflow/
  api/                  # Business API (:3000) — incidencias, dashboard, reportes...
    src/
      infrastructure/   # Prisma, GraphQL, Config, Guards
      modules/
        incidents/      # CRUD de incidencias y comentarios (GraphQL + DataLoaders)
        dashboard/      # Métricas (GraphQL)
        reports/        # Reportes PDF (REST)
        auth-cache/     # Caché local de auth sincronizado vía Redis
        redis/          # Subscriber de eventos Redis
    prisma/
      schema.prisma     # Schema MongoDB (todos los modelos)
      seed.ts           # Datos de prueba

  api-auth/             # Auth Service (:3001) — autenticación y autorización
    src/
      modules/
        auth/           # Login, refresh, logout, profile (REST)
        users/          # CRUD de usuarios (GraphQL + REST)
        permissions/    # Roles, permisos, overrides (GraphQL)
        redis/          # Publisher de eventos Redis
    prisma/
      schema.prisma     # Solo modelos auth
      seed.ts           # Seed de usuarios, roles y permisos

  web/                  # Frontend React + Vite
    src/
      features/         # Feature-first: auth, dashboard, incidents, users, reports
      components/       # shadcn/ui y componentes compartidos
      lib/              # Axios (api + auth-api), Apollo Client, utils
      routes/           # TanStack Router con guards
      stores/           # Auth store (usa auth-api)
```

### Flujo de comunicación

```
Frontend (React)
  ├── authApi → Auth Service (:3001) — login, refresh, logout, /me
  └── api/apollo → Business API (:3000) — GraphQL (incidencias, etc.)

Auth Service (:3001)  ──Redis Pub/Sub──►  Business API (:3000)
  (publica eventos                       (recibe y actualiza caché local)
   cuando cambian datos de auth)
```

Ambos servicios comparten la misma base MongoDB (misma instancia, misma DB)
y las mismas claves JWT (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`).

## Requisitos

- Docker y Docker Compose
- Node.js 22+ (solo para desarrollo local sin Docker)

## Inicio rápido con Docker

### Desarrollo (hot-reload)

```bash
docker compose -f docker-compose.dev.yml up -d --build
docker compose -f docker-compose.dev.yml exec api npx tsx prisma/seed.ts       # seed business data
docker compose -f docker-compose.dev.yml exec auth-api npx tsx prisma/seed.ts  # seed auth data
```

- **Business API**: http://localhost:3000
- **Auth Service**: http://localhost:3001
- **GraphQL Playground**: http://localhost:3000/graphql
- **Auth GraphQL**: http://localhost:3001/graphql
- **Web**: http://localhost:5173
- **MongoDB**: localhost:27017
- **Redis**: localhost:6379

### Producción

```bash
JWT_ACCESS_SECRET=tu-secreto JWT_REFRESH_SECRET=otro-secreto \
  docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml exec api npx tsx prisma/seed.ts
docker compose -f docker-compose.prod.yml exec auth-api npx tsx prisma/seed.ts
```

- **Web + API**: http://localhost (nginx en puerto 80 con proxy a /api, /auth-api y /graphql)

## Desarrollo local sin Docker

### Business API

```bash
cd api
cp .env.example .env
npm install
npx prisma generate
npm run start:dev
```

### Auth Service

```bash
cd api-auth
cp .env.example .env
npm install
npx prisma generate
npm run start:dev
```

### Web

```bash
cd web
npm install
npm run dev
```

Asegurate de tener MongoDB y Redis corriendo localmente.

## Seed data

```bash
cd api      && npx tsx prisma/seed.ts       # incidencias, proyectos, catálogos
cd api-auth && npx tsx prisma/seed.ts       # usuarios, roles, permisos
```

### Credenciales de prueba

| Rol        | Email                       | Contraseña  |
| ---------- | --------------------------- | ----------- |
| Admin      | admin@supportflow.com       | Admin123.   |
| Técnico    | tecnico@supportflow.com     | Tech123.    |
| Usuario    | usuario@supportflow.com     | User123.    |

## API REST

### Auth Service (:3001)

```
POST /auth/login         # Iniciar sesión
POST /auth/refresh       # Refrescar token
POST /auth/logout        # Cerrar sesión
GET  /auth/me            # Perfil del usuario autenticado
GET  /users/:userId/avatar
POST /users/avatar       # Subir avatar (multipart)
```

### Business API (:3000)

```
GET  /reports/general/pdf
GET  /reports/user/:userId/pdf
GET  /reports/technician/:technicianId/pdf
```

Todas las rutas requieren JWT en `Authorization: Bearer <token>`.

## API GraphQL

### Business API (:3000/graphql)

```graphql
query {
  me { id name email role }
  incidents(page: 1, limit: 10) { items { id title status priority createdBy { name } } total }
  incident(id: "...") { id title description comments { content authorId } }
  myIncidents { id title status }
  technicians { id name }
  dashboardMetrics { totalIncidents byStatus { status count } byPriority { priority count } }
}
```

### Auth Service (:3001/graphql)

```graphql
query {
  users(page: 1, limit: 10) { items { id name email role } total }
  user(id: "...") { id name email role }
  roles { id name permissions { key description } }
  permissions { id key description category }
  userOverrides(userId: "...") { id effect permissionKey reason }
  myPermissions
}
```

## Variables de entorno

| Variable               | Descripción                     | Default                          |
| ---------------------- | ------------------------------- | -------------------------------- |
| DATABASE_URL           | URL de conexión MongoDB         | mongodb://localhost:27017/supportflow |
| REDIS_URL              | URL de conexión Redis           | redis://localhost:6379           |
| JWT_ACCESS_SECRET      | Secreto para access token       | (requerido en prod, compartido)  |
| JWT_REFRESH_SECRET     | Secreto para refresh token      | (requerido en prod, compartido)  |
| JWT_ACCESS_EXPIRATION  | Duración del access token       | 15m                              |
| JWT_REFRESH_EXPIRATION | Duración del refresh token      | 7d                               |
| PORT                   | Puerto del servidor             | 3000 (api) / 3001 (api-auth)     |
| VITE_API_URL           | URL de la Business API          | http://localhost:3000            |
| VITE_AUTH_API_URL      | URL del Auth Service            | http://localhost:3001            |

## Permisos

Cada query y mutation de GraphQL en la Business API requiere un permiso granular evaluado
contra el caché local sincronizado vía Redis. Los permisos se gestionan desde el Auth Service.

| Permiso                | Descripción                 | Admin | Técnico | Usuario |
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
| `dashboard:read`       | Ver dashboard y métricas    | ✅    | ✅      | ❌      |
| `reports:generate`     | Generar reportes PDF        | ✅    | ✅      | ❌      |
| `reports:read`         | Ver reportes                | ✅    | ✅      | ❌      |
| `settings:read`        | Ver configuración           | ✅    | ❌      | ❌      |
| `settings:update`      | Actualizar configuración    | ✅    | ❌      | ❌      |
| `catalogs:read`        | Ver catálogos               | ✅    | ✅      | ✅      |
| `catalogs:manage`      | Gestionar catálogos         | ✅    | ❌      | ❌      |
| `feedback:read`        | Ver feedback                | ✅    | ✅      | ✅      |
| `feedback:submit`      | Enviar feedback             | ✅    | ✅      | ✅      |

> **Nota**: Las operaciones personales (`me`, `myIncidents`, `changePassword`, `myNotifications`, `myPermissions`)
> no requieren permiso — solo autenticación JWT.
> Los permisos se pueden personalizar por usuario vía `PermissionOverride` (ALLOW/DENY temporal).
