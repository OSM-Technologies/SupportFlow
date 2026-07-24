# AGENT-LOG.md — SupportFlow (Superflow)

## 2026-07-23 — Initial Discovery & Setup
- Completed full repository inspection (42 backend files, 39 frontend files)
- Indexed project in codebase knowledge graph (1071 nodes, 2012 edges)
- Created `.ai/` directory with ARCHITECTURE.md, RULEBOOK.md, DEPENDENCY-MAP.md, GAP-INVENTORY.md, TASK-QUEUE.md, AGENT-LOG.md
- Identified 12 gaps across critical, high, medium, and low priorities
- Created task queue with 11 tasks prioritized

### Key findings:
- **No tests**: 0 test files across entire monorepo
- **Reports page broken**: User/technician selectors are hardcoded placeholders
- **Duplicate constants**: Label/color maps repeated across 3+ pages
- **Soft delete unused**: `deletedAt` field exists but no code uses it
- **Missing validation**: assignIncident doesn't validate technicianId
- **No GraphQL complexity limits**: Vulnerable to deep queries
- **Refresh token race condition**: Concurrent refresh requests break
- **Reports lack role checks**: Any authenticated user can download any report

## 2026-07-23 — Batch 1: High/Medium priority fixes

### TASK-001: Fix reports page (HIGH) — COMPLETED
- Created `web/src/features/reports/api/reports.api.ts` with `useTechniciansList()` and `useUsersList()` hooks
- Updated `ReportsPage` to load real data into selectors
- User report card now conditionally shown to ADMIN only
- Added loading skeletons for selector loading states

### TASK-002: Extract shared constants (HIGH) — COMPLETED
- Created `web/src/features/shared/constants.ts` with all label/color/role maps
- Updated `dashboard.page.tsx`, `incidents.page.tsx`, `incident-detail.page.tsx`, `users.page.tsx`, `app-layout.tsx` to import from shared constants
- Removed all inline duplicated label/color definitions

### TASK-003: Soft delete for incidents (MEDIUM) — COMPLETED
- Changed `IncidentsService.remove()` from hard delete to setting `deletedAt`
- Added `deletedAt: null` filter to all incident queries across:
  - `IncidentsService`: findAll, findById, findByIds, getStats, getStatsByTechnician, getStatsByMonth
  - `DashboardService`: getMetrics, getMonthlyStats, getAvgResolutionDays
  - `ReportsService`: getGeneralReport, getReportByUser, getReportByTechnician

### TASK-004: Technician validation for assignIncident (MEDIUM) — COMPLETED
- Added validation in `IncidentsService.assign()` to verify target user exists, is active, and has TECHNICIAN or ADMIN role
- Added `BadRequestException` import and `UserRole` enum import

### TASK-005: Role restrictions on reports (MEDIUM) — COMPLETED
- Added `requireRole()` helper to `ReportsController`
- General report: ADMIN + TECHNICIAN only
- User report: ADMIN only
- Technician report: ADMIN + TECHNICIAN only

### TASK-007: Prevent USER from changing assignedToId (MEDIUM) — COMPLETED
- Added check in `IncidentsService.update()` that prevents USER role from modifying `assignedToId`
- Throws `ForbiddenException('You cannot change assignment')`

### Build verification
- API build: PASS
- Web build: PASS (tsc + vite)
