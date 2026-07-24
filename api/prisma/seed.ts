import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  await seedPermissions();
  await seedRoles();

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

async function seedPermissions() {
  const permissions = [
    { key: 'incidents:create', description: 'Crear incidencias', category: 'incidents' },
    { key: 'incidents:read', description: 'Ver incidencias', category: 'incidents' },
    { key: 'incidents:update', description: 'Actualizar incidencias', category: 'incidents' },
    { key: 'incidents:delete', description: 'Eliminar incidencias', category: 'incidents' },
    { key: 'incidents:assign', description: 'Asignar incidencias', category: 'incidents' },
    { key: 'incidents:change_status', description: 'Cambiar estado', category: 'incidents' },
    { key: 'incidents:resolve', description: 'Resolver incidencias', category: 'incidents' },
    { key: 'incidents:reopen', description: 'Reabrir incidencias', category: 'incidents' },
    { key: 'incidents:close', description: 'Cerrar incidencias', category: 'incidents' },
    { key: 'incidents:comment', description: 'Comentar incidencias', category: 'incidents' },
    { key: 'users:create', description: 'Crear usuarios', category: 'users' },
    { key: 'users:read', description: 'Ver usuarios', category: 'users' },
    { key: 'users:update', description: 'Actualizar usuarios', category: 'users' },
    { key: 'users:delete', description: 'Eliminar usuarios', category: 'users' },
    { key: 'roles:read', description: 'Ver roles', category: 'roles' },
    { key: 'roles:manage', description: 'Gestionar roles', category: 'roles' },
    { key: 'dashboard:read', description: 'Ver dashboard', category: 'dashboard' },
    { key: 'reports:generate', description: 'Generar reportes', category: 'reports' },
    { key: 'reports:read', description: 'Ver reportes', category: 'reports' },
    { key: 'settings:read', description: 'Ver configuracion', category: 'settings' },
    { key: 'settings:update', description: 'Actualizar configuracion', category: 'settings' },
  ];

  for (const perm of permissions) {
    await prisma.permission.upsert({
      where: { key: perm.key },
      update: {},
      create: perm,
    });
  }
  console.log(`${permissions.length} permissions seeded`);
}

async function seedRoles() {
  const allPermissions = await prisma.permission.findMany();
  const allKeys = allPermissions.map((p) => p.id);

  const adminRole = await prisma.role.upsert({
    where: { name: 'ADMIN' },
    update: {},
    create: { name: 'ADMIN', description: 'Administrador del sistema', isSystem: true },
  });

  for (const permId of allKeys) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: adminRole.id, permissionId: permId } },
      update: {},
      create: { roleId: adminRole.id, permissionId: permId },
    });
  }

  const techPerms = allPermissions.filter((p) =>
    ['incidents', 'dashboard', 'reports'].includes(p.category),
  );
  const techRole = await prisma.role.upsert({
    where: { name: 'TECHNICIAN' },
    update: {},
    create: { name: 'TECHNICIAN', description: 'Tecnico de soporte', isSystem: true },
  });

  for (const perm of techPerms) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: techRole.id, permissionId: perm.id } },
      update: {},
      create: { roleId: techRole.id, permissionId: perm.id },
    });
  }

  const userPerms = allPermissions.filter((p) =>
    ['incidents:create', 'incidents:read', 'incidents:update', 'incidents:comment'].includes(p.key),
  );
  const userRole = await prisma.role.upsert({
    where: { name: 'USER' },
    update: {},
    create: { name: 'USER', description: 'Usuario regular', isSystem: true },
  });

  for (const perm of userPerms) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: userRole.id, permissionId: perm.id } },
      update: {},
      create: { roleId: userRole.id, permissionId: perm.id },
    });
  }

  console.log('3 system roles seeded with permissions');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
