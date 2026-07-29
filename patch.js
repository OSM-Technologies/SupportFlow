const { PrismaClient } = require('./api/node_modules/@prisma/client');
const prisma = new PrismaClient({ datasources: { db: { url: 'mongodb://localhost:27017/supportflow' } } });

async function main() {
  const adminRole = await prisma.role.findUnique({ where: { name: 'ADMIN' } });
  if (!adminRole) return console.log('No ADMIN role found');

  const perms = [
    { key: 'projects:read', description: 'Read projects', category: 'projects' },
    { key: 'projects:create', description: 'Create projects', category: 'projects' },
    { key: 'projects:update', description: 'Update projects', category: 'projects' },
    { key: 'projects:delete', description: 'Delete projects', category: 'projects' },
    { key: 'projects:manage', description: 'Manage projects', category: 'projects' },
    { key: 'dashboard:read', description: 'Read dashboard', category: 'dashboard' },
  ];

  for (const p of perms) {
    const perm = await prisma.permission.upsert({
      where: { key: p.key },
      update: {},
      create: p,
    });
    
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: adminRole.id, permissionId: perm.id } },
      update: {},
      create: { roleId: adminRole.id, permissionId: perm.id }
    });
  }
  console.log('Project & Dashboard permissions added to ADMIN');
}

main().catch(console.error).finally(() => prisma.$disconnect());
