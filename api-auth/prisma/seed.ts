import { PrismaClient, PermissionEffect } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const PERMISSIONS = [
  { key: 'incidents:create', description: 'Create incidents', category: 'incidents' },
  { key: 'incidents:read', description: 'View incidents', category: 'incidents' },
  { key: 'incidents:update', description: 'Edit incidents', category: 'incidents' },
  { key: 'incidents:delete', description: 'Delete incidents', category: 'incidents' },
  { key: 'incidents:assign', description: 'Assign incidents to technicians', category: 'incidents' },
  { key: 'incidents:comment', description: 'Comment on incidents', category: 'incidents' },
  { key: 'incidents:resolve', description: 'Resolve incidents', category: 'incidents' },
  { key: 'incidents:reopen', description: 'Reopen incidents', category: 'incidents' },
  { key: 'incidents:close', description: 'Close incidents', category: 'incidents' },
  { key: 'incidents:manage-feedback', description: 'Manage incident feedback', category: 'incidents' },
  { key: 'incidents:sla-bypass', description: 'Bypass SLA validation', category: 'incidents' },
  { key: 'users:read', description: 'View users', category: 'users' },
  { key: 'users:create', description: 'Create users', category: 'users' },
  { key: 'users:update', description: 'Edit users', category: 'users' },
  { key: 'users:delete', description: 'Delete users', category: 'users' },
  { key: 'roles:read', description: 'View roles and permissions', category: 'roles' },
  { key: 'roles:manage', description: 'Create/edit/delete roles and permissions', category: 'roles' },
  { key: 'dashboard:read', description: 'View dashboard', category: 'dashboard' },
  { key: 'reports:read', description: 'View reports', category: 'reports' },
  { key: 'reports:generate', description: 'Generate reports', category: 'reports' },
  { key: 'settings:read', description: 'View settings', category: 'settings' },
  { key: 'settings:manage', description: 'Manage settings', category: 'settings' },
  { key: 'catalogs:read', description: 'View catalogs', category: 'catalogs' },
  { key: 'catalogs:manage', description: 'Manage catalogs', category: 'catalogs' },
  { key: 'feedback:submit', description: 'Submit feedback', category: 'feedback' },
  { key: 'feedback:read', description: 'View feedback', category: 'feedback' },
  { key: 'projects:read', description: 'View projects', category: 'projects' },
  { key: 'projects:manage', description: 'Manage projects', category: 'projects' },
];

async function main() {
  console.log('Seeding auth data...');

  const createdPermissions: Record<string, string> = {};
  for (const perm of PERMISSIONS) {
    const created = await prisma.permission.upsert({
      where: { key: perm.key },
      update: { description: perm.description, category: perm.category },
      create: { key: perm.key, description: perm.description, category: perm.category },
    });
    createdPermissions[perm.key] = created.id;
  }
  console.log(`Seeded ${Object.keys(createdPermissions).length} permissions`);

  const roleConfigs = [
    {
      name: 'ADMIN',
      description: 'Full system access',
      color: '#ef4444',
      permissions: PERMISSIONS.map((p) => p.key),
    },
    {
      name: 'TECHNICIAN',
      description: 'Incident management and resolution',
      color: '#3b82f6',
      permissions: [
        'incidents:read', 'incidents:update', 'incidents:assign',
        'incidents:comment', 'incidents:resolve', 'incidents:reopen',
        'incidents:close', 'incidents:sla-bypass', 'incidents:manage-feedback',
        'dashboard:read', 'reports:read', 'reports:generate',
        'feedback:read', 'catalogs:read',
      ],
    },
    {
      name: 'USER',
      description: 'Regular user',
      color: '#808080',
      permissions: [
        'incidents:create', 'incidents:update', 'incidents:comment',
        'catalogs:read',
        'feedback:submit', 'feedback:read',
      ],
    },
  ];

  for (const rc of roleConfigs) {
    const role = await prisma.role.upsert({
      where: { name: rc.name },
      update: { description: rc.description, color: rc.color },
      create: { name: rc.name, description: rc.description, color: rc.color },
    });

    for (const permKey of rc.permissions) {
      const permId = createdPermissions[permKey];
      if (!permId) continue;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permId } },
        update: {},
        create: { roleId: role.id, permissionId: permId },
      });
    }
    console.log(`Seeded role: ${rc.name} with ${rc.permissions.length} permissions`);
  }

  const userConfigs = [
    { email: 'admin@supportflow.com', name: 'Admin', role: 'ADMIN', password: 'Admin123.' },
    { email: 'tecnico@supportflow.com', name: 'Technician', role: 'TECHNICIAN', password: 'Tech123.' },
    { email: 'usuario@supportflow.com', name: 'User', role: 'USER', password: 'User123.' },
  ];

  for (const uc of userConfigs) {
    const role = await prisma.role.findUnique({ where: { name: uc.role } });
    if (!role) throw new Error(`Role ${uc.role} not found`);

    const hashedPassword = await bcrypt.hash(uc.password, 12);
    await prisma.user.upsert({
      where: { email: uc.email },
      update: { name: uc.name, roleId: role.id, password: hashedPassword },
      create: { email: uc.email, name: uc.name, password: hashedPassword, roleId: role.id },
    });
    console.log(`Seeded user: ${uc.email}`);
  }

  console.log('Auth seed completed successfully');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
