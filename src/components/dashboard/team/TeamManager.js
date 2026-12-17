"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, UserRound, UserX } from "lucide-react";

const empty = { name: "", phone: "", email: "", role: "waiter" };

export default function TeamManager() {
  const [staff, setStaff] = useState([]);
  const [form, setForm] = useState(empty);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/staff", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to load team");
      setStaff(result.data || []);
    } catch (err) { setError(err.message || "Unable to load team"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function submit(event) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const response = await fetch("/api/staff", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to add staff member");
      setForm(empty); setShowForm(false); await load();
    } catch (err) { setError(err.message || "Unable to add staff member"); }
    finally { setSaving(false); }
  }

  async function deactivate(person) {
    if (!window.confirm(`Deactivate ${person.name}?`)) return;
    const response = await fetch(`/api/staff/${person._id}`, { method: "DELETE" });
    const result = await response.json();
    if (!response.ok) setError(result.message || "Unable to deactivate team member");
    else await load();
  }

  const input = "mt-1 w-full rounded-xl border border-[#e5dfd4] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#e9582a]";
  const label = "block text-sm font-semibold text-[#56584e]";
  return <main className="px-5 py-7 sm:px-8"><div className="mx-auto max-w-5xl">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[.15em] text-[#e9582a]">Restaurant team</p><h1 className="mt-2 text-3xl font-black text-[#202219] sm:text-4xl">Staff</h1><p className="mt-2 text-[#73746a]">Keep staff roles and contact details organized.</p></div><button onClick={() => { setError(""); setShowForm(!showForm); }} className="inline-flex items-center gap-2 rounded-xl bg-[#e9582a] px-4 py-3 text-sm font-bold text-white"><Plus size={17} /> Add staff member</button></header>
    {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {showForm && <form onSubmit={submit} className="mt-6 grid gap-4 rounded-2xl border border-[#eee5d7] bg-white p-5 sm:grid-cols-2"><label className={label}>Full name<input required minLength={2} maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={input} /></label><label className={label}>Role<select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className={input}>{["manager", "waiter", "kitchen", "cashier"].map((role) => <option key={role} value={role}>{role}</option>)}</select></label><label className={label}>Mobile<input inputMode="numeric" maxLength={10} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })} className={input} /></label><label className={label}>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={input} /></label><div className="flex justify-end sm:col-span-2"><button disabled={saving} className="rounded-xl bg-[#202219] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{saving ? "Saving..." : "Save staff member"}</button></div></form>}
    <div className="mt-6 grid gap-3 sm:grid-cols-2">{loading ? <p className="py-10 text-center text-sm text-[#89877e] sm:col-span-2">Loading staff...</p> : staff.length ? staff.map((person) => <article key={person._id} className="flex items-center gap-4 rounded-2xl border border-[#eee5d7] bg-white p-5"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#edf3e6] text-[#54813e]"><UserRound size={21} /></span><div className="min-w-0 flex-1"><h2 className="font-bold text-[#202219]">{person.name}</h2><p className="mt-1 text-sm capitalize text-[#73746a]">{person.role} · {person.phone || person.email || "No contact details"}</p><span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${person.isActive ? "bg-[#edf3e6] text-[#54813e]" : "bg-[#f1ece2] text-[#73746a]"}`}>{person.isActive ? "Active" : "Inactive"}</span></div>{person.isActive && <button onClick={() => deactivate(person)} aria-label={`Deactivate ${person.name}`} className="rounded-lg p-2 text-[#b34a35] hover:bg-red-50"><UserX size={17} /></button>}</article>) : <div className="rounded-2xl border border-dashed border-[#ded9cf] py-16 text-center text-sm text-[#89877e] sm:col-span-2">No staff members added.</div>}</div>
  </div></main>;
}
