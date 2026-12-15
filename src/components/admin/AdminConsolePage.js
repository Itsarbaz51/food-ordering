"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

export default function AdminConsolePage({ kind }) {
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState("");
  const [expiryDates, setExpiryDates] = useState({});
  const [error, setError] = useState("");
  const config = {
    restaurants: { title: "Restaurants", subtitle: "Control restaurant availability and plan access.", endpoint: "/api/admin/restaurants" },
    users: { title: "Platform users", subtitle: "Manage restaurant owner and staff accounts.", endpoint: "/api/admin/users" },
    subscriptions: { title: "Subscriptions", subtitle: "Set plans, billing status, and access end dates.", endpoint: "/api/admin/subscriptions" },
    orders: { title: "Platform orders", subtitle: "Review orders across every restaurant.", endpoint: "/api/admin/orders" },
  }[kind];

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(config.endpoint, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to load platform data");
      const nextRecords = result.data || [];
      setRecords(nextRecords);
      setExpiryDates(Object.fromEntries(nextRecords.map((item) => [item._id, item.endDate ? new Date(item.endDate).toISOString().slice(0, 10) : ""])));
      setError("");
    } catch (err) { setError(err.message || "Unable to load data"); }
    finally { setLoading(false); }
  }, [config.endpoint]);
  useEffect(() => { load(); }, [load]);

  const visible = useMemo(() => records.filter((item) => {
    const text = [item.name, item.email, item.slug, item.ownerId?.name, item.restaurantId?.name, item.orderNumber, item.role, item.status].join(" ").toLowerCase();
    return text.includes(search.toLowerCase());
  }), [records, search]);

  async function update(url, body, id) {
    setWorking(id); setError("");
    try {
      const response = await fetch(url, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Update failed");
      await load();
    } catch (err) { setError(err.message || "Update failed"); }
    finally { setWorking(""); }
  }

  return <main className="w-full bg-[#fffaf3] py-7 text-[#202219]">
    <header><p className="text-sm font-bold uppercase tracking-[.15em] text-[#e9582a]">Platform control</p><h1 className="mt-2 text-3xl font-black text-[#202219] sm:text-4xl">{config.title}</h1><p className="mt-2 text-[#73746a]">{config.subtitle}</p></header>
    <div className="mt-6 flex flex-wrap items-center justify-between gap-4"><p className="text-sm font-semibold text-[#73746a]">{records.length} records</p><label className="flex w-full items-center gap-2 rounded-xl border border-[#e5dfd4] bg-white px-3.5 sm:w-80"><Search size={17} className="text-[#89877e]" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." className="w-full py-3 text-sm outline-none" />{search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="rounded-md p-1 text-[#89877e] hover:bg-[#f1ece2] hover:text-[#202219]"><X size={16} /></button>}</label></div>
    {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div className="mt-5 overflow-x-auto rounded-2xl border border-[#eee5d7] bg-white">
      {kind === "restaurants" && <table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-[#faf8f3] text-xs uppercase text-[#89877e]"><tr>{["Restaurant", "Owner", "Plan", "Access", "Customer menu", "Action"].map((s) => <th key={s} className="px-4 py-4">{s}</th>)}</tr></thead><tbody className="divide-y divide-[#f0eee9]">{loading ? <Loading /> : visible.map((item) => <tr key={item._id}><td className="px-4 py-4"><p className="font-bold">{item.name}</p><p className="text-xs text-[#89877e]">{item.slug}</p></td><td className="px-4 py-4">{item.ownerId?.name}<p className="text-xs text-[#89877e]">{item.ownerId?.email}</p></td><td className="px-4 py-4 capitalize">{item.subscriptionStatus}</td><td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${item.isActive ? "bg-[#edf3e6] text-[#54813e]" : "bg-red-50 text-red-700"}`}>{item.isActive ? "Enabled" : "Disabled"}</span></td><td className="px-4 py-4"><a href={`/r/${item.slug}`} target="_blank" rel="noreferrer" className="font-semibold text-[#e9582a]">Open menu</a></td><td className="px-4 py-4"><button disabled={working === item._id} onClick={() => update(`/api/admin/restaurants/${item._id}`, { isActive: !item.isActive }, item._id)} className="rounded-lg border px-3 py-2 text-xs font-bold">{item.isActive ? "Disable" : "Enable"}</button></td></tr>)}</tbody></table>}
      {kind === "users" && <table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-[#faf8f3] text-xs uppercase text-[#89877e]"><tr>{["User", "Restaurant", "Role", "Access", "Action"].map((s) => <th key={s} className="px-4 py-4">{s}</th>)}</tr></thead><tbody className="divide-y divide-[#f0eee9]">{loading ? <Loading /> : visible.map((item) => <tr key={item._id}><td className="px-4 py-4"><p className="font-bold">{item.name}</p><p className="text-xs text-[#89877e]">{item.email} · {item.phone}</p></td><td className="px-4 py-4">{item.restaurantId?.name || "—"}</td><td className="px-4 py-4"><select value={item.role} disabled={working === item._id} onChange={(e) => update(`/api/admin/users/${item._id}`, { role: e.target.value }, item._id)} className="rounded-lg border px-2 py-2 capitalize"><option value="owner">Owner</option><option value="manager">Manager</option><option value="waiter">Waiter</option><option value="kitchen">Kitchen</option><option value="cashier">Cashier</option></select></td><td className="px-4 py-4">{item.isActive ? "Enabled" : "Disabled"}</td><td className="px-4 py-4"><button disabled={working === item._id} onClick={() => update(`/api/admin/users/${item._id}`, { isActive: !item.isActive }, item._id)} className="rounded-lg border px-3 py-2 text-xs font-bold">{item.isActive ? "Disable" : "Enable"}</button></td></tr>)}</tbody></table>}
      {kind === "subscriptions" && <table className="w-full min-w-[1050px] text-left text-sm"><thead className="bg-[#faf8f3] text-xs uppercase text-[#89877e]"><tr>{["Restaurant", "Plan", "Status", "Amount", "Current end", "Set expiry", "Admin action"].map((s) => <th key={s} className="px-4 py-4">{s}</th>)}</tr></thead><tbody className="divide-y divide-[#f0eee9]">{loading ? <Loading /> : visible.map((item) => <tr key={item._id}><td className="px-4 py-4 font-bold">{item.restaurantId?.name || "Restaurant removed"}</td><td className="px-4 py-4 capitalize">{item.plan}</td><td className="px-4 py-4 capitalize">{item.status}</td><td className="px-4 py-4">{money(item.amount)} / {item.plan === "yearly" ? "year" : "month"}</td><td className="px-4 py-4">{new Date(item.endDate).toLocaleDateString("en-IN")}</td><td className="px-4 py-4"><input type="date" value={expiryDates[item._id] || ""} onChange={(event) => setExpiryDates((current) => ({ ...current, [item._id]: event.target.value }))} className="rounded-lg border border-[#e5dfd4] px-2 py-2 text-xs" aria-label={`Expiry date for ${item.restaurantId?.name || "subscription"}`} /></td><td className="px-4 py-4"><div className="flex flex-wrap gap-2"><button disabled={working === item._id || !expiryDates[item._id]} onClick={() => update(`/api/admin/subscriptions/${item._id}`, { endDate: new Date(`${expiryDates[item._id]}T23:59:59`).toISOString() }, item._id)} className="rounded-lg bg-[#e9582a] px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Save expiry</button><button disabled={working === item._id} onClick={() => update(`/api/admin/subscriptions/${item._id}`, { status: item.status === "active" ? "cancelled" : "active" }, item._id)} className="rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-50">{item.status === "active" ? "Cancel access" : "Activate"}</button></div></td></tr>)}</tbody></table>}
      {kind === "orders" && <table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-[#faf8f3] text-xs uppercase text-[#89877e]"><tr>{["Order", "Restaurant", "Customer", "Status", "Payment", "Amount", "Placed"].map((s) => <th key={s} className="px-4 py-4">{s}</th>)}</tr></thead><tbody className="divide-y divide-[#f0eee9]">{loading ? <Loading /> : visible.map((item) => <tr key={item._id}><td className="px-4 py-4 font-bold">{item.orderNumber}</td><td className="px-4 py-4">{item.restaurantId?.name}</td><td className="px-4 py-4">{item.customerName}<p className="text-xs text-[#89877e]">{item.customerPhone}</p></td><td className="px-4 py-4 capitalize">{item.orderStatus}</td><td className="px-4 py-4 capitalize">{item.paymentMethod} · {item.paymentStatus}</td><td className="px-4 py-4 font-bold">{money(item.totalAmount)}</td><td className="px-4 py-4">{new Date(item.createdAt).toLocaleString("en-IN")}</td></tr>)}</tbody></table>}
      {!loading && visible.length === 0 && <p className="px-6 py-16 text-center text-sm text-[#89877e]">No matching records.</p>}
    </div>
  </main>;
}

function Loading() { return <tr><td colSpan={7} className="px-5 py-16 text-center text-[#89877e]">Loading records...</td></tr>; }
