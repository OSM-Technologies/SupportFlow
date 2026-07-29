import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const userRole = await prisma.role.findUnique({ where: { name: 'USER' } });
  const catalogPerm = await prisma.permission.findFirst({ where: { key: 'catalogs:read' } });
  if (userRole && catalogPerm) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: userRole.id, permissionId: catalogPerm.id } },
      update: {},
      create: { roleId: userRole.id, permissionId: catalogPerm.id }
    });
    console.log('Added catalogs:read to USER role');
  }
}
main().catch(console.error).finally(() => prisma.$disconnect());
