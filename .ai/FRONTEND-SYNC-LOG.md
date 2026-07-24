# FRONTEND-SYNC-LOG.md

## Session: 2026-07-24

### Mismatch #1 — updateIncidentStatus uses deleted IncidentStatus enum
- **Feature**: Incident status update
- **Frontend behavior**: Mutation uses `$status: IncidentStatus!` GraphQL type
- **Backend behavior**: The `IncidentStatus` enum no longer exists in Prisma schema. Status should be passed as `String`.
- **Mismatch**: Both frontend mutation and backend resolver referenced deleted enum, causing schema generation to produce invalid types.
- **Root cause**: `IncidentStatus` enum was deleted from Prisma but resolvers still reference it.
- **Frontend changes**: Updated `UPDATE_STATUS` mutation to use `String!` instead of `IncidentStatus!`
- **Backend changes**: Updated `incidents.resolver.ts` to accept `String` instead of `IncidentStatus`
- **Validation**: API build ✅, web build ✅, 120 tests ✅

### Mismatch #2 — Dashboard Count types use old field names
- **Feature**: Dashboard metrics
- **Frontend behavior**: Types use `statusId`, `priorityId`, `categoryId`
- **Backend behavior**: GraphQL entities (`StatusCount`, `PriorityCount`, `CategoryCount`) still defined with `status`, `priority`, `category` fields
- **Mismatch**: Dashboard service returns `statusId`/`priorityId`/`categoryId` but GraphQL types expose `status`/`priority`/`category`
- **Root cause**: Dashboard entities not updated during schema migration
- **Backend changes**: Updated `dashboard.entity.ts` — `StatusCount.status→statusId`, `PriorityCount.priority→priorityId`, `CategoryCount.category→categoryId`
- **Validation**: API build ✅, 120 tests ✅

### Mismatch #3 — Dashboard resolution rate uses old enum values
- **Feature**: Dashboard resolution rate calculation
- **Frontend behavior**: Reads `resolutionRate` from API
- **Backend behavior**: Resolution rate looked for `statusId === 'RESOLVED'` — comparing ObjectId with old enum string. Always returned 0.
- **Mismatch**: Backend resolution rate was always 0 because it searched by old enum strings that don't match ObjectIds
- **Root cause**: Schema migration removed enums but resolution rate logic wasn't updated
- **Backend changes**: Updated `dashboard.service.ts` — resolution rate now looks up resolved/closed status IDs from the catalog table
- **Validation**: API build ✅, 120 tests ✅

## Current State
- 120 tests passing across 13 suites
- API build ✅ | Web build ✅
- 3 contract mismatches resolved
