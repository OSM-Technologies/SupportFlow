const dbName = "supportflow";
db = db.getSiblingDB(dbName);

const adminRole = db.roles.findOne({ name: "ADMIN" });
if (!adminRole) {
  print("No ADMIN role found");
  quit(1);
}

const perms = [
  { key: "projects:read", description: "Read projects", category: "projects", createdAt: new Date() },
  { key: "projects:create", description: "Create projects", category: "projects", createdAt: new Date() },
  { key: "projects:update", description: "Update projects", category: "projects", createdAt: new Date() },
  { key: "projects:delete", description: "Delete projects", category: "projects", createdAt: new Date() },
  { key: "projects:manage", description: "Manage projects", category: "projects", createdAt: new Date() },
  { key: "dashboard:read", description: "Read dashboard", category: "dashboard", createdAt: new Date() },
];

for (const p of perms) {
  const existingPerm = db.permissions.findOne({ key: p.key });
  let permId;
  if (!existingPerm) {
    const res = db.permissions.insertOne(p);
    permId = res.insertedId;
  } else {
    permId = existingPerm._id;
  }
  
  const existingRolePerm = db.role_permissions.findOne({ roleId: adminRole._id, permissionId: permId });
  if (!existingRolePerm) {
    db.role_permissions.insertOne({
      roleId: adminRole._id,
      permissionId: permId
    });
  }
}
print("Permissions successfully patched via mongosh");
