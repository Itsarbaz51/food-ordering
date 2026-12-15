"use client";

import { useCallback, useEffect, useState } from "react";

export default function ReadyOrdersBoard({ restaurantSlug }) {
  const [board, setBoard] = useState({ restaurantName: "", orders: [] });
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/public/orders/${encodeURIComponent(restaurantSlug)}/ready`,
        { cache: "no-store" }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to load ready orders");
      setBoard(data);
      setError("");
    } catch (err) {
      setError(err.message || "Unable to load ready orders");
    }
  }, [restaurantSlug]);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 5000);
    return () => clearInterval(interval);
  }, [refresh]);

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-10 text-white sm:px-10">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-white/15 pb-6">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-orange-400">
              Order Pickup
            </p>
            <h1 className="mt-2 text-3xl font-bold sm:text-5xl">
              {board.restaurantName || "Ready Orders"}
            </h1>
          </div>
          <div className="rounded-full bg-green-400/15 px-4 py-2 text-sm font-semibold text-green-300">
            {board.orders.length} ready
          </div>
        </header>

        {error ? (
          <p className="mt-10 rounded-xl bg-red-400/10 p-5 text-red-200">{error}</p>
        ) : board.orders.length === 0 ? (
          <section className="grid min-h-[55vh] place-items-center text-center">
            <div>
              <p className="text-2xl font-semibold sm:text-4xl">No orders ready yet</p>
              <p className="mt-3 text-white/60">Ready orders will appear here.</p>
            </div>
          </section>
        ) : (
          <section className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {board.orders.map((order) => (
              <article
                key={order._id}
                className="rounded-2xl border border-green-300/30 bg-green-300/10 p-5 text-center sm:p-8"
              >
                <p className="text-sm font-semibold uppercase tracking-widest text-green-300">
                  Ready
                </p>
                <p className="mt-3 break-all text-2xl font-black sm:text-4xl">
                  {order.orderNumber}
                </p>
              </article>
            ))}
          </section>
        )}
        <p className="mt-8 text-center text-xs text-white/40">
          This screen refreshes automatically.
        </p>
      </div>
    </main>
  );
}
