"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { getPermissions } from "@/lib/permissions";

const routePermissions = [
  ["/dashboard", "overview"],
  ["/dashboard/menu", "menu"], ["/dashboard/tables", "tables"], ["/dashboard/kitchen", "kitchen"],
  ["/dashboard/orders", "orders"], ["/dashboard/payments", "payments"], ["/dashboard/customers", "customers"],
  ["/dashboard/reports", "reports"], ["/dashboard/expenses", "expenses"], ["/dashboard/staff", "team"],
];

export default function DashboardPermissionGuard({ role, permissions = [], children }) {
  const pathname = usePathname();
  const router = useRouter();
  const requiredPermission = routePermissions.find(([route]) => pathname === route || (route !== "/dashboard" && pathname.startsWith(`${route}/`)))?.[1];
  const effectivePermissions = getPermissions(role, permissions);
  const allowed = role === "owner" || (requiredPermission === "overview" ? role === "manager" : !requiredPermission || effectivePermissions.includes(requiredPermission) || (requiredPermission === "team" && effectivePermissions.includes("staff")));

  useEffect(() => {
    if (!allowed) router.replace("/dashboard");
  }, [allowed, router]);

  if (!allowed) return null;
  return children;
}
