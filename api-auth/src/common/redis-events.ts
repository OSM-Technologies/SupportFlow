export const REDIS_CHANNELS = {
  USER_UPSERT: 'auth:user:upsert',
  USER_DELETED: 'auth:user:deleted',
  ROLE_PERMISSIONS_CHANGED: 'auth:role:permissions-changed',
  PERMISSION_OVERRIDE_CHANGED: 'auth:permission:override-changed',
} as const;
