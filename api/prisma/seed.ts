import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  await seedPermissions();
  await seedRoles();
  await seedCatalogs();

  const adminRole = await prisma.role.findUnique({ where: { name: 'ADMIN' } });
  const techRole = await prisma.role.findUnique({ where: { name: 'TECHNICIAN' } });
  const userRole = await prisma.role.findUnique({ where: { name: 'USER' } });

  if (!adminRole || !techRole || !userRole) throw new Error('Roles not found — run seedRoles first');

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
      roleId: adminRole.id,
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
      roleId: techRole.id,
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
      roleId: userRole.id,
      isActive: true,
    },
  });
  console.log('Regular user created:', user.email);

  // --- Default project ---
  const defaultProject = await prisma.project.upsert({
    where: { name: 'Proyecto Principal' },
    update: {},
    create: {
      name: 'Proyecto Principal',
      description: 'Proyecto por defecto',
      isActive: true,
    },
  });
  console.log('Default project created:', defaultProject.name);

  for (const u of [admin, technician, user]) {
    await prisma.userProject.upsert({
      where: { userId_projectId: { userId: u.id, projectId: defaultProject.id } },
      update: {},
      create: { userId: u.id, projectId: defaultProject.id },
    });
  }
  console.log('Users assigned to default project');

  const existingIncidents = await prisma.incident.count();
  if (existingIncidents > 0) {
    console.log('Incidents already exist, skipping incident seed.');
    return;
  }

  const categoriesList = await prisma.category.findMany();
  const prioritiesList = await prisma.priority.findMany();
  const statusesList = await prisma.status.findMany();

  if (categoriesList.length === 0 || prioritiesList.length === 0 || statusesList.length === 0) {
    console.log('Catalogs missing, skipping incident seed. Run seedCatalogs first.');
    return;
  }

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
    const statusIdx = i % statusesList.length;
    const priorityIdx = i % prioritiesList.length;
    const categoryIdx = i % categoriesList.length;
    const daysAgo = Math.floor(Math.random() * 60);
    const createdAt = new Date(Date.now() - daysAgo * 86400000);

    const incident = await prisma.incident.create({
      data: {
        title: `Incidencia #${i + 1}: ${descriptions[i % descriptions.length]}`,
        description: descriptions[i % descriptions.length],
        categoryId: categoriesList[categoryIdx].id,
        priorityId: prioritiesList[priorityIdx].id,
        statusId: statusesList[statusIdx].id,
        projectId: defaultProject.id,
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
    { key: 'catalogs:read', description: 'Ver catalogos', category: 'catalogs' },
    { key: 'catalogs:manage', description: 'Gestionar catalogos', category: 'catalogs' },
    { key: 'feedback:read', description: 'Ver feedback de incidencias', category: 'feedback' },
    { key: 'feedback:submit', description: 'Enviar feedback', category: 'feedback' },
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
    create: { name: 'ADMIN', description: 'Administrador del sistema', color: "#dc2626" },
  });

  for (const permId of allKeys) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: adminRole.id, permissionId: permId } },
      update: {},
      create: { roleId: adminRole.id, permissionId: permId },
    });
  }

  const techPerms = allPermissions.filter((p) =>
    ['incidents', 'dashboard', 'reports', 'feedback'].includes(p.category) ||
    p.key === 'catalogs:read',
  );
  const techRole = await prisma.role.upsert({
    where: { name: 'TECHNICIAN' },
    update: {},
    create: { name: 'TECHNICIAN', description: 'Tecnico de soporte', color: "#2563eb" },
  });

  for (const perm of techPerms) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: techRole.id, permissionId: perm.id } },
      update: {},
      create: { roleId: techRole.id, permissionId: perm.id },
    });
  }

  const userPerms = allPermissions.filter((p) =>
    ['incidents:create', 'incidents:update', 'incidents:comment',
     'feedback:submit', 'feedback:read'].includes(p.key),
  );
  const userRole = await prisma.role.upsert({
    where: { name: 'USER' },
    update: {},
    create: { name: 'USER', description: 'Usuario regular', color: "#16a34a" },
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

async function seedCatalogs() {
  const categories = [
    { name: 'Hardware', description: 'Equipos y dispositivos', order: 0 },
    { name: 'Software', description: 'Aplicaciones y sistemas', order: 1 },
    { name: 'Redes', description: 'Conectividad y comunicaciones', order: 2 },
    { name: 'Accesos', description: 'Cuentas y permisos', order: 3 },
    { name: 'Seguridad', description: 'Incidentes de seguridad', order: 4 },
    { name: 'Otros', description: 'Otras categorias', order: 5 },
  ];

  const createdCategories: Record<string, string> = {};
  for (const cat of categories) {
    const c = await prisma.category.upsert({
      where: { name: cat.name },
      update: {},
      create: cat,
    });
    createdCategories[cat.name] = c.id;
  }
  console.log(`${categories.length} categories seeded`);

  const priorities = [
    { name: 'Baja', description: 'Sin urgencia', color: '#22c55e', order: 0, responseTimeTarget: 1440, resolutionTimeTarget: 10080 },
    { name: 'Media', description: 'Atencion normal', color: '#3b82f6', order: 1, responseTimeTarget: 480, resolutionTimeTarget: 4320 },
    { name: 'Alta', description: 'Urgente', color: '#f97316', order: 2, responseTimeTarget: 120, resolutionTimeTarget: 1440 },
    { name: 'Critica', description: 'Emergencia', color: '#ef4444', order: 3, responseTimeTarget: 30, resolutionTimeTarget: 240 },
  ];

  for (const p of priorities) {
    await prisma.priority.upsert({
      where: { name: p.name },
      update: {},
      create: p,
    });
  }
  console.log(`${priorities.length} priorities seeded`);

  const statuses = [
    { name: 'Nuevo', description: 'Incidencia recien creada', order: 0 },
    { name: 'Asignado', description: 'Asignada a un tecnico', order: 1 },
    { name: 'En Progreso', description: 'En proceso de resolucion', order: 2 },
    { name: 'Esperando Usuario', description: 'Esperando respuesta del usuario', order: 3 },
    { name: 'Resuelta', description: 'Solucion completada', order: 4 },
    { name: 'Cerrada', description: 'Caso cerrado', order: 5 },
    { name: 'Reabierta', description: 'Caso reabierto', order: 6 },
    { name: 'Cancelada', description: 'Caso cancelado', order: 7 },
    { name: 'Duplicada', description: 'Caso duplicado', order: 8 },
  ];

  const createdStatuses: Record<string, string> = {};
  for (const s of statuses) {
    const st = await prisma.status.upsert({
      where: { name: s.name },
      update: {},
      create: s,
    });
    createdStatuses[s.name] = st.id;
  }
  console.log(`${statuses.length} statuses seeded`);

  const transitions = [
    { from: 'Nuevo', to: 'Asignado' },
    { from: 'Nuevo', to: 'Cancelada' },
    { from: 'Asignado', to: 'En Progreso' },
    { from: 'Asignado', to: 'Cancelada' },
    { from: 'En Progreso', to: 'Esperando Usuario' },
    { from: 'En Progreso', to: 'Resuelta' },
    { from: 'En Progreso', to: 'Cancelada' },
    { from: 'Esperando Usuario', to: 'En Progreso' },
    { from: 'Esperando Usuario', to: 'Resuelta' },
    { from: 'Resuelta', to: 'Cerrada' },
    { from: 'Resuelta', to: 'Reabierta' },
    { from: 'Cerrada', to: 'Reabierta' },
    { from: 'Reabierta', to: 'Asignado' },
    { from: 'Reabierta', to: 'En Progreso' },
  ];

  let transitionCount = 0;
  for (const t of transitions) {
    const fromId = createdStatuses[t.from];
    const toId = createdStatuses[t.to];
    if (!fromId || !toId) continue;

    await prisma.statusTransition.upsert({
      where: { fromStatusId_toStatusId: { fromStatusId: fromId, toStatusId: toId } },
      update: {},
      create: { fromStatusId: fromId, toStatusId: toId },
    });
    transitionCount++;
  }
  console.log(`${transitionCount} status transitions seeded`);

  const tags = [
    { name: 'Urgente', color: '#ef4444' },
    { name: 'Reiterativo', color: '#f97316' },
    { name: 'Capacitacion', color: '#3b82f6' },
    { name: 'Mantenimiento', color: '#22c55e' },
    { name: 'Bug', color: '#a855f7' },
    { name: 'Mejora', color: '#06b6d4' },
  ];

  for (const tag of tags) {
    await prisma.tag.upsert({
      where: { name: tag.name },
      update: {},
      create: tag,
    });
  }
  console.log(`${tags.length} tags seeded`);
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
