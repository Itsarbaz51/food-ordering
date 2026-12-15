"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";

const blank = { title: "", category: "ingredients", amount: "", expenseDate: new Date().toISOString().slice(0, 10), paymentMethod: "cash", vendor: "", description: "" };
const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export default function ExpensesManager() {
  const [expenses, setExpenses] = useState([]);
  const [form, setForm] = useState(blank);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/expenses", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to load expenses");
      setExpenses(result.data || []);
    } catch (err) { setError(err.message || "Unable to load expenses"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function submit(event) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const response = await fetch("/api/expenses", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, amount: Number(form.amount) }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to save expense");
      setForm({ ...blank, expenseDate: new Date().toISOString().slice(0, 10) }); setShowForm(false); await load();
    } catch (err) { setError(err.message || "Unable to save expense"); }
    finally { setSaving(false); }
  }

  async function remove(expense) {
    if (!window.confirm(`Delete ${expense.title}?`)) return;
    const response = await fetch(`/api/expenses/${expense._id}`, { method: "DELETE" });
    const result = await response.json();
    if (!response.ok) setError(result.message || "Unable to delete expense");
    else await load();
  }

  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const input = "mt-1 w-full rounded-xl border border-[#e5dfd4] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#e9582a]";
  const label = "block text-sm font-semibold text-[#56584e]";
  return <main className="px-5 py-7 sm:px-8"><div className="mx-auto max-w-6xl">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[.15em] text-[#e9582a]">Cost tracking</p><h1 className="mt-2 text-3xl font-black text-[#202219] sm:text-4xl">Expenses</h1><p className="mt-2 text-[#73746a]">Record operating costs for your restaurant reports.</p></div><button onClick={() => { setError(""); setShowForm(!showForm); }} className="inline-flex items-center gap-2 rounded-xl bg-[#e9582a] px-4 py-3 text-sm font-bold text-white"><Plus size={17} /> Add expense</button></header>
    {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {showForm && <form onSubmit={submit} className="mt-6 grid gap-4 rounded-2xl border border-[#eee5d7] bg-white p-5 sm:grid-cols-3"><label className={label}>Expense title<input required minLength={2} maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={input} /></label><label className={label}>Amount (₹)<input required type="number" min="0.01" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className={input} /></label><label className={label}>Date<input required type="date" value={form.expenseDate} onChange={(e) => setForm({ ...form, expenseDate: e.target.value })} className={input} /></label><label className={label}>Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={input}>{["ingredients", "rent", "salary", "utilities", "marketing", "maintenance", "other"].map((item) => <option key={item} value={item}>{item.replace("_", " ")}</option>)}</select></label><label className={label}>Payment method<select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })} className={input}>{["cash", "upi", "card", "bank_transfer"].map((item) => <option key={item} value={item}>{item.replace("_", " ")}</option>)}</select></label><label className={label}>Vendor (optional)<input maxLength={120} value={form.vendor} onChange={(e) => setForm({ ...form, vendor: e.target.value })} className={input} /></label><label className={`${label} sm:col-span-3`}>Notes<textarea maxLength={1000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className={input} /></label><div className="flex justify-end sm:col-span-3"><button disabled={saving} className="rounded-xl bg-[#202219] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{saving ? "Saving..." : "Save expense"}</button></div></form>}
    <div className="mt-6 flex items-center justify-between rounded-2xl border border-[#eee5d7] bg-white p-5"><div><p className="text-sm font-semibold text-[#73746a]">Recorded expenses</p><p className="mt-1 text-2xl font-black text-[#202219]">{money(total)}</p></div><p className="text-sm text-[#89877e]">{expenses.length} entries</p></div>
    <div className="mt-5 overflow-x-auto rounded-2xl border border-[#eee5d7] bg-white"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-[#faf8f3] text-xs uppercase tracking-wider text-[#89877e]"><tr>{["Expense", "Category", "Vendor", "Date", "Method", "Amount", ""].map((v) => <th key={v} className="px-5 py-4 font-bold">{v}</th>)}</tr></thead><tbody className="divide-y divide-[#f0eee9]">{loading ? <tr><td colSpan={7} className="px-5 py-16 text-center text-[#89877e]">Loading expenses...</td></tr> : expenses.length ? expenses.map((expense) => <tr key={expense._id}><td className="px-5 py-4 font-bold">{expense.title}</td><td className="px-5 py-4 capitalize">{expense.category}</td><td className="px-5 py-4">{expense.vendor || "—"}</td><td className="px-5 py-4">{new Date(expense.expenseDate).toLocaleDateString("en-IN")}</td><td className="px-5 py-4 capitalize">{expense.paymentMethod.replace("_", " ")}</td><td className="px-5 py-4 font-bold">{money(expense.amount)}</td><td className="px-5 py-4"><button onClick={() => remove(expense)} aria-label="Delete expense" className="rounded-lg p-2 text-[#b34a35] hover:bg-red-50"><Trash2 size={15} /></button></td></tr>) : <tr><td colSpan={7} className="px-5 py-16 text-center text-[#89877e]">No expenses recorded yet.</td></tr>}</tbody></table></div>
  </div></main>;
}
