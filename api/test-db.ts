import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
  const c = await prisma.incident.count({ where: { deletedAt: null, assignedToId: { not: null } } });
  console.log("Count with deletedAt: null =>", c);
  const all = await prisma.incident.count();
  console.log("Total incidents =>", all);
  
  const agingIds = await prisma.status.findMany({ where: { name: { notIn: ["Resuelta", "Cerrada", "Cancelada", "Duplicada"] } }, select: { id: true } });
  console.log("Unresolved statuses =>", agingIds.length);
}
main().catch(console.error).finally(() => prisma.$disconnect());
