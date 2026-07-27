import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  await prisma.$runCommandRaw({ drop: "Incident" });
  console.log("Incidents dropped");
}
main().finally(() => prisma.$disconnect());
