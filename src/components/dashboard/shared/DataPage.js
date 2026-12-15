"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";

const read = (record, path) => path.split(".").reduce((value, key) => value?.[key], record);
const rupees = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export default function DataPage({ title, eyebrow, description, endpoint, columns, searchKeys = [] }) {
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(endpoint, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to load records");
      setRecords(result.data || []);
      setError("");
    } catch (err) { setError(err.message || "Unable to load records"); }
    finally { setLoading(false); }
  }, [endpoint]);
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => records.filter((record) =>
    searchKeys.some((key) => String(read(record, key) || "").toLowerCase().includes(search.toLowerCase()))
  ), [records, search, searchKeys]);

  return (
    <main className="px-5 py-7 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[.15em] text-[#e9582a]">{eyebrow}</p><h1 className="mt-2 text-3xl font-black text-[#202219] sm:text-4xl">{title}</h1><p className="mt-2 text-[#73746a]">{description}</p></div><label className="flex w-full items-center gap-2 rounded-xl border border-[#e5dfd4] bg-white px-3.5 sm:w-72"><Search size={17} className="text-[#89877e]" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." className="w-full py-3 text-sm outline-none" />{search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="rounded-md p-1 text-[#89877e] hover:bg-[#f1ece2] hover:text-[#202219]"><X size={16} /></button>}</label></header>
        {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="mt-7 overflow-x-auto rounded-2xl border border-[#eee5d7] bg-white">
          <table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-[#faf8f3] text-xs uppercase tracking-wider text-[#89877e]"><tr>{columns.map((column) => <th key={column.key} className="px-5 py-4 font-bold">{column.label}</th>)}</tr></thead><tbody className="divide-y divide-[#f0eee9]">
            {loading ? <tr><td colSpan={columns.length} className="px-5 py-16 text-center text-[#89877e]">Loading...</td></tr> : filtered.length ? filtered.map((record) => <tr key={record._id || record.id} className="hover:bg-[#fffdf9]">{columns.map((column) => { const value = read(record, column.key); const dateField = /date|At$/.test(column.key); const amountField = /amount|spent|sales/i.test(column.key); const display = value == null || value === "" ? "—" : dateField ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : amountField ? rupees(value) : typeof value === "boolean" ? (value ? "Active" : "Inactive") : String(value).replaceAll("_", " "); return <td key={column.key} className="px-5 py-4 font-medium text-[#45473e]">{column.key.toLowerCase().includes("status") ? <span className="rounded-full bg-[#f1ece2] px-2.5 py-1 text-xs font-bold capitalize">{display}</span> : display}</td>; })}</tr>) : <tr><td colSpan={columns.length} className="px-5 py-16 text-center text-[#89877e]">No records found.</td></tr>}
          </tbody></table>
        </div>
        <p className="mt-3 text-xs text-[#89877e]">Showing {filtered.length} of {records.length} records</p>
      </div>
    </main>
  );
}
