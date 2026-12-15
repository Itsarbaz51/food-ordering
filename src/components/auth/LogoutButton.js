"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";

export default function LogoutButton({ admin = false }) {
  const [loading, setLoading] = useState(false);

  async function logout() {
    setLoading(true);
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.assign(admin ? "/admin/login" : "/login");
  }

  return (
    <button onClick={logout} disabled={loading} className="cursor-pointer inline-flex items-center gap-2 rounded-xl border border-[#e5dfd4] bg-white px-4 py-2.5 text-sm font-bold text-[#56584e] transition hover:bg-[#f4efe7] disabled:opacity-60">
      <LogOut size={16} /> {loading ? "Signing out…" : "Sign out"}
    </button>
  );
}
