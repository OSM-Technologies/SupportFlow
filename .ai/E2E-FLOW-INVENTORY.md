# E2E-FLOW-INVENTORY.md

## Legend
- ✅ Covered by existing tests
- 🔴 Not covered — critical
- 🟡 Not covered — high
- ⚪ Not covered — medium

## Authentication
| Flow | Status |
|------|--------|
| Login with valid credentials | ✅ unit |
| Login with invalid credentials | ✅ integration |
| Refresh token rotation | ✅ unit |
| Logout | 🔴 |
| GET /me | 🔴 |
| Access token expiration | 🔴 |
| Refresh token reuse detection | 🔴 |

## Authorization
| Flow | Status |
|------|--------|
| Role-based access (RolesGuard) | ✅ unit |
| Permission evaluation (PBAC) | ✅ unit |
| Permission overrides — ALLOW/DENY | 🔴 |
| Permission overrides — temporal | 🔴 |
| Permission overrides — usage-limited | 🔴 |
| Self-deletion prevention | ✅ integration |
| Cross-user resource access | 🔴 |

## Incidents
| Flow | Status |
|------|--------|
| Create incident | ✅ integration |
| List incidents (paginated) | 🔴 |
| Get incident by ID | ✅ integration |
| Update incident (own) | 🔴 |
| Update incident (other's — forbidden) | 🔴 |
| Update incident status | 🔴 |
| Assign incident to technician | 🔴 |
| Soft delete incident | 🔴 |
| Add comment | ✅ integration |
| Event recording on status change | 🔴 |
| Filter incidents by status/priority/category | 🔴 |
| Sort incidents | 🔴 |

## Users
| Flow | Status |
|------|--------|
| Create user | 🔴 |
| List users (paginated) | 🔴 |
| Update user | ✅ integration |
| Delete user | 🔴 |
| Change password | ✅ integration |
| Deactivate user (self — forbidden) | ✅ integration |

## Roles & Permissions
| Flow | Status |
|------|--------|
| Create role with permissions | 🔴 |
| Update role permissions | 🔴 |
| Delete role | 🔴 |
| List roles | 🔴 |
| List permissions | 🔴 |
| User effective permissions | 🔴 |

## Catalogs
| Flow | Status |
|------|--------|
| Create category | 🔴 |
| Update category | 🔴 |
| Create priority | 🔴 |
| List statuses with transitions | 🔴 |

## Attachments
| Flow | Status |
|------|--------|
| Upload attachment to incident | 🔴 |
| Download attachment (signed URL) | 🔴 |

## Notifications
| Flow | Status |
|------|--------|
| Get user notifications | 🔴 |
| Unread count | 🔴 |
| Mark as read | 🔴 |
| Mark all read | 🔴 |

## Dashboard & Reports
| Flow | Status |
|------|--------|
| Get dashboard metrics | 🔴 |
| Get incident stats | 🔴 |
| Generate general PDF report | 🔴 |

## Audit
| Flow | Status |
|------|--------|
| Audit log recording on CRUD | 🔴 |
| List audit logs | 🔴 |
| Filter by entity/action | 🔴 |
