import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const c = await prisma.incident.count({ where: { deletedAt: null, assignedToId: { not: null } } });
  console.log('Count:', c);
}
main().finally(() => prisma.$disconnect());
