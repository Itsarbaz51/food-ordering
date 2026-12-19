"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Eye, EyeOff, Plus, Search, X } from "lucide-react";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

export default function AdminConsolePage({ kind }) {
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState("");
  const [expiryDates, setExpiryDates] = useState({});
  const [missingSubscriptions, setMissingSubscriptions] = useState([]);
  const [showMissingSubscriptions, setShowMissingSubscriptions] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [billingSettings, setBillingSettings] = useState({
    subscriptionPlans: [],
    subscriptionTaxPercent: 2,
    subscriptionGstPercent: 18,
  });
  const [savingBilling, setSavingBilling] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "",
    restaurantName: "",
    email: "",
    phone: "",
    password: "",
  });
  const config = {
    restaurants: {
      title: "Restaurants",
      subtitle: "Control restaurant availability and plan access.",
      endpoint: "/api/admin/restaurants",
    },
    users: {
      title: "Platform users",
      subtitle: "Manage restaurant owner and staff accounts.",
      endpoint: "/api/admin/users",
    },
    subscriptions: {
      title: "Subscriptions",
      subtitle: "Set plans, billing status, and access end dates.",
      endpoint: "/api/admin/subscriptions",
    },
    orders: {
      title: "Platform orders",
      subtitle: "Review orders across every restaurant.",
      endpoint: "/api/admin/orders",
    },
  }[kind];

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(config.endpoint, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.message || "Unable to load platform data");
      const nextRecords = result.data || [];
      setRecords(nextRecords);
      setMissingSubscriptions(result.missingSubscriptions || []);
      setExpiryDates(
        Object.fromEntries(
          nextRecords.map((item) => [
            item._id,
            item.endDate
              ? new Date(item.endDate).toISOString().slice(0, 10)
              : "",
          ]),
        ),
      );
      setError("");
    } catch (err) {
      setError(err.message || "Unable to load data");
    } finally {
      setLoading(false);
    }
  }, [config.endpoint]);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (kind === "subscriptions")
      fetch("/api/admin/billing-settings", { cache: "no-store" })
        .then((response) => response.json())
        .then((result) => {
          if (result.success) setBillingSettings(result.data);
        })
        .catch(() => {});
  }, [kind]);

  async function saveBillingSettings(event) {
    event.preventDefault();
    setSavingBilling(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/billing-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscriptionPlans: billingSettings.subscriptionPlans,
          subscriptionTaxPercent: billingSettings.subscriptionTaxPercent,
          subscriptionGstPercent: billingSettings.subscriptionGstPercent,
        }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.message || "Unable to save billing settings");
      setBillingSettings(result.data);
      setNotice("Subscription pricing and tax settings saved.");
    } catch (err) {
      setError(err.message || "Unable to save billing settings");
    } finally {
      setSavingBilling(false);
    }
  }

  const visible = useMemo(
    () =>
      records.filter((item) => {
        const text = [
          item.name,
          item.email,
          item.slug,
          item.ownerId?.name,
          item.restaurantId?.name,
          item.orderNumber,
          item.role,
          item.status,
        ]
          .join(" ")
          .toLowerCase();
        return text.includes(search.toLowerCase());
      }),
    [records, search],
  );

  async function update(url, body, id) {
    setWorking(id);
    setError("");
    try {
      const response = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Update failed");
      await load();
    } catch (err) {
      setError(err.message || "Update failed");
    } finally {
      setWorking("");
    }
  }

  async function createSubscription(restaurant) {
    setWorking(restaurant._id);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restaurantId: restaurant._id }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.message || "Unable to create subscription");
      setNotice(
        `A 14-day trial subscription is ready for ${restaurant.name}. You can now edit its expiry and status below.`,
      );
      await load();
    } catch (err) {
      setError(err.message || "Unable to create subscription");
    } finally {
      setWorking("");
    }
  }

  async function createRecord(event) {
    event.preventDefault();
    setWorking("create");
    setError("");
    setNotice("");
    try {
      const response = await fetch(config.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(createForm),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Create failed");
      setCreateForm({
        name: "",
        restaurantName: "",
        email: "",
        phone: "",
        password: "",
      });
      setShowCreatePassword(false);
      setShowCreate(false);
      setNotice(
        result.welcomeEmail?.sent
          ? "Restaurant created and welcome email sent."
          : "Restaurant created. Welcome email was not sent because SMTP is not configured.",
      );
      await load();
    } catch (err) {
      setError(err.message || "Create failed");
    } finally {
      setWorking("");
    }
  }

  const input =
    "mt-1 w-full rounded-xl border border-[#e5dfd4] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#e9582a]";

  return (
    <main className="w-full bg-[#fffaf3] py-7 text-[#202219]">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-[.15em] text-[#e9582a]">
            Platform control
          </p>
          <h1 className="mt-2 text-3xl font-black text-[#202219] sm:text-4xl">
            {config.title}
          </h1>
          <p className="mt-2 text-[#73746a]">{config.subtitle}</p>
        </div>
        {kind === "restaurants" && (
          <button
            type="button"
            onClick={() => {
              setShowCreate(true);
              setError("");
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-[#e9582a] px-4 py-3 text-sm font-bold text-white hover:bg-[#cf4821]"
          >
            <Plus size={17} /> Add restaurant
          </button>
        )}
      </header>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm font-semibold text-[#73746a]">
          {records.length} records
        </p>
        <label className="flex w-full items-center gap-2 rounded-xl border border-[#e5dfd4] bg-white px-3.5 sm:w-80">
          <Search size={17} className="text-[#89877e]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            className="w-full py-3 text-sm outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="rounded-md p-1 text-[#89877e] hover:bg-[#f1ece2] hover:text-[#202219]"
            >
              <X size={16} />
            </button>
          )}
        </label>
      </div>
      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="mt-4 rounded-xl bg-[#edf3e6] p-3 text-sm font-semibold text-[#54813e]"
        >
          {notice}
        </p>
      )}
      {kind === "subscriptions" && missingSubscriptions.length > 0 && showMissingSubscriptions && (
        <section className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <div className="flex items-start justify-between gap-4"><h2 className="font-black">Restaurants without a subscription</h2><button type="button" onClick={() => setShowMissingSubscriptions(false)} className="rounded-lg border border-amber-300 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100">Hide</button></div>
          <p className="mt-1 text-sm text-[#73746a]">
            Create a trial record first; then manage its expiry and access in
            the subscriptions table.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {missingSubscriptions.map((restaurant) => (
              <div
                key={restaurant._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-100 bg-white p-3"
              >
                <div>
                  <p className="font-bold">{restaurant.name}</p>
                  <p className="text-xs text-[#89877e]">{restaurant.slug}</p>
                </div>
                <button
                  type="button"
                  disabled={working === restaurant._id}
                  onClick={() => createSubscription(restaurant)}
                  className="rounded-lg bg-[#e9582a] px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                >
                  {working === restaurant._id ? "Creating..." : "Create trial"}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
      {kind === "subscriptions" && missingSubscriptions.length > 0 && !showMissingSubscriptions && (
        <button type="button" onClick={() => setShowMissingSubscriptions(true)} className="mt-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-bold text-amber-800 hover:bg-amber-100">Show restaurants without a subscription</button>
      )}
      {kind === "subscriptions" && (
        <form
          onSubmit={saveBillingSettings}
          className="mt-5 rounded-2xl border border-[#eee5d7] bg-white p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-black">Subscription plans</h2>
              <p className="mt-1 text-sm text-[#73746a]">
                Set plan prices, choose the popular badge, and control which
                plans customers can buy.
              </p>
            </div>
            <span className="rounded-full bg-[#fff2e8] px-3 py-1.5 text-xs font-bold text-[#bd502c]">
              New Razorpay checkouts
            </span>
          </div>
          <button type="button" onClick={() => setBillingSettings((current) => ({ ...current, subscriptionPlans: [...current.subscriptionPlans, { plan: "", amount: 0, durationDays: 30, isActive: true, isPopular: false, onlyNewUsers: false }] }))} className="mt-4 rounded-xl border border-[#e9582a] px-4 py-2.5 text-sm font-bold text-[#e9582a]">Add plan</button>
          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            {(billingSettings.subscriptionPlans || []).map((plan, index) => (
              <section
                key={index}
                className={`relative rounded-2xl border p-5 transition ${plan.isPopular ? "border-[#e9582a] bg-[#fff8f3] shadow-lg shadow-orange-100" : "border-[#eee5d7] bg-[#fffdfa]"}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[.14em] text-[#89877e]">{`${plan.durationDays} day${Number(plan.durationDays) === 1 ? "" : "s"} access`}</p>
                    <input value={plan.plan} placeholder="Plan name" onChange={(event) => setBillingSettings((current) => ({ ...current, subscriptionPlans: current.subscriptionPlans.map((item, itemIndex) => itemIndex === index ? { ...item, plan: event.target.value } : item) }))} className={input} />
                  </div>
                  {plan.isPopular && (
                    <span className="rounded-full bg-[#e9582a] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-white">
                      Popular
                    </span>
                  )}
                </div>
                <label className="mt-5 block text-sm font-bold">
                  Price (₹)
                  <input
                    type="number"
                    min="0"
                    max="1000000"
                    step="0.01"
                    value={plan.amount}
                    onChange={(event) =>
                      setBillingSettings((current) => ({
                        ...current,
                        subscriptionPlans: current.subscriptionPlans.map(
                          (item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, amount: event.target.value }
                              : item,
                        ),
                      }))
                    }
                    className={input}
                  />
                </label>
                <label className="mt-4 block text-sm font-bold">
                  Access duration (days)
                  <span className="mt-1 block text-xs font-normal text-[#89877e]">
                    Set the number of days for this plan.
                  </span>
                  <input
                    type="number"
                    step="1"
                    value={plan.durationDays}
                    onChange={(event) =>
                      setBillingSettings((current) => ({
                        ...current,
                        subscriptionPlans: current.subscriptionPlans.map(
                          (item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, durationDays: event.target.value }
                              : item,
                        ),
                      }))
                    }
                    className={input}
                  />
                </label>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#eee5d7] pt-4">
                  <label className="inline-flex items-center gap-2 text-sm font-bold">
                    <input
                      type="checkbox"
                      checked={plan.isActive}
                      onChange={(event) =>
                        setBillingSettings((current) => ({
                          ...current,
                          subscriptionPlans: current.subscriptionPlans.map(
                            (item, itemIndex) =>
                              itemIndex === index
                                ? {
                                    ...item,
                                    isActive: event.target.checked,
                                    isPopular: event.target.checked
                                      ? item.isPopular
                                      : false,
                                  }
                                : item,
                          ),
                        }))
                      }
                      className="h-4 w-4 accent-[#e9582a]"
                    />
                    {plan.isActive ? "Active" : "Inactive"}
                  </label>
                  <button type="button" onClick={() => setBillingSettings((current) => ({ ...current, subscriptionPlans: current.subscriptionPlans.filter((_, itemIndex) => itemIndex !== index) }))} className="text-xs font-bold text-red-600">Remove</button>
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-[#e9582a]"><input type="checkbox" checked={plan.onlyNewUsers === true} onChange={(event) => setBillingSettings((current) => ({ ...current, subscriptionPlans: current.subscriptionPlans.map((item, itemIndex) => itemIndex === index ? { ...item, onlyNewUsers: event.target.checked } : item) }))} />Only new users</label>
                  <button
                    type="button"
                    disabled={!plan.isActive}
                    onClick={() =>
                      setBillingSettings((current) => ({
                        ...current,
                        subscriptionPlans: current.subscriptionPlans.map(
                          (item) => ({
                            ...item,
                            isPopular: item.plan === plan.plan,
                          }),
                        ),
                      }))
                    }
                    className="text-xs font-bold text-[#e9582a] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {plan.isPopular ? "Popular plan ✓" : "Mark popular"}
                  </button>
                </div>
              </section>
            ))}
          </div>
          <div className="mt-5 grid gap-4 rounded-xl bg-[#faf8f3] p-4 sm:grid-cols-2">
            <label className="text-sm font-bold">
              Tax (%)
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={billingSettings.subscriptionTaxPercent}
                onChange={(e) =>
                  setBillingSettings({
                    ...billingSettings,
                    subscriptionTaxPercent: e.target.value,
                  })
                }
                className={input}
              />
            </label>
            <label className="text-sm font-bold">
              GST on tax (%)
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={billingSettings.subscriptionGstPercent}
                onChange={(e) =>
                  setBillingSettings({
                    ...billingSettings,
                    subscriptionGstPercent: e.target.value,
                  })
                }
                className={input}
              />
            </label>
          </div>
          <div className="mt-5 flex justify-end">
            <button
              disabled={savingBilling}
              className="rounded-xl bg-[#e9582a] px-5 py-3 text-sm font-bold text-white shadow-md shadow-orange-100 disabled:opacity-50"
            >
              {savingBilling ? "Saving..." : "Save subscription plans"}
            </button>
          </div>
        </form>
      )}
      {showCreate && kind === "restaurants" && (
        <div className="mt-5 rounded-2xl border border-[#eee5d7] bg-white p-5 sm:p-6">
          <p className="mb-4 text-sm font-semibold text-[#73746a]">
            Restaurant owner account will be created automatically with the
            Owner role.
          </p>
          <form onSubmit={createRecord} className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-bold">
              Owner name
              <input
                required
                minLength={2}
                value={createForm.name}
                onChange={(e) =>
                  setCreateForm({ ...createForm, name: e.target.value })
                }
                className={input}
              />
            </label>
            <label className="text-sm font-bold">
              Owner email
              <input
                required
                type="email"
                value={createForm.email}
                onChange={(e) =>
                  setCreateForm({ ...createForm, email: e.target.value })
                }
                className={input}
              />
            </label>
            <label className="text-sm font-bold">
              Owner phone
              <input
                value={createForm.phone}
                maxLength={10}
                onChange={(e) =>
                  setCreateForm({ ...createForm, phone: e.target.value })
                }
                className={input}
              />
            </label>
            <label className="text-sm font-bold">
              Owner password
              <span className="mt-1 flex items-center rounded-xl border border-[#e5dfd4] bg-white px-3 focus-within:border-[#e9582a]">
                <input
                  required
                  minLength={8}
                  type={showCreatePassword ? "text" : "password"}
                  value={createForm.password}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, password: e.target.value })
                  }
                  className="w-full bg-transparent py-2.5 text-sm outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowCreatePassword((visible) => !visible)}
                  aria-label={
                    showCreatePassword ? "Hide password" : "Show password"
                  }
                  className="rounded-lg p-1 text-[#89877e] hover:bg-[#f1ece2] hover:text-[#202219]"
                >
                  {showCreatePassword ? (
                    <EyeOff size={17} />
                  ) : (
                    <Eye size={17} />
                  )}
                </button>
              </span>
            </label>
            <label className="text-sm font-bold sm:col-span-2">
              Restaurant name
              <input
                required
                minLength={2}
                value={createForm.restaurantName}
                onChange={(e) =>
                  setCreateForm({
                    ...createForm,
                    restaurantName: e.target.value,
                  })
                }
                className={input}
              />
            </label>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-xl border px-4 py-2.5 text-sm font-bold"
              >
                Cancel
              </button>
              <button
                disabled={working === "create"}
                className="rounded-xl bg-[#e9582a] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
              >
                {working === "create" ? "Creating..." : "Create restaurant"}
              </button>
            </div>
          </form>
        </div>
      )}
      <div className="mt-5 overflow-x-auto rounded-2xl border border-[#eee5d7] bg-white">
        {kind === "restaurants" && (
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-[#faf8f3] text-xs uppercase text-[#89877e]">
              <tr>
                {[
                  "Restaurant",
                  "Owner",
                  "Plan",
                  "Access",
                  "Customer menu",
                  "Action",
                ].map((s) => (
                  <th key={s} className="px-4 py-4">
                    {s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0eee9]">
              {loading ? (
                <Loading />
              ) : (
                visible.map((item) => (
                  <tr key={item._id}>
                    <td className="px-4 py-4">
                      <p className="font-bold">{item.name}</p>
                      <p className="text-xs text-[#89877e]">{item.slug}</p>
                    </td>
                    <td className="px-4 py-4">
                      {item.ownerId?.name}
                      <p className="text-xs text-[#89877e]">
                        {item.ownerId?.email}
                      </p>
                    </td>
                    <td className="px-4 py-4 capitalize">
                      {item.subscriptionStatus}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-bold ${item.isActive ? "bg-[#edf3e6] text-[#54813e]" : "bg-red-50 text-red-700"}`}
                      >
                        {item.isActive ? "Enabled" : "Disabled"}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <a
                        href={`/r/${item.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-[#e9582a]"
                      >
                        Open menu
                      </a>
                    </td>
                    <td className="px-4 py-4">
                      <button
                        disabled={working === item._id}
                        onClick={() =>
                          update(
                            `/api/admin/restaurants/${item._id}`,
                            { isActive: !item.isActive },
                            item._id,
                          )
                        }
                        className="rounded-lg border px-3 py-2 text-xs font-bold"
                      >
                        {item.isActive ? "Disable" : "Enable"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
        {kind === "users" && (
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-[#faf8f3] text-xs uppercase text-[#89877e]">
              <tr>
                {["User", "Restaurant", "Role", "Access", "Action"].map((s) => (
                  <th key={s} className="px-4 py-4">
                    {s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0eee9]">
              {loading ? (
                <Loading />
              ) : (
                visible.map((item) => (
                  <tr key={item._id}>
                    <td className="px-4 py-4">
                      <p className="font-bold">{item.name}</p>
                      <p className="text-xs text-[#89877e]">
                        {item.email} · {item.phone}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      {item.restaurantId?.name || "—"}
                    </td>
                    <td className="px-4 py-4">
                      <select
                        value={item.role}
                        disabled={working === item._id}
                        onChange={(e) =>
                          update(
                            `/api/admin/users/${item._id}`,
                            { role: e.target.value },
                            item._id,
                          )
                        }
                        className="rounded-lg border px-2 py-2 capitalize"
                      >
                        <option value="owner">Owner</option>
                        <option value="manager">Manager</option>
                        <option value="waiter">Waiter</option>
                        <option value="kitchen">Kitchen</option>
                        <option value="cashier">Cashier</option>
                      </select>
                    </td>
                    <td className="px-4 py-4">
                      {item.isActive ? "Enabled" : "Disabled"}
                    </td>
                    <td className="px-4 py-4">
                      <button
                        disabled={working === item._id}
                        onClick={() =>
                          update(
                            `/api/admin/users/${item._id}`,
                            { isActive: !item.isActive },
                            item._id,
                          )
                        }
                        className="rounded-lg border px-3 py-2 text-xs font-bold"
                      >
                        {item.isActive ? "Disable" : "Enable"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
        {kind === "subscriptions" && (
          <table className="w-full min-w-[1050px] text-left text-sm">
            <thead className="bg-[#faf8f3] text-xs uppercase text-[#89877e]">
              <tr>
                {[
                  "Restaurant",
                  "Plan",
                  "Status",
                  "Amount",
                  "Current end",
                  "Set expiry",
                  "Admin action",
                ].map((s) => (
                  <th key={s} className="px-4 py-4">
                    {s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0eee9]">
              {loading ? (
                <Loading />
              ) : (
                visible.map((item) => (
                  <tr key={item._id}>
                    <td className="px-4 py-4 font-bold">
                      {item.restaurantId?.name || "Restaurant removed"}
                    </td>
                    <td className="px-4 py-4">
                      <input
                        value={item.plan}
                        disabled={working === item._id}
                        onChange={(event) =>
                          update(
                            `/api/admin/subscriptions/${item._id}`,
                            { plan: event.target.value },
                            item._id,
                          )
                        }
                        className="rounded-lg border border-[#e5dfd4] bg-white px-2 py-2 text-xs capitalize"
                      />
                    </td>
                    <td className="px-4 py-4 capitalize">{item.status}</td>
                    <td className="px-4 py-4">
                      {money(item.amount)}
                      {subscriptionDurationLabel(item)}
                    </td>
                    <td className="px-4 py-4">
                      {new Date(item.endDate).toLocaleDateString("en-IN")}
                    </td>
                    <td className="px-4 py-4">
                      <input
                        type="date"
                        value={expiryDates[item._id] || ""}
                        onChange={(event) =>
                          setExpiryDates((current) => ({
                            ...current,
                            [item._id]: event.target.value,
                          }))
                        }
                        className="rounded-lg border border-[#e5dfd4] px-2 py-2 text-xs"
                        aria-label={`Expiry date for ${item.restaurantId?.name || "subscription"}`}
                      />
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap gap-2">
                        <button
                          disabled={
                            working === item._id || !expiryDates[item._id]
                          }
                          onClick={() =>
                            update(
                              `/api/admin/subscriptions/${item._id}`,
                              {
                                endDate: new Date(
                                  `${expiryDates[item._id]}T23:59:59`,
                                ).toISOString(),
                              },
                              item._id,
                            )
                          }
                          className="rounded-lg bg-[#e9582a] px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                        >
                          Save expiry
                        </button>
                        <button
                          disabled={working === item._id}
                          onClick={() =>
                            update(
                              `/api/admin/subscriptions/${item._id}`,
                              {
                                status:
                                  item.status === "active"
                                    ? "cancelled"
                                    : "active",
                              },
                              item._id,
                            )
                          }
                          className="rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-50"
                        >
                          {item.status === "active"
                            ? "Cancel access"
                            : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
        {kind === "orders" && (
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-[#faf8f3] text-xs uppercase text-[#89877e]">
              <tr>
                {[
                  "Order",
                  "Restaurant",
                  "Customer",
                  "Status",
                  "Payment",
                  "Amount",
                  "Placed",
                ].map((s) => (
                  <th key={s} className="px-4 py-4">
                    {s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0eee9]">
              {loading ? (
                <Loading />
              ) : (
                visible.map((item) => (
                  <tr key={item._id}>
                    <td className="px-4 py-4 font-bold">{item.orderNumber}</td>
                    <td className="px-4 py-4">{item.restaurantId?.name}</td>
                    <td className="px-4 py-4">
                      {item.customerName}
                      <p className="text-xs text-[#89877e]">
                        {item.customerPhone}
                      </p>
                    </td>
                    <td className="px-4 py-4 capitalize">{item.orderStatus}</td>
                    <td className="px-4 py-4 capitalize">
                      {item.paymentMethod} · {item.paymentStatus}
                    </td>
                    <td className="px-4 py-4 font-bold">
                      {money(item.totalAmount)}
                    </td>
                    <td className="px-4 py-4">
                      {new Date(item.createdAt).toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
        {!loading && visible.length === 0 && (
          <p className="px-6 py-16 text-center text-sm text-[#89877e]">
            No matching records.
          </p>
        )}
      </div>
    </main>
  );
}

function Loading() {
  return (
    <tr>
      <td colSpan={7} className="px-5 py-16 text-center text-[#89877e]">
        Loading records...
      </td>
    </tr>
  );
}

function subscriptionDurationLabel(subscription) {
  const configuredDays = Number(subscription.durationDays);
  const dateRangeDays = Math.ceil(
    (new Date(subscription.endDate).getTime() -
      new Date(subscription.startDate).getTime()) /
      86400000,
  );
  const durationDays = configuredDays > 0 ? configuredDays : dateRangeDays;
  return durationDays > 0 ? ` / ${durationDays} days` : "";
}
