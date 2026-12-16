"use client";

import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download, MessageCircle, Plus, Pencil, QrCode, Trash2, UsersRound, X } from "lucide-react";

const empty = { tableName: "", tableNumber: "", capacity: 4 };

export default function TableManager() {
  const [tables, setTables] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [restaurant, setRestaurant] = useState(null);
  const [qrPreview, setQrPreview] = useState(null);
  const [copied, setCopied] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/tables", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to load tables");
      setTables(result.data || []);
      setRestaurant(result.restaurant || null);
    } catch (err) { setError(err.message || "Unable to load tables"); }
    finally { setLoading(false); }
  }, []);
  // Load the authenticated restaurant tables when this client screen opens.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  function open(table = null) {
    setEditing(table);
    setForm(table ? { tableName: table.tableName, tableNumber: table.tableNumber, capacity: table.capacity } : empty);
    setShowForm(true); setError("");
  }

  async function save(event) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const response = await fetch(editing ? `/api/tables/${editing._id}` : "/api/tables", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, capacity: Number(form.capacity) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to save table");
      setShowForm(false); await load();
    } catch (err) { setError(err.message || "Unable to save table"); }
    finally { setSaving(false); }
  }

  async function deactivate(table) {
    if (!window.confirm(`Remove ${table.tableName}?`)) return;
    const response = await fetch(`/api/tables/${table._id}`, { method: "DELETE" });
    const result = await response.json();
    if (!response.ok) setError(result.message || "Unable to remove table");
    else await load();
  }

  async function showQr(table) {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || window.location.origin;
    const link = `${baseUrl.replace(/\/$/, "")}/r/${restaurant?.slug || ""}?table=${encodeURIComponent(table.tableNumber)}&qr=${encodeURIComponent(table.qrToken || "")}`;
    const qrDataUrl = await QRCode.toDataURL(link, { width: 720, margin: 2, errorCorrectionLevel: "H", color: { dark: "#202219", light: "#ffffff" } });
    const canvas = document.createElement("canvas");
    canvas.width = 820;
    canvas.height = 940;
    const context = canvas.getContext("2d");
    context.fillStyle = "#fffaf3";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#202219";
    context.font = "700 34px Arial";
    context.textAlign = "center";
    context.fillText(restaurant?.name || "Restaurant", canvas.width / 2, 58);
    context.fillStyle = "#e9582a";
    context.font = "700 28px Arial";
    context.fillText(`${table.tableName} · Table ${table.tableNumber}`, canvas.width / 2, 102);
    const qrImage = new Image();
    await new Promise((resolve, reject) => { qrImage.onload = resolve; qrImage.onerror = reject; qrImage.src = qrDataUrl; });
    context.drawImage(qrImage, 50, 140, 720, 720);
    context.fillStyle = "#73746a";
    context.font = "500 20px Arial";
    context.fillText("Scan to view menu and order", canvas.width / 2, 900);
    const dataUrl = canvas.toDataURL("image/png");
    setCopied(false);
    setQrPreview({ table, link, dataUrl });
  }

  async function copyLink() {
    if (!qrPreview) return;
    await navigator.clipboard.writeText(qrPreview.link);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  function shareOnWhatsApp() {
    if (!qrPreview) return;
    const message = `🍽️ ${restaurant?.name || "Restaurant"}\n\nWelcome! Scan or open this link to order from ${qrPreview.table.tableName} (Table ${qrPreview.table.tableNumber}).\n\n${qrPreview.link}\n\n✨ Your order will be sent directly to the kitchen.`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  }

  const input = "mt-1 w-full rounded-xl border border-[#e5dfd4] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#e9582a]";
  const label = "block text-sm font-semibold text-[#56584e]";
  const statusStyle = { available: "bg-[#edf3e6] text-[#54813e]", occupied: "bg-[#fff2d9] text-[#a86c17]", reserved: "bg-[#e9efff] text-[#4968b4]" };

  return <main className="px-5 py-7 sm:px-8"><div className="mx-auto max-w-6xl">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[.15em] text-[#e9582a]">Floor setup</p><h1 className="mt-2 text-3xl font-black text-[#202219] sm:text-4xl">Tables</h1><p className="mt-2 text-[#73746a]">Manage table labels, seating capacity, and current occupancy.</p></div><button onClick={() => open()} className="inline-flex items-center gap-2 rounded-xl bg-[#e9582a] px-4 py-3 text-sm font-bold text-white"><Plus size={17} /> Add table</button></header>
    <p className="mt-4 rounded-xl border border-[#f0d8bd] bg-[#fff7e7] px-4 py-3 text-sm text-[#77551b]">Give every table its own QR code. Customers scan it to open the menu with the correct table selected automatically.</p>
    {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {loading ? <p className="py-20 text-center text-sm text-[#89877e]">Loading tables...</p> : tables.length ? <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{tables.map((table) => <article key={table._id} className="rounded-2xl border border-[#eee5d7] bg-white p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-[#89877e]">Table {table.tableNumber}</p><h2 className="mt-1 text-xl font-black text-[#202219]">{table.tableName}</h2></div><span className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ${statusStyle[table.status] || "bg-[#f1ece2] text-[#56584e]"}`}>{table.status}</span></div><p className="mt-4 flex items-center gap-2 text-sm text-[#73746a]"><UsersRound size={16} /> {table.capacity} seats</p><button onClick={() => showQr(table)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#202219] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#34372b]"><QrCode size={17} /> Show table QR</button><div className="mt-3 flex gap-2 border-t border-[#f0eee9] pt-3"><button onClick={() => open(table)} className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-bold text-[#56584e] hover:bg-[#f6f2ea]"><Pencil size={14} /> Edit</button><button onClick={() => deactivate(table)} className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-bold text-[#b34a35] hover:bg-red-50"><Trash2 size={14} /> Remove</button></div></article>)}</div> : <div className="mt-6 rounded-2xl border border-dashed border-[#ded9cf] bg-white py-16 text-center"><p className="font-bold">No tables yet</p><p className="mt-2 text-sm text-[#89877e]">Add tables to keep track of your floor.</p></div>}
  </div>
  {qrPreview && <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#202219]/70 p-4"><section role="dialog" aria-modal="true" aria-label="Table QR preview" className="w-full max-w-lg overflow-hidden rounded-3xl bg-[#fffaf3] shadow-2xl"><div className="bg-[#202219] p-6 text-white sm:p-8"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-[#ffad8f]">Premium table ordering</p><h2 className="mt-2 text-2xl font-black">{qrPreview.table.tableName}</h2><p className="mt-1 text-sm text-white/60">Table {qrPreview.table.tableNumber} · Scan to order</p></div><button onClick={() => setQrPreview(null)} aria-label="Close QR preview" className="rounded-xl p-2 text-white/70 hover:bg-white/10"><X size={20} /></button></div></div><div className="p-6 sm:p-8"><div className="mx-auto w-fit rounded-3xl bg-white p-5 shadow-[0_12px_35px_rgba(32,34,25,.12)]"><img src={qrPreview.dataUrl} alt={`QR code for ${qrPreview.table.tableName}`} className="h-64 w-64 sm:h-72 sm:w-72" /></div><p className="mt-5 text-center text-sm font-semibold text-[#56584e]">Customers can scan this code to open the menu with their table selected.</p><div className="mt-4 rounded-2xl bg-[#f6f2ea] p-3 text-xs break-all text-[#73746a]">{qrPreview.link}</div><div className="mt-5 grid gap-2 sm:grid-cols-3"><button onClick={copyLink} className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#e5dfd4] px-3 py-3 text-sm font-bold text-[#202219] hover:border-[#e9582a]">{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? "Copied" : "Copy link"}</button><button onClick={shareOnWhatsApp} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25d366] px-3 py-3 text-sm font-bold text-white hover:bg-[#1da851]"><MessageCircle size={16} /> WhatsApp</button><a href={qrPreview.dataUrl} download={`table-${qrPreview.table.tableNumber}-${qrPreview.table.tableName.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase()}.png`} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#e9582a] px-3 py-3 text-sm font-bold text-white hover:bg-[#cf4821]"><Download size={16} /> Download</a></div></div></section></div>}
  {showForm && <div className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4"><section role="dialog" aria-modal="true" aria-label={editing ? "Edit table" : "Add table"} className="w-full max-w-md rounded-2xl bg-[#fffaf3] p-6 shadow-2xl"><div className="mb-5 flex items-center justify-between"><h2 className="text-xl font-black">{editing ? "Edit table" : "Add a table"}</h2><button onClick={() => setShowForm(false)} aria-label="Close" className="rounded-lg p-2 hover:bg-[#f1ece2]"><X size={18} /></button></div><form onSubmit={save} className="space-y-4"><label className={label}>Table name<input required minLength={1} maxLength={50} value={form.tableName} onChange={(e) => setForm({ ...form, tableName: e.target.value })} className={input} placeholder="Window booth" /></label><label className={label}>Table number<input required maxLength={20} value={form.tableNumber} onChange={(e) => setForm({ ...form, tableNumber: e.target.value })} className={input} placeholder="T-01" /></label><label className={label}>Seats<input type="number" min="1" max="100" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} className={input} /></label>{error && <p className="text-sm text-red-700">{error}</p>}<button disabled={saving} className="w-full rounded-xl bg-[#e9582a] px-5 py-3 font-bold text-white disabled:opacity-50">{saving ? "Saving..." : "Save table"}</button></form></section></div>}
  </main>;
}
