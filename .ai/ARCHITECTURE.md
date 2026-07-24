# ARCHITECTURE.md — SupportFlow (Superflow)

## Monorepo Structure

```
Superflow/
├── api/          Backend (NestJS 11 CJS, GraphQL Code First, Prisma 6 + MongoDB)
├── web/          Frontend (React 19 ESM, Vite 8, TanStack Router/Query, shadcn/ui Base UI)
└── .ai/          Project knowledge files
```

## Technology Stack

| Layer       | Technology |
|-------------|-----------|
| Backend framework | NestJS 11 (CommonJS) |
| API protocol  | GraphQL (Code First) + REST (auth + reports) |
| GraphQL server | Apollo Server 5 via @nestjs/apollo |
| Database    | MongoDB 8 (replica set, via Prisma 6) |
| ORM         | Prisma 6 (locked, v7 has no MongoDB adapter) |
| Auth        | Passport JWT (REST endpoints only) |
| Frontend framework | React 19 + Vite 8 |
| Routing     | TanStack Router v1 (file-based, code-generated) |
| State/Server | TanStack Query v5 |
| UI          | shadcn/ui Base UI (NOT Radix) |
| Charts      | recharts 3 |
| Forms       | TanStack Form |
| Styling     | Tailwind CSS v4 |
| PDF         | jsPDF + jspdf-autotable (CJS require only) |

## Data Flow

```
Browser
    ↓
React (Vite dev server :5173 or Nginx :80 in prod)
    ↓
Axios (with auto token refresh interceptor)
    ↓
REST (/auth/*, /reports/*) or GraphQL (/graphql)
    ↓
NestJS (:3000)
    ├── AuthController (REST: login, refresh, logout, me)
    ├── ReportsController (REST: PDF generation)
    └── GraphQL Resolvers (users, incidents, dashboard)
        ↓
    Application Services
        ↓
    PrismaService → MongoDB
```

## Module Architecture (Backend)

```
api/src/
├── main.ts                         Bootstrap, CORS, ValidationPipe
├── app.module.ts                   Root module
├── infrastructure/
│   ├── config/config.module.ts     @Global ConfigModule (dotenv)
│   ├── prisma/prisma.service.ts    PrismaClient wrapper (connect/disconnect)
│   └── graphql/
│       ├── graphql.module.ts       Apollo Driver config, auto-generates schema.gql
│       ├── guards/
│       │   ├── gql-auth.guard.ts   JWT auth guard for GraphQL
│       │   └── roles.guard.ts      Role-based access guard
│       ├── decorators/
│       │   ├── current-user.decorator.ts  @CurrentUser() param decorator
│       │   └── roles.decorator.ts         @Roles('ADMIN', 'TECHNICIAN')
│       ├── filters/gql-error.filter.ts    GraphQL error formatter
│       ├── scalars/date.scalar.ts         Custom Date scalar
│       └── types/paginated.type.ts        PaginatedResponse<T>(classRef, suffix)
└── modules/
    ├── auth/
    │   ├── controllers/auth.controller.ts  REST: POST /auth/login|refresh|logout, GET /auth/me
    │   ├── services/auth.service.ts        Login, token generation, refresh token rotation
    │   ├── strategies/jwt.strategy.ts      Passport JWT strategy (validates user from DB)
    │   ├── dto/                            login.dto.ts, refresh-token.dto.ts
    │   └── types/auth.types.ts             JwtPayload, TokenResponse
    ├── users/
    │   ├── entities/user.entity.ts         GraphQL ObjectType
    │   ├── graphql/users.resolver.ts       Queries/Mutations, role-guarded
    │   ├── services/users.service.ts       CRUD, getTechnicians, getStats
    │   ├── dto/user.input.ts               CreateUserInput, UpdateUserInput
    │   ├── loaders/users.loader.ts         DataLoader for N+1 prevention
    │   ├── enums/user-role.enum.ts         ADMIN, TECHNICIAN, USER
    │   └── types/user-dto.type.ts          Internal UserDTO interface
    ├── incidents/
    │   ├── entities/incident.entity.ts     GraphQL ObjectType
    │   ├── entities/comment.entity.ts       GraphQL ObjectType
    │   ├── graphql/incidents.resolver.ts   CRUD + status/assign mutations + resolvers
    │   ├── services/incidents.service.ts   CRUD, filters, comments, stats
    │   ├── dto/incident.input.ts           Create/Update/Filter/Sort/Comment inputs
    │   ├── loaders/comments.loader.ts      DataLoader for comment batches
    │   ├── enums/incident.enums.ts         IncidentStatus, IncidentPriority
    │   └── types/comment-dto.type.ts       Internal CommentDTO interface
    ├── dashboard/
    │   ├── entities/dashboard.entity.ts    GraphQL ObjectType (metrics)
    │   ├── graphql/dashboard.resolver.ts   Single query: dashboardMetrics
    │   └── services/dashboard.service.ts   Aggregations, monthly stats, avg resolution
    └── reports/
        ├── controllers/reports.controller.ts  REST: GET /reports/{general|user|technician}/pdf
        └── services/reports.service.ts        Data aggregation for PDF reports
```

