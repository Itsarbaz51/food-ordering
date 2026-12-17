"use client";

import { useCallback, useEffect, useState } from "react";
import { BarChart3, IndianRupee, ShoppingBag, Users } from "lucide-react";

const dateInput = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const today = new Date();
const firstOfMonth = dateInput(new Date(today.getFullYear(), today.getMonth(), 1));
const todayString = dateInput(today);
const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export default function ReportsDashboard() {
  const [from, setFrom] = useState(firstOfMonth);
  const [to, setTo] = useState(todayString);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query = from && to ? `from=${from}&to=${to}` : "all=true";
      const response = await fetch(`/api/reports?${query}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to load report");
      setReport(result.data); setError("");
    } catch (err) { setError(err.message || "Unable to load report"); }
    finally { setLoading(false); }
  }, [from, to]);
  // The report request synchronizes this client view with the selected date range.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);
  function setToday() { const value = dateInput(new Date()); setFrom(value); setTo(value); }
  function setAllTime() { setFrom(""); setTo(""); }

  const cards = report ? [
    { label: "Orders", value: report.summary.orders, icon: ShoppingBag, labelClass: "text-[#54813e]", iconClass: "bg-[#edf3e6] text-[#54813e]" },
    { label: "Sales", value: money(report.summary.sales), icon: IndianRupee, labelClass: "text-[#a86c17]", iconClass: "bg-[#fff2d9] text-[#a86c17]" },
    { label: "Expenses", value: money(report.summary.expenses), icon: BarChart3, labelClass: "text-[#c94724]", iconClass: "bg-[#fff0e7] text-[#c94724]" },
    { label: "Customers", value: report.summary.customers, icon: Users, labelClass: "text-[#5b6fae]", iconClass: "bg-[#edf0ff] text-[#5b6fae]" },
    { label: "Paid payments", value: report.summary.paidOrders, detail: money(report.summary.paidSales), icon: IndianRupee, labelClass: "text-[#54813e]", detailClass: "text-[#54813e]", iconClass: "bg-[#edf3e6] text-[#54813e]" },
    { label: "Pending payments", value: report.summary.pendingPayments, detail: money(report.summary.pendingSales), icon: IndianRupee, labelClass: "text-[#e9582a]", detailClass: "text-[#e9582a]", iconClass: "bg-[#fff0e7] text-[#e9582a]" },
    { label: "Cancelled orders", value: report.summary.cancelledOrders, detail: `${money(report.summary.cancelledAmount)} cancelled amount`, icon: ShoppingBag, labelClass: "text-red-700", detailClass: "text-red-700", iconClass: "bg-red-50 text-red-700" },
  ] : [];
  return <main className="px-5 py-7 sm:px-8"><div className="mx-auto max-w-6xl">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[.15em] text-[#e9582a]">Business overview</p><h1 className="mt-2 text-3xl font-black text-[#202219] sm:text-4xl">Reports</h1><p className="mt-2 text-[#73746a]">Review sales and recorded expenses for a date range.</p></div><div className="flex flex-wrap items-end gap-2"><label className="text-xs font-bold text-[#73746a]">From<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="mt-1 block rounded-xl border border-[#e5dfd4] bg-white px-3 py-2.5 text-sm text-[#202219]" /></label><label className="text-xs font-bold text-[#73746a]">To<input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="mt-1 block rounded-xl border border-[#e5dfd4] bg-white px-3 py-2.5 text-sm text-[#202219]" /></label><button type="button" onClick={setToday} className="rounded-xl bg-[#202219] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#34372b]">Today</button><button type="button" onClick={setAllTime} className="rounded-xl border border-[#e5dfd4] bg-white px-4 py-2.5 text-sm font-bold text-[#56584e] hover:bg-[#f6f2ea]">All time</button><button type="button" onClick={setAllTime} className="rounded-xl border border-[#e5dfd4] bg-white px-4 py-2.5 text-sm font-bold text-[#56584e] hover:bg-[#f6f2ea]">Clear filters</button></div></header>
    {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {loading ? <p className="py-20 text-center text-sm text-[#89877e]">Loading report...</p> : report && <>
      <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{cards.map(({ label, value, detail, labelClass, detailClass, iconClass, icon: Icon }) => <article key={label} className="rounded-2xl border border-[#eee5d7] bg-white p-5"><span className={`grid h-11 w-11 place-items-center rounded-xl ${iconClass}`}><Icon size={20} /></span><p className={`mt-5 text-sm font-semibold ${labelClass}`}>{label}</p><p className="mt-1 text-2xl font-black text-[#202219]">{value}</p>{detail && <p className={`mt-1 text-xs font-semibold ${detailClass || labelClass}`}>{detail}</p>}</article>)}</section>
      <section className="mt-5 rounded-2xl border border-[#eee5d7] bg-white p-5 sm:p-7"><div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-xl font-black">Sales / receipts</h2><p className="mt-1 text-sm text-[#73746a]">Gross sales shown separately. Recorded expenses are not deducted.</p></div><p className="text-3xl font-black text-[#202219]">{money(report.summary.netBeforeProductCosts)}</p></div><div className="mt-6 grid gap-2">{report.days.map((day) => <div key={day.date} className="grid grid-cols-[90px_1fr_auto] items-center gap-3 text-sm"><span className="text-[#73746a]">{new Date(`${day.date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span><div className="h-3 overflow-hidden rounded-full bg-[#f1ece2]"><div className="h-full rounded-full bg-[#e9582a]" style={{ width: `${Math.max(3, (day.sales / Math.max(...report.days.map((item) => item.sales), 1)) * 100)}%` }} /></div><span className="w-24 text-right font-bold">{money(day.sales)}</span></div>)}</div>{report.days.length === 0 && <p className="mt-6 text-sm text-[#89877e]">No orders in this date range.</p>}</section>
      <div className="mt-4 flex flex-wrap gap-3 text-sm"><span className="rounded-xl bg-[#edf3e6] px-4 py-3 text-[#54813e]">Paid payments: <strong >{report.summary.paidOrders}</strong> · <strong>{money(report.summary.paidSales)}</strong></span><span className="rounded-xl bg-[#fff0e7] px-4 py-3 text-[#c94724]">Pending payments: <strong>{report.summary.pendingPayments}</strong> · <strong>{money(report.summary.pendingSales)}</strong></span></div>
    </>}
  </div></main>;
}
