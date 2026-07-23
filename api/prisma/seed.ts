import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient({
  datasourceUrl: process.env.DATABASE_URL ?? 'mongodb://localhost:27017/supportflow',
});

async function main() {
  console.log('Seeding database...');

  const hashedPassword = await bcrypt.hash('Admin123.', 12);
  const userPassword = await bcrypt.hash('User123.', 12);
  const techPassword = await bcrypt.hash('Tech123.', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@supportflow.com' },
    update: {},
    create: {
      email: 'admin@supportflow.com',
      password: hashedPassword,
      name: 'Administrador',
      role: 'ADMIN',
      isActive: true,
    },
  });
  console.log('Admin user created:', admin.email);

  const technician = await prisma.user.upsert({
    where: { email: 'tecnico@supportflow.com' },
    update: {},
    create: {
      email: 'tecnico@supportflow.com',
      password: techPassword,
      name: 'Carlos Técnico',
      role: 'TECHNICIAN',
      isActive: true,
    },
  });
  console.log('Technician user created:', technician.email);

  const user = await prisma.user.upsert({
    where: { email: 'usuario@supportflow.com' },
    update: {},
    create: {
      email: 'usuario@supportflow.com',
      password: userPassword,
      name: 'María Usuario',
      role: 'USER',
      isActive: true,
    },
  });
  console.log('Regular user created:', user.email);

  const existingIncidents = await prisma.incident.count();
  if (existingIncidents > 0) {
    console.log('Incidents already exist, skipping incident seed.');
    return;
  }

  const categories = ['Hardware', 'Software', 'Redes', 'Correo', 'Impresora'];
  const descriptions = [
    'El equipo no enciende después de la actualización del sistema operativo.',
    'No puedo acceder al sistema de facturación, muestra error 500.',
    'La conexión a internet es intermitente en el piso 3.',
    'El cliente de correo no sincroniza los mensajes nuevos.',
    'La impresora del departamento muestra atasco de papel constante.',
    'La pantalla del monitor parpadea frecuentemente.',
    'No puedo instalar el software requerido para el proyecto.',
    'La VPN no permite conexión desde casa.',
    'El teclado no responde correctamente en algunas teclas.',
    'El sistema de gestión documental está muy lento.',
  ];

  const sampleIncidents = [];

  for (let i = 0; i < 15; i++) {
    const statuses = ['PENDING', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
    const priorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
    const daysAgo = Math.floor(Math.random() * 60);
    const createdAt = new Date(Date.now() - daysAgo * 86400000);

    const incident = await prisma.incident.create({
      data: {
        title: `Incidencia #${i + 1}: ${descriptions[i % descriptions.length]}`,
        description: descriptions[i % descriptions.length],
        category: categories[i % categories.length],
        priority: priorities[i % priorities.length] as 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL',
        status: statuses[i % statuses.length] as 'PENDING' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED',
        createdById: i % 3 === 0 ? user.id : i % 3 === 1 ? admin.id : user.id,
        assignedToId: i % 2 === 0 ? technician.id : admin.id,
        createdAt,
        updatedAt: createdAt,
      },
    });

    sampleIncidents.push(incident);

    if (i % 3 === 0) {
      await prisma.comment.create({
        data: {
          content: `Comentario de seguimiento para incidencia #${i + 1}`,
          authorId: technician.id,
          incidentId: incident.id,
        },
      });
    }
  }

  console.log(`Created ${sampleIncidents.length} sample incidents with comments.`);

  console.log('\nSeed completed successfully!');
  console.log('\nCredentials:');
  console.log('  Admin:     admin@supportflow.com / Admin123.');
  console.log('  Technician: tecnico@supportflow.com / Tech123.');
  console.log('  User:      usuario@supportflow.com / User123.');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
