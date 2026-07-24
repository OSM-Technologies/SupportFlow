# E2E-LOOP-LOG.md

## Session: 2026-07-24

### Bug #1 — Incident creation without catalog validation
- **Flow**: Incident creation
- **Test**: incidents.e2e.spec.ts — "should create incident with categoryId and priorityId (no validation of existence)"
- **Failure**: Test confirmed that incidents could be created with non-existent `categoryId` or `priorityId` values
- **Root cause**: `IncidentsService.create()` did not validate that the provided `categoryId` and `priorityId` exist in the catalog tables
- **Production fix**: Added `findUnique` checks for `category` and `priority` before creating incident. Throws `BadRequestException` if either is not found.
- **Files changed**: `api/src/modules/incidents/services/incidents.service.ts`
- **Regression tests**: Updated 3 test files (incidents.e2e.spec.ts, incidents.service.spec.ts, incidents.resolver.integration.spec.ts) to include category/priority mocks
- **Validation**: All 109 tests pass across 11 suites
- **Status**: RESOLVED

### Test Coverage Added
| Domain | Tests | Suite |
|--------|-------|-------|
| Incidents lifecycle | 12 | incidents.e2e.spec.ts |
| Users CRUD | 10 | users.e2e.spec.ts |
| Permissions & roles | 12 | permissions.e2e.spec.ts |
| Catalogs CRUD | 13 | catalogs.e2e.spec.ts |
| **Total new E2E** | **47** | 4 new suites |
| **Overall tests** | **109** | 11 suites |

### Flows Tested
✅ Incident create/list/get/update/delete/add comment
✅ Incident filter by statusId/priorityId
✅ Incident sort by field
✅ Incident createdBy/assignedTo resolution via DataLoader
✅ Users create/update/delete/list
✅ Users self-deletion prevention
✅ Users self-deactivation prevention
✅ Users password change
✅ Users technicians list
✅ Permissions list
✅ Roles create/update/delete
✅ Role delete prevention (users with role)
✅ Permission overrides create/remove list
✅ User effective permissions
✅ Categories CRUD
✅ Category deactivation prevention (incidents using it)
✅ Priorities CRUD
✅ Statuses CRUD
✅ Tags CRUD

### Bug Patterns Detected
1. **Missing FK validation**: Catalog IDs are not validated on incident creation. Fixed.
2. **No PermissionGuard integration**: `PermissionGuard` exists in infrastructure but is not used in any resolver. RolesGuard is used instead.
