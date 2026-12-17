export const PERMISSIONS = ["menu", "orders", "kitchen", "payments", "customers", "tables", "reports", "expenses", "team"];

export const ROLE_PERMISSIONS = {
  owner: PERMISSIONS,
  manager: PERMISSIONS.filter((permission) => permission !== "team"),
  cashier: ["orders", "payments", "customers"],
  kitchen: ["kitchen", "orders"],
  waiter: ["orders", "customers"],
};

export function getPermissions(role, customPermissions = []) {
  return customPermissions.length ? customPermissions : ROLE_PERMISSIONS[role] || [];
}

export function hasPermission(user, permission) {
  return user?.role === "owner" || getPermissions(user?.role, user?.permissions).includes(permission);
}
