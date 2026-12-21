"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, CreditCard, ExternalLink, Save } from "lucide-react";
import RestaurantLocationPicker from "./RestaurantLocationPicker";

const initialForm = {
  name: "",
  description: "",
  logo: "",
  coverImage: "",
  phone: "",
  email: "",
  street: "",
  city: "",
  state: "",
  pincode: "",
  latitude: "",
  longitude: "",
  radiusMeters: "0",
  upiId: "",
  payeeName: "",
  upiEnabled: false,
};

export default function RestaurantSettings() {
  const [form, setForm] = useState(initialForm);
  const [slug, setSlug] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch("/api/restaurants/me", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Unable to load restaurant settings");
        const restaurant = result.data.restaurant;
        setSlug(restaurant.slug);
        setForm({
          name: restaurant.name || "",
          description: restaurant.description || "",
          logo: restaurant.logo || "",
          coverImage: restaurant.coverImage || "",
          phone: restaurant.contact?.phone || "",
          email: restaurant.contact?.email || "",
          street: restaurant.address?.street || "",
          city: restaurant.address?.city || "",
          state: restaurant.address?.state || "",
          pincode: restaurant.address?.pincode || "",
          latitude: restaurant.location?.latitude ?? "",
          longitude: restaurant.location?.longitude ?? "",
          radiusMeters: String(restaurant.location?.radiusMeters ?? 0),
          upiId: restaurant.paymentDetails?.upiId || "",
          payeeName: restaurant.paymentDetails?.payeeName || "",
          upiEnabled: restaurant.paymentDetails?.upiEnabled || false,
        });
      } catch (err) { setError(err.message || "Unable to load settings"); }
      finally { setLoading(false); }
    }
    load();
  }, []);

  function setField(field, value) {
    setSaved(false);
    setForm((current) => ({ ...current, [field]: value }));
  }

  function setMapLocation(nextLatitude, nextLongitude) {
    setSaved(false);
    setForm((current) => ({ ...current, latitude: String(nextLatitude), longitude: String(nextLongitude) }));
  }

  async function save(event) {
    event.preventDefault();
    if (Number(form.radiusMeters) > 0 && (form.latitude === "" || form.longitude === "")) {
      setError("Choose the restaurant location on the map or enter both latitude and longitude before saving.");
      setSaved(false);
      return;
    }
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const response = await fetch("/api/restaurants/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          description: form.description,
          logo: form.logo,
          coverImage: form.coverImage,
          contact: { phone: form.phone, email: form.email },
          address: { street: form.street, city: form.city, state: form.state, pincode: form.pincode },
          location: {
            latitude: form.latitude === "" ? null : Number(form.latitude),
            longitude: form.longitude === "" ? null : Number(form.longitude),
            radiusMeters: Number(form.radiusMeters),
          },
          paymentDetails: {
            upiId: form.upiId.trim().toLowerCase(),
            payeeName: form.payeeName.trim(),
            upiEnabled: form.upiEnabled,
          },
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to save settings");
      setSaved(true);
    } catch (err) { setError(err.message || "Unable to save settings"); }
    finally { setSaving(false); }
  }


  const inputClass = "mt-1.5 w-full rounded-xl border border-[#e5dfd4] bg-white px-3.5 py-3 text-sm outline-none focus:border-[#e9582a]";
  const labelClass = "block text-sm font-semibold text-[#56584e]";

  if (loading) return <main className="p-8 text-center text-sm text-[#89877e]">Loading settings...</main>;

  return (
    <main className="px-5 py-7 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-sm font-bold uppercase tracking-[.15em] text-[#e9582a]">Workspace</p><h1 className="mt-2 text-3xl font-black text-[#202219] sm:text-4xl">Restaurant settings</h1><p className="mt-2 text-[#73746a]">Update how your restaurant appears to customers.</p></div>
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/subscription" className="inline-flex items-center gap-2 rounded-xl bg-[#e9582a] px-4 py-3 text-sm font-bold text-white hover:bg-[#cf4821]"><CreditCard size={15} /> Manage subscription</Link>
            {slug && <a href={`/r/${slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-[#e5dfd4] bg-white px-4 py-3 text-sm font-bold text-[#56584e]">View customer menu <ExternalLink size={15} /></a>}
          </div>
        </header>

        {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <form onSubmit={save} className="mt-7 space-y-5">
          <section className="rounded-2xl border border-[#eee5d7] bg-white p-5 sm:p-7">
            <h2 className="text-lg font-black text-[#202219]">Public profile</h2><p className="mt-1 text-sm text-[#89877e]">Shown at the top of the customer menu.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className={`${labelClass} sm:col-span-2`}>Restaurant name<input required minLength={2} maxLength={100} value={form.name} onChange={(e) => setField("name", e.target.value)} className={inputClass} /></label>
              <label className={`${labelClass} sm:col-span-2`}>Description<textarea maxLength={500} rows={3} value={form.description} onChange={(e) => setField("description", e.target.value)} className={inputClass} /></label>
              <label className={labelClass}>Logo image URL<input type="url" value={form.logo} onChange={(e) => setField("logo", e.target.value)} className={inputClass} /></label>
              <label className={labelClass}>Cover image URL<input type="url" value={form.coverImage} onChange={(e) => setField("coverImage", e.target.value)} className={inputClass} /></label>
              <label className={labelClass}>Contact phone<input type="tel" value={form.phone} onChange={(e) => setField("phone", e.target.value)} className={inputClass} /></label>
              <label className={labelClass}>Contact email<input type="email" value={form.email} onChange={(e) => setField("email", e.target.value)} className={inputClass} /></label>
            </div>
          </section>

          {false && <section className="rounded-2xl border border-[#eee5d7] bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-black text-[#202219]">Customer menu slider</h2><p className="mt-1 text-sm text-[#89877e]">Upload up to 5 banners. Their order controls the slider order shown to customers.</p></div><label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#e9582a] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#cf4821]"><Upload size={16} />{uploadingSlides ? "Uploading..." : `Add slides (${slides.length}/5)`}<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={uploadingSlides || slides.length >= 5} onChange={uploadSlides} className="hidden" /></label></div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{slides.map((slide, index) => <div key={slide.fileId} className="overflow-hidden rounded-2xl border border-[#eee5d7] bg-[#faf8f3]"><img src={slide.url} alt={`Slider ${index + 1}`} className="h-32 w-full object-cover" /><div className="flex items-center justify-between gap-2 p-3"><span className="inline-flex items-center gap-1 text-xs font-bold text-[#73746a]"><GripVertical size={14} /> Slide {index + 1}</span><div className="flex gap-1"><button type="button" onClick={() => moveSlide(index, -1)} disabled={index === 0} className="rounded-lg border px-2 py-1 text-xs disabled:opacity-30">←</button><button type="button" onClick={() => moveSlide(index, 1)} disabled={index === slides.length - 1} className="rounded-lg border px-2 py-1 text-xs disabled:opacity-30">→</button><button type="button" onClick={() => removeSlide(index)} className="rounded-lg p-1.5 text-red-600 hover:bg-red-50" aria-label={`Remove slide ${index + 1}`}><Trash2 size={15} /></button></div></div></div>)}</div>
          </section>}

          <section className="rounded-2xl border border-[#eee5d7] bg-white p-5 sm:p-7">
            <h2 className="text-lg font-black text-[#202219]">UPI payment receiver</h2>
            <p className="mt-1 text-sm text-[#89877e]">Customer UPI payments go directly to this account. Your staff confirms the payment after checking the bank or UPI app.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className={labelClass}>UPI ID<input type="text" maxLength={100} value={form.upiId} onChange={(e) => setField("upiId", e.target.value)} placeholder="restaurant@bank" className={inputClass} /></label>
              <label className={labelClass}>Receiver name<input maxLength={100} value={form.payeeName} onChange={(e) => setField("payeeName", e.target.value)} placeholder="Name shown in UPI app" className={inputClass} /></label>
              <label className="flex items-center gap-2 text-sm font-semibold text-[#56584e] sm:col-span-2"><input type="checkbox" checked={form.upiEnabled} onChange={(e) => setField("upiEnabled", e.target.checked)} /> Offer UPI as an online option at checkout</label>
            </div>
          </section>

          <section className="rounded-2xl border border-[#eee5d7] bg-white p-5 sm:p-7">
            <h2 className="text-lg font-black text-[#202219]">Location</h2><p className="mt-1 text-sm text-[#89877e]">Set your address and the GPS radius used to check nearby customers.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className={`${labelClass} sm:col-span-2`}>Street address<input value={form.street} onChange={(e) => setField("street", e.target.value)} className={inputClass} /></label>
              <label className={labelClass}>City<input value={form.city} onChange={(e) => setField("city", e.target.value)} className={inputClass} /></label>
              <label className={labelClass}>State<input value={form.state} onChange={(e) => setField("state", e.target.value)} className={inputClass} /></label>
              <label className={labelClass}>Pincode<input inputMode="numeric" maxLength={6} value={form.pincode} onChange={(e) => setField("pincode", e.target.value.replace(/\D/g, "").slice(0, 6))} className={inputClass} /></label>
              <label className={labelClass}>Latitude<input type="number" step="any" min="-90" max="90" value={form.latitude} onChange={(e) => setField("latitude", e.target.value)} placeholder="e.g. 28.6139" className={inputClass} /></label>
              <label className={labelClass}>Longitude<input type="number" step="any" min="-180" max="180" value={form.longitude} onChange={(e) => setField("longitude", e.target.value)} placeholder="e.g. 77.2090" className={inputClass} /></label>
              <label className={labelClass}>Customer radius (meters)<input required type="number" min="0" max="100000" step="1" value={form.radiusMeters} onChange={(e) => setField("radiusMeters", e.target.value)} className={inputClass} /><span className="mt-1 block text-xs font-normal text-[#89877e]">0 disables the location check; a value above 0 requires a map location.</span></label>
              <div className="sm:col-span-2"><p className={`${labelClass} mb-2`}>Choose location on map</p><RestaurantLocationPicker latitude={form.latitude} longitude={form.longitude} onChange={setMapLocation} /></div>
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            <p className="text-sm text-[#89877e]"></p>
            <button disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#e9582a] px-5 py-3 font-bold text-white hover:bg-[#cf4821] disabled:opacity-50">{saved ? <Check size={17} /> : <Save size={17} />}{saving ? "Saving..." : saved ? "Saved" : "Save changes"}</button>
          </div>
        </form>
      </div>
    </main>
  );
}
