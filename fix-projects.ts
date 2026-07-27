import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const defaultProject = await prisma.project.findFirst({ where: { name: 'Proyecto Principal' } });
  if (!defaultProject) {
    console.error('Proyecto Principal not found');
    process.exit(1);
  }
  
  const res = await prisma.incident.updateMany({
    where: { projectId: { isSet: false } },
    data: { projectId: defaultProject.id }
  } as any);
  
  console.log(`Updated ${res.count} incidents with default projectId`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
