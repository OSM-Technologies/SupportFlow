import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const defaultProject = await prisma.project.findFirst({ where: { name: 'Proyecto Principal' } });
  if (!defaultProject) return;
  
  const updateResult = await prisma.$runCommandRaw({
    update: "incidents",
    updates: [
      {
        q: { $or: [{ projectId: { $exists: false } }, { projectId: null }] },
        u: { $set: { projectId: { $oid: defaultProject.id } } },
        multi: true
      }
    ]
  });
  
  console.log(`Update result:`, updateResult);
}

main().catch(console.error).finally(() => prisma.$disconnect());
