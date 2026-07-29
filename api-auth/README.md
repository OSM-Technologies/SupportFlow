# Superflow Auth Service

Microservicio de autenticación y autorización para SupportFlow.

Puerto: **3001**

## Endpoints

### REST
| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | `/auth/login` | No | Iniciar sesión |
| POST | `/auth/refresh` | No | Refrescar token |
| POST | `/auth/logout` | JWT | Cerrar sesión |
| GET | `/auth/me` | JWT | Perfil del usuario |
| POST | `/users/avatar` | JWT | Subir avatar |
| GET | `/users/:id/avatar` | No | Obtener avatar |

### GraphQL
| Query/Mutation | Descripción |
|----------------|-------------|
| `users(page, limit, role, search)` | Listar usuarios |
| `user(id)` | Obtener usuario |
| `me` | Usuario actual |
| `technicians` | Listar técnicos |
| `createUser(input)` | Crear usuario |
| `updateUser(id, input)` | Actualizar usuario |
| `changePassword(id, input)` | Cambiar contraseña |
| `removeUser(id)` | Eliminar usuario |
| `roles` | Listar roles con permisos |
| `permissions` | Listar permisos |
| `createRole(input)` | Crear rol |
| `updateRole(id, input)` | Actualizar rol |
| `deleteRole(id)` | Eliminar rol |
| `userOverrides(userId)` | Overrides de permisos |
| `createOverride(userId, input)` | Crear override |
| `removeOverride(id)` | Eliminar override |
| `myPermissions` | Permisos del usuario actual |

## Redis

Publica eventos en canales `auth:*` cuando los datos cambian:

- `auth:user:upsert` — usuario creado/actualizado
- `auth:user:deleted` — usuario eliminado
- `auth:role:permissions-changed` — permisos de rol modificados
- `auth:permission:override-changed` — override de permiso modificado
