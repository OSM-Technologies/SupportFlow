# TASK-QUEUE.md — SupportFlow (Superflow)

Tasks ordered by priority. Work top to bottom.

---

## COMPLETED

- ~~**TASK-001**: Fix reports page selectors~~
- ~~**TASK-002**: Extract shared label/color constants~~
- ~~**TASK-003**: Implement soft delete for incidents~~
- ~~**TASK-004**: Add technician validation to assignIncident~~
- ~~**TASK-005**: Add role-based restrictions to reports endpoints~~
- ~~**TASK-006**: Add GraphQL query depth limit validation~~
- ~~**TASK-007**: Fix updateIncident allowing USER to change assignedToId~~
- ~~**TASK-008**: Handle user deletion cascade~~
- ~~**TASK-009**: Replace console.log with NestJS Logger~~

---

## PENDING

### TASK-009B — Add pagination to technicians query (LOW)
**GAP**: GAP-009
**Affected areas**: api/src/modules/users/
**Description**: Make the `technicians` query support pagination via `PaginatedResponse`.

### TASK-010 — Address refresh token race condition (MEDIUM)
**GAP**: GAP-007
**Affected areas**: api/src/modules/auth/
**Description**: Implement token family pattern or grace period for concurrent refresh requests.

### TASK-011 — Add automated tests (CRITICAL)
**GAP**: GAP-001
**Affected areas**: api/, web/
**Description**: Add unit tests, integration tests, or e2e tests. Start with critical paths: auth service, incidents service, users service.
