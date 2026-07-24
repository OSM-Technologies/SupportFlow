# GAP-INVENTORY.md — SupportFlow (Superflow)

## Legend
- **CRITICAL**: Bugs, security issues, data corruption, broken auth
- **HIGH**: Architectural problems, significant duplication, missing validation, test gaps, fragile integrations
- **MEDIUM**: Maintainability, inconsistent patterns, missing abstractions, moderate tech debt
- **LOW**: Minor refactors, naming, small improvements

---

## GAP-001 — No automated tests exist (CRITICAL)
**Status**: PENDING
**Area**: api/, web/
**Description**: Zero test files across the entire monorepo. No unit tests, integration tests, or e2e tests.
**Risk**: Any change can break business logic with no automated detection.
**Validation**: `npm test` (api), `npm run build` (web)

## GAP-002 — Reports page non-functional (HIGH)
**Status**: RESOLVED — TASK-001
**Resolution**: Added `useTechniciansList()` and `useUsersList(adminOnly)` hooks. Selectors now load real data. User report card shown to ADMIN only.

## GAP-003 — Duplicate label/color maps across frontend (HIGH)
**Status**: RESOLVED — TASK-002
**Resolution**: Created `web/src/features/shared/constants.ts` with centralized STATUS_LABELS, PRIORITY_LABELS, ROLE_LABELS, STATUS_COLORS, PRIORITY_COLORS, ROLE_COLORS, CHART_COLORS. Updated all 5 pages to import from shared module.

## GAP-004 — Soft delete not implemented (MEDIUM)
**Status**: RESOLVED — TASK-003
**Resolution**: Changed remove() to set deletedAt instead of hard delete. Added `deletedAt: null` filter to all incident queries across IncidentsService, DashboardService, and ReportsService.

## GAP-005 — assignIncident lacks technician validation (MEDIUM)
**Status**: RESOLVED — TASK-004
**Resolution**: Added validation in assign() to verify target user exists, is active, and has TECHNICIAN or ADMIN role.

## GAP-006 — No GraphQL query complexity limits (MEDIUM)
**Status**: RESOLVED — TASK-006
**Resolution**: Added custom depth limit validator (max depth: 8) configured in GraphQLModule validationRules.

## GAP-007 — Refresh token race condition (MEDIUM)
**Status**: PENDING
**Area**: api/src/modules/auth/
**Description**: Concurrent refresh requests in multi-tab scenarios cause token invalidation. Implementing token family pattern would require schema changes.
**Risk**: User gets logged out unexpectedly in multi-tab scenarios.

## GAP-008 — Reports controller lacks authorization checks (MEDIUM)
**Status**: RESOLVED — TASK-005
**Resolution**: Added role-based checks: general report (ADMIN/TECHNICIAN), user report (ADMIN only), technician report (ADMIN/TECHNICIAN).

## GAP-009 — No pagination on technicians query (LOW)
**Status**: PENDING
**Area**: api/src/modules/users/
**Description**: The `technicians` query returns all technicians as a flat array.

## GAP-010 — User deletion cascade issues (LOW)
**Status**: RESOLVED — TASK-008
**Resolution**: Added check to prevent deletion if user has related incidents or comments, with descriptive error message.

## GAP-011 — No field-level authorization on incidents (LOW)
**Status**: RESOLVED — TASK-007
**Resolution**: Added check in update() to prevent USER role from modifying assignedToId.

## GAP-012 — console.log in bootstrap (LOW)
**Status**: RESOLVED — TASK-009
**Resolution**: Replaced with NestJS Logger.
