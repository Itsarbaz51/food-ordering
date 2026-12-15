"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { FileText, Search, X } from "lucide-react";
import { OrderReceipt } from "@/components/dashboard/payments/PaymentsManager";

const read = (record, path) => path.split(".").reduce((value, key) => value?.[key], record);
const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const orderTypeLabel = (order) => {
  if (order.orderType === "delivery") return "Delivery";
  if (order.orderType === "takeaway" || (order.orderType === "dine_in" && !order.tableId)) return "Takeaway";
  return "Dine-in";
};

export default function OrdersHistoryManager() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/orders?status=all", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to load orders");
      setOrders(result.data || []);
      setError("");
    } catch (err) { setError(err.message || "Unable to load orders"); }
    finally { setLoading(false); }
  }, []);

  // Load the authenticated order history for this client screen.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => orders.filter((order) => ["orderNumber", "customerName", "customerPhone", "tableId.tableName", "tableId.tableNumber", "orderType"].some((key) => String(read(order, key) || "").toLowerCase().includes(search.toLowerCase()))), [orders, search]);

  function paymentFor(order) {
    return { orderId: order, amount: order.totalAmount, method: order.paymentMethod, status: order.paymentStatus, transactionId: order.paymentReference || "", createdAt: order.createdAt };
  }

  return <main className="px-5 py-7 sm:px-8"><div className="mx-auto max-w-6xl"><header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[.15em] text-[#e9582a]">Order history</p><h1 className="mt-2 text-3xl font-black text-[#202219] sm:text-4xl">All orders</h1><p className="mt-2 text-[#73746a]">Search orders, view customer receipts, and print invoices.</p></div><label className="flex w-full items-center gap-2 rounded-xl border border-[#e5dfd4] bg-white px-3.5 sm:w-72"><Search size={17} className="text-[#89877e]" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search orders..." className="w-full py-3 text-sm outline-none" />{search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="rounded-md p-1 text-[#89877e] hover:bg-[#f1ece2]"><X size={16} /></button>}</label></header>{error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}<div className="mt-7 overflow-x-auto rounded-2xl border border-[#eee5d7] bg-white"><table className="w-full min-w-[980px] text-left text-sm"><thead className="bg-[#faf8f3] text-xs uppercase tracking-wider text-[#89877e]"><tr>{["Order", "Type", "Table", "Customer", "Preparation", "Payment", "Total", "Placed", "Invoice"].map((label) => <th key={label} className="px-5 py-4 font-bold">{label}</th>)}</tr></thead><tbody className="divide-y divide-[#f0eee9]">{loading ? <tr><td colSpan={9} className="px-5 py-16 text-center text-[#89877e]">Loading orders...</td></tr> : filtered.length ? filtered.map((order) => <tr key={order._id} className="hover:bg-[#fffdf9]"><td className="px-5 py-4 font-bold">{order.orderNumber}</td><td className="px-5 py-4">{orderTypeLabel(order)}</td><td className="px-5 py-4">{order.tableId ? `${order.tableId.tableName} · ${order.tableId.tableNumber}` : "—"}</td><td className="px-5 py-4">{order.customerName}<p className="text-xs text-[#89877e]">{order.customerPhone}</p></td><td className="px-5 py-4 capitalize">{order.orderStatus}</td><td className="px-5 py-4 capitalize">{order.paymentStatus}</td><td className="px-5 py-4 font-bold">{money(order.totalAmount)}</td><td className="px-5 py-4">{new Date(order.createdAt).toLocaleDateString("en-IN")}</td><td className="px-5 py-4"><button type="button" onClick={() => setReceipt(paymentFor(order))} className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5dfd4] px-3 py-2 text-xs font-bold text-[#202219] hover:border-[#e9582a] hover:text-[#e9582a]"><FileText size={14} />View / Print</button></td></tr>) : <tr><td colSpan={9} className="px-5 py-16 text-center text-[#89877e]">No orders found.</td></tr>}</tbody></table></div><p className="mt-3 text-xs text-[#89877e]">Showing {filtered.length} of {orders.length} orders</p>{receipt && <OrderReceipt payment={receipt} onClose={() => setReceipt(null)} />}</div></main>;
}
