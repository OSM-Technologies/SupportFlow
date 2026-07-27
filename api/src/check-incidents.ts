import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const count = await prisma.incident.count();
  console.log("Total incidents:", count);
  const incs = await prisma.incident.findMany({take: 1});
  console.log("Sample:", incs);
}
main().finally(() => prisma.$disconnect());
