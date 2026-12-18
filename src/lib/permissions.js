export const PERMISSIONS = ["overview", "menu", "orders", "kitchen", "payments", "customers", "tables", "reports", "expenses", "staff"];

export const ROLE_PERMISSIONS = {
  owner: PERMISSIONS,
  manager: PERMISSIONS.filter((permission) => permission !== "staff"),
  cashier: ["orders", "payments", "customers"],
  kitchen: ["kitchen", "orders"],
  waiter: ["orders", "customers"],
};

export function getPermissions(role, customPermissions = []) {
  return customPermissions.length ? customPermissions : ROLE_PERMISSIONS[role] || [];
}

export function hasPermission(user, permission) {
  const permissions = getPermissions(user?.role, user?.permissions);
  return user?.role === "owner" || permissions.includes(permission) || (permission === "team" && permissions.includes("staff"));
}
