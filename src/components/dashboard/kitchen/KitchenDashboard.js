"use client";

import { useCallback, useEffect, useState } from "react";

const ACTIONS = {
  pending: [{ label: "Accept Order", status: "confirmed" }],
  confirmed: [{ label: "Start Preparing", status: "preparing" }],
  preparing: [{ label: "Mark Ready", status: "ready" }],
  ready: [{ label: "Mark Served", status: "served" }],
  served: [{ label: "Complete Order", status: "completed" }],
};

const STATUS_STYLES = {
  pending: "bg-[#fff2d9] text-[#a86c17]",
  confirmed: "bg-[#e9efff] text-[#4968b4]",
  preparing: "bg-[#fff0e7] text-[#c94724]",
  ready: "bg-[#edf3e6] text-[#54813e]",
  served: "bg-[#f1ece2] text-[#56584e]",
  completed: "bg-[#f6f2ea] text-[#73746a]",
  cancelled: "bg-red-100 text-red-700",
};

const formatRemaining = (milliseconds) => {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, "0")}`;
};

export default function KitchenDashboard() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [filter, setFilter] = useState("active");
  const [error, setError] = useState("");
  const [clock, setClock] = useState(() => Date.now());
  const [selectedOrders, setSelectedOrders] = useState([]);
  const [editingTime, setEditingTime] = useState({});

  const fetchOrders = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/kitchen/orders?status=${filter}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load orders");
      }

      setOrders(data.orders || []);
      setSelectedOrders((current) => current.filter((id) => (data.orders || []).some((order) => order._id === id)));
      setError("");
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchOrders();

    const interval = setInterval(fetchOrders, 5000);

    return () => clearInterval(interval);
  }, [fetchOrders]);

  useEffect(() => {
    const interval = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const updateStatus = async (orderId, orderStatus, cancellationReason = "") => {
    try {
      setUpdatingId(orderId);

      const response = await fetch(`/api/kitchen/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderStatus, ...(orderStatus === "cancelled" ? { cancellationReason } : {}) }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Status update failed");
      }

      await fetchOrders();
    } catch (err) {
      alert(err.message || "Unable to update order");
    } finally {
      setUpdatingId(null);
    }
  };

  const updatePreparationTime = async (orderId, minutes) => {
    try {
      setUpdatingId(orderId);
      const response = await fetch(`/api/kitchen/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estimatedPreparationTime: Number(minutes) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Preparation time update failed");
      setEditingTime((current) => ({ ...current, [orderId]: undefined }));
      await fetchOrders();
    } catch (err) {
      alert(err.message || "Unable to update preparation time");
    } finally {
      setUpdatingId(null);
    }
  };

  const bulkUpdate = async (orderStatus) => {
    if (!selectedOrders.length) return;
    const reason = orderStatus === "cancelled" ? window.prompt(`Reason for cancelling ${selectedOrders.length} selected order(s):`) : "";
    if (orderStatus === "cancelled" && (!reason?.trim() || !window.confirm(`Cancel ${selectedOrders.length} selected order(s)? Pending payments will also be cancelled.`))) return;
    for (const orderId of selectedOrders) await updateStatus(orderId, orderStatus, reason.trim());
    setSelectedOrders([]);
  };

  const selectableOrders = orders.filter((order) => order.orderStatus === "pending");
  const allSelected = selectableOrders.length > 0 && selectableOrders.every((order) => selectedOrders.includes(order._id));

  return (
    <main className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Kitchen Dashboard</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage and update restaurant orders.
          </p>
        </div>

        <select
          value={filter}
          onChange={(event) => {
            setLoading(true);
            setFilter(event.target.value);
          }}
          className="rounded-lg border bg-white px-4 py-2"
        >
          <option value="active">Active Orders</option>
          <option value="pending">New Orders</option>
          <option value="confirmed">Accepted</option>
          <option value="preparing">Preparing</option>
          <option value="ready">Ready</option>
          <option value="served">Served</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
          <option value="all">All Orders</option>
        </select>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">
          {orders.length} order(s)
        </p>

        <div className="flex flex-wrap items-center gap-2">
        {selectedOrders.length > 0 && <><button type="button" onClick={() => bulkUpdate("confirmed")} className="rounded-lg bg-[#202219] px-3 py-2 text-sm font-bold text-white">Accept selected</button><button type="button" onClick={() => bulkUpdate("cancelled")} className="rounded-lg bg-red-600 px-3 py-2 text-sm font-bold text-white">Cancel selected</button></>}
        <button
          onClick={fetchOrders}
          className="rounded-lg border bg-white px-3 py-2 text-sm hover:bg-gray-50"
        >
          Refresh
        </button>
        </div>
      </div>

      {selectableOrders.length > 0 && <label className="flex items-center gap-2 text-sm font-semibold text-gray-600"><input type="checkbox" checked={allSelected} onChange={(event) => setSelectedOrders(event.target.checked ? selectableOrders.map((order) => order._id) : [])} /> Select all new/accepted orders</label>}

      {error && (
        <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="py-10 text-center text-gray-500">
          Loading orders...
        </p>
      ) : orders.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-white py-16 text-center">
          <h2 className="font-semibold">No orders found</h2>
          <p className="mt-1 text-sm text-gray-500">
            New orders will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {orders.map((order) => {
            const actions = ACTIONS[order.orderStatus] || [];
            const table = order.tableId;

            return (
              <article
                key={order._id}
                className="rounded-xl border bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    {selectableOrders.some((item) => item._id === order._id) && <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-gray-500"><input type="checkbox" checked={selectedOrders.includes(order._id)} onChange={(event) => setSelectedOrders((current) => event.target.checked ? [...new Set([...current, order._id])] : current.filter((id) => id !== order._id))} /> Select</label>}
                    <h2 className="text-lg font-bold">
                      #{order.orderNumber}
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                      {order.orderType === "delivery" ? "Delivery" : order.orderType === "takeaway" || (order.orderType === "dine_in" && !table) ? "Takeaway" : table ? `${table.tableName} · Table ${table.tableNumber}` : "Takeaway"}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                      STATUS_STYLES[order.orderStatus] ||
                      "bg-gray-100 text-gray-700"
                    }`}
                  >
                    {order.orderStatus}
                  </span>
                </div>

                {order.orderType === "delivery" && order.deliveryAddress && <p className="mt-3 rounded-lg bg-blue-50 p-3 text-sm text-blue-900"><strong>Delivery address:</strong> {order.deliveryAddress}</p>}
                {order.orderStatus === "cancelled" && order.cancellationReason && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800"><strong>Cancellation reason:</strong> {order.cancellationReason}</p>}

                {order.estimatedPreparationTime > 0 && <div className="mt-3 rounded-lg bg-orange-50 p-3 text-sm text-orange-900">
                  <div><strong>Preparation timer:</strong> {(() => { const remaining = new Date(order.createdAt).getTime() + Number(order.estimatedPreparationTime) * 60000 - clock; return remaining > 0 ? formatRemaining(remaining) : ["pending", "confirmed", "preparing"].includes(order.orderStatus) ? "Due now" : "Ready"; })()}</div>
                  {editingTime[order._id] === undefined ? <button type="button" onClick={() => setEditingTime((current) => ({ ...current, [order._id]: String(order.estimatedPreparationTime) }))} className="mt-2 text-xs font-semibold underline">Edit preparation time</button> : <div className="mt-2 flex flex-wrap items-center gap-2">
                    <label className="text-xs font-medium" htmlFor={`prep-time-${order._id}`}>Minutes</label>
                    <input id={`prep-time-${order._id}`} type="number" min="1" max="300" step="1" value={editingTime[order._id]} onChange={(event) => setEditingTime((current) => ({ ...current, [order._id]: event.target.value }))} className="w-20 rounded border border-orange-200 bg-white px-2 py-1 text-sm text-gray-900" />
                    <button type="button" disabled={updatingId === order._id} onClick={() => updatePreparationTime(order._id, editingTime[order._id])} className="rounded bg-orange-700 px-2 py-1 text-xs font-semibold text-white disabled:opacity-50">{updatingId === order._id ? "Saving..." : "Save"}</button>
                    <button type="button" disabled={updatingId === order._id} onClick={() => setEditingTime((current) => ({ ...current, [order._id]: undefined }))} className="px-2 py-1 text-xs underline">Cancel</button>
                  </div>}
                </div>}

                <div className="my-4 border-t" />

                <div className="space-y-3">
                  {order.items?.map((item, index) => (
                    <div
                      key={`${item.productId || item.name}-${index}`}
                      className="flex justify-between gap-3 text-sm"
                    >
                      <div>
                        <p className="font-medium">{item.name}</p>
                        {item.notes && (
                          <p className="mt-1 text-xs text-gray-500">
                            Note: {item.notes}
                          </p>
                        )}
                      </div>

                      <span className="shrink-0 font-semibold">
                        × {item.quantity}
                      </span>
                    </div>
                  ))}
                </div>

                {order.specialInstructions && (
                  <div className="mt-4 rounded-lg bg-yellow-50 p-3 text-sm text-yellow-900">
                    <strong>Special instructions:</strong>
                    <p className="mt-1">{order.specialInstructions}</p>
                  </div>
                )}

                <div className="mt-5 flex items-center justify-between border-t pt-4">
                  <div>
                    <p className="text-xs text-gray-500">Order total</p>
                    <p className="text-lg font-bold">
                      ₹{Number(order.totalAmount || 0).toFixed(2)}
                    </p>
                  </div>

                  {actions.map((action) => (
                    <button
                      key={action.status}
                      disabled={updatingId === order._id}
                      onClick={() =>
                        updateStatus(order._id, action.status)
                      }
                      className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                    >
                      {updatingId === order._id
                        ? "Updating..."
                        : action.label}
                    </button>
                  ))}
                  {actions.length > 0 && <button type="button" disabled={updatingId === order._id} onClick={() => { const reason = window.prompt("Reason for cancelling this order:"); if (reason?.trim() && window.confirm("Cancel this order? Any pending payment will also be cancelled.")) updateStatus(order._id, "cancelled", reason.trim()); }} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 disabled:opacity-50">Cancel</button>}
                </div>

                {order.createdAt && (
                  <p className="mt-3 text-xs text-gray-400">
                    Placed: {new Date(order.createdAt).toLocaleString()}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