## Frontend Architecture

```
web/src/
├── main.tsx                    Entry point
├── App.tsx                     Provider tree: QueryClient → Auth → Router
├── index.css                   Tailwind + shadcn styles
├── routes/index.tsx            TanStack Router route tree definition
├── lib/
│   ├── axios.ts                Axios instance with JWT interceptor + auto-refresh
│   ├── graphql.ts              gqlRequest<T>() helper → POST /graphql via axios
│   ├── query-client.ts         TanStack Query client (5min stale, 1 retry)
│   └── utils.ts                cn() utility (clsx + tailwind-merge)
├── stores/
│   └── auth.tsx                AuthContext: user state, login/logout, localStorage
├── components/
│   ├── layout/app-layout.tsx   Sidebar + header + role-filtered nav
│   └── ui/                     shadcn/ui Base UI components (15 files)
├── features/
│   ├── shared/types.ts         Shared TypeScript interfaces
│   ├── auth/
│   │   ├── pages/login.page.tsx
│   │   └── types/auth.types.ts
│   ├── dashboard/
│   │   ├── api/dashboard.api.ts    useDashboardMetrics()
│   │   └── pages/dashboard.page.tsx
│   ├── incidents/
│   │   ├── api/incidents.api.ts    All incident hooks
│   │   ├── pages/incidents.page.tsx     List with table
│   │   └── pages/incident-detail.page.tsx Detail with comments
│   ├── reports/
│   │   └── pages/reports.page.tsx  PDF download cards
│   └── users/
│       ├── api/users.api.ts        All user hooks
│       └── pages/users.page.tsx    User management table
```

## Authentication Flow

1. User POSTs credentials to `POST /auth/login`
2. Backend validates, returns `{ accessToken, refreshToken, expiresIn }`
3. Frontend stores in localStorage; axios interceptor attaches `Authorization: Bearer <token>`
4. On 401, interceptor calls `POST /auth/refresh` with stored refresh token
5. On refresh failure, redirects to `/login`
6. GraphQL queries/mutations all go through same axios instance

## Authorization

- JWT payload: `{ sub: userId, email, role }`
- Roles: `ADMIN`, `TECHNICIAN`, `USER`
- GraphQL guard hierarchy:
  - `GqlAuthGuard` — applied at resolver class level (requires valid JWT)
  - `RolesGuard` + `@Roles(...)` — applied per query/mutation for role checks
- Frontend route guards check localStorage for accessToken and role

## Database Schema

4 MongoDB collections (via Prisma):
- `users` — id, email, password (bcrypt), name, role, isActive, timestamps
- `incidents` — title, description, category, priority, status, createdBy/assignedTo refs, soft-delete field
- `comments` — content, author ref, incident ref, timestamps
- `refresh_tokens` — token, expiresAt, user ref

## Key Constraints

- MongoDB must be a replica set (Prisma 6 requirement)
- Prisma version locked to 6 (v7 lacks MongoDB adapter)
- `api/` is CommonJS, `web/` is ESM — cannot mix module systems
- Auth endpoints are REST (not GraphQL)
- PDF generation uses CJS `require()` (jspdf ESM import is broken)
- Dev Docker mounts only `src/` for hot-reload; dep changes need `--build`
