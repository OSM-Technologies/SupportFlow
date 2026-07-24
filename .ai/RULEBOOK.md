# RULEBOOK.md — SupportFlow (Superflow)

## Module System
- `api/` is **CommonJS** (no `"type":"module"`). Use `require()` for jspdf.
- `web/` is **ESM** (`"type":"module"`). Use `import/export`.

## Backend Rules

### Module Structure
- Each module follows NestJS convention: `module/`, `services/`, `graphql/` (or `controllers/`), `entities/`, `dto/`, `enums/`, `types/`, `loaders/`
- `infrastructure/` contains cross-cutting concerns (config, prisma, graphql setup)
- Module files register in `app.module.ts`

### Service Layer
- Database access goes through services, not directly in resolvers/controllers
- Use `PrismaService` (NOT raw `PrismaClient`)
- Map DB results to DTOs before returning (see `mapUser()` pattern)

### GraphQL
- Use Code First approach: `@ObjectType`, `@InputType`, `@Args`, `@Query`, `@Mutation`
- Paginate with `PaginatedResponse(Entity, 'UniqueName')` — second arg MUST be unique
- Use DataLoader for N+1 prevention on relation fields (`@ResolveField`)
- `@ResolveField` returns DTOs, not Entity objects

### Auth/Authorization
- Auth is REST, not GraphQL (`POST /auth/login|refresh|logout`, `GET /auth/me`)
- GraphQL resolvers: use `@UseGuards(GqlAuthGuard)` at class level
- Role checks: use `@UseGuards(RolesGuard)` + `@Roles('ADMIN', 'TECHNICIAN')` per method
- Get current user: `@CurrentUser() user: CurrentUserType`
- JWT payload: `{ sub: userId, email, role }`

### Validation
- Use `class-validator` decorators on DTOs and InputTypes
- Global `ValidationPipe` with `whitelist: true`, `forbidNonWhitelisted: true`
- Backend must validate all inputs independently (don't trust frontend)

### Error Handling
- Use NestJS exceptions: `NotFoundException`, `ForbiddenException`, `UnauthorizedException`, `ConflictException`
- GraphQL errors are formatted by `gql-error.filter.ts`
- Never leak internal details in error messages

### Password Handling
- Hash with `bcrypt.hash(password, 12)` — always salt factor 12
- Never return password in DTOs or entities

### Prisma
- Locked to v6 (do NOT upgrade)
- Schema uses `url = env("DATABASE_URL")` directly
- MongoDB requires replica set for transactions
- Run `npx prisma generate` after schema changes

## Frontend Rules

### Component Organization
- `@/components/ui/` — shadcn/base-ui components (do not modify without understanding Base UI)
- `@/components/layout/` — layout components
- `@/features/{domain}/pages/` — page components
- `@/features/{domain}/api/` — API hooks (TanStack Query)
- `@/features/{domain}/types/` — type definitions

### State Management
- Server state: TanStack Query (`useQuery`, `useMutation`)
- Auth state: React Context via `@/stores/auth`
- NEVER store tokens in state — use localStorage directly (route guards read localStorage)

### API Layer
- Use `gqlRequest<T>()` from `@/lib/graphql` for GraphQL
- Use `api` from `@/lib/axios` for REST endpoints
- axios interceptor auto-injects access tokens and handles 401 refresh
- API URL: `import.meta.env.VITE_API_URL` (defaults to `http://localhost:3000`)
- GraphQL queries/mutations should define typed query strings with all needed fields

### Routing
- Route tree defined in `@/routes/index.tsx`
- Route guards use `beforeLoad` with localStorage checks
- Redirect via `throw redirect({ to: '...' })`
- Navigation: `useNavigate()` with `{ to: '/path' }`

### shadcn/ui / Base UI
- `components.json` has `"base": "base"` — components use Base UI, NOT Radix
- `DropdownMenu`: items and labels MUST be wrapped in `<DropdownMenuGroup>`
- `DropdownMenuTrigger` renders a `<button>` — never nest a `<div>` inside
- Use `cn()` from `@/lib/utils` for conditional class merging

### Charts
- Use recharts with hex colors in SVG props
- CSS `hsl(var(--...))` does NOT resolve in SVG attributes

### TypeScript
- Shared types in `@/features/shared/types.ts`
- Frontend types mirror GraphQL schema but are manually maintained
- Use `strictNullChecks` equivalent discipline (conditionally handle null/undefined)

### Styling
- Tailwind CSS v4 utility classes
- Use semantic tokens: `bg-card`, `text-muted-foreground`, `bg-primary`, etc.

## General Rules

### Testing
- Backend: Jest with ts-jest (`npm test` from `api/`)
- Frontend: Playwright E2E (`npx playwright test` from `web/`)
- Test files: `*.spec.ts` pattern
- Every new feature or bugfix MUST have corresponding tests
- Run all tests before committing changes

### Build & Verify (before commit)
```bash
cd api  && npx nest build && npx jest --silent
cd web  && tsc -b && vite build && npx playwright test --reporter=dot
```

### No Arbitrary Refactoring
- Do not rewrite working code without concrete benefit
- Prefer existing patterns over introducing new ones
- Match existing naming, file organization, and code style
- Every change should be small, coherent, and verifiable

### Imports
- Backend: Use relative imports within `src/` (e.g., `../../../infrastructure/prisma/prisma.service`)
- Frontend: Use `@/` path alias for `src/` (e.g., `@/lib/axios`)

### Documentation
- `.ai/` directory contains project knowledge files
- Update `.ai/` files when conventions change or new patterns emerge
- Do NOT create arbitrary docs without basis in the actual codebase

### UX Rules
- All enum values displayed to users MUST use Spanish labels via shared constants
- All Select components MUST show the mapped label, never the raw enum value
- All mutations MUST provide user feedback via toast (sonner)
- Errors from API calls MUST be displayed to the user via toast, not silent failures
- Hard deletes are FORBIDDEN — use soft delete (isActive toggle or deletedAt)
- Admins CANNOT delete or deactivate themselves
- Deactivating a user MUST preserve their role (do not downgrade to USER)
- Password changes are handled via dedicated mutation, not via updateUser

### Auth Session Handling
- NEVER use `window.location.href` for redirects — use TanStack Router navigation
- Session expiry: axios interceptor cleans localStorage → emits event → App.tsx navigates via router
- Route guards check localStorage, not React state
- Auth endpoints (/auth/login, /auth/refresh, /auth/logout) are excluded from 401 interceptor

### Theme
- Dark mode is supported via Tailwind `dark:` prefix + class strategy
- All components must respect dark mode (use semantic tokens, not hardcoded colors)
- Theme toggle persists preference in localStorage
- Charts use hex colors that work in both light and dark modes

### Dashboard Design
- Use glassmorphism/cartoon aesthetic: backdrop-blur, rounded-2xl, subtle borders
- Cards should have hover effects (scale, shadow transitions)
- Charts should be compact and fit multiple per row
- Use vibrant but harmonious colors with good contrast in both themes
