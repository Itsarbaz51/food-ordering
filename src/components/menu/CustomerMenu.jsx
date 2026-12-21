"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Mail, MapPin, Phone, Search, X } from "lucide-react";

const formatPrice = (amount, currency = "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount || 0);

function requestCustomerLocation(location, setLocationCheck) {
  if (!navigator.geolocation) {
    setLocationCheck({ status: "error", message: "This device cannot share its location." });
    return;
  }
  setLocationCheck({ status: "checking", message: "Checking your distance from the restaurant…" });
  navigator.geolocation.getCurrentPosition((position) => {
    const customerLocation = { latitude: position.coords.latitude, longitude: position.coords.longitude };
    sessionStorage.setItem("restaurant-customer-location", JSON.stringify(customerLocation));
    const radians = (degrees) => degrees * Math.PI / 180;
    const latDelta = radians(location.latitude - customerLocation.latitude);
    const lngDelta = radians(location.longitude - customerLocation.longitude);
    const value = Math.sin(latDelta / 2) ** 2 + Math.cos(radians(customerLocation.latitude)) * Math.cos(radians(location.latitude)) * Math.sin(lngDelta / 2) ** 2;
    const distance = 6371000 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
    const radius = Number(location.radiusMeters ?? 0);
    setLocationCheck(distance <= radius
      ? { status: "inside", message: `You’re within the restaurant’s ${radius} m service radius. You can place an order.` }
      : { status: "outside", message: `You’re about ${Math.ceil(distance)} m away. Orders can be placed within ${radius} m of this restaurant.` });
  }, (error) => setLocationCheck({
    status: "error",
    message: error.code === error.PERMISSION_DENIED
      ? "Location permission is blocked. Allow it for this site in your browser settings, then try again."
      : "Location access is needed to check your distance. Tap the button to try again.",
  }), { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
}

export default function CustomerMenu({ restaurantSlug, initialTableNumber = "", initialQrToken = "" }) {
  const [menu, setMenu] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [visibleProductCount, setVisibleProductCount] = useState(12);
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const [locationCheck, setLocationCheck] = useState({ status: "idle", message: "" });
  const popularRef = useRef(null);

  useEffect(() => {
    const slider = popularRef.current;
    if (!slider || !menu?.products?.length) return undefined;
    const timer = setInterval(() => {
      const atEnd = slider.scrollLeft + slider.clientWidth >= slider.scrollWidth - 8;
      slider.scrollTo({ left: atEnd ? 0 : slider.scrollLeft + 190, behavior: "smooth" });
    }, 3200);
    return () => clearInterval(timer);
  }, [menu?.products?.length]);
  const tableNumber = initialTableNumber;


  useEffect(() => {
    async function loadMenu() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/public/menu/${encodeURIComponent(restaurantSlug)}/web`
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Unable to load menu");
        }

        setMenu(result.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadMenu();
  }, [restaurantSlug]);

  useEffect(() => {
    const location = menu?.restaurant?.location;
    if (Number(location?.radiusMeters || 0) === 0) {
      setLocationCheck({ status: "inside", message: "Location check is off for this restaurant." });
      return;
    }
    if (!Number.isFinite(location?.latitude) || !Number.isFinite(location?.longitude)) return;
    if (!navigator.geolocation) {
      setLocationCheck({ status: "error", message: "This device cannot share its location. Orders require location access." });
      return;
    }

    setLocationCheck({ status: "checking", message: "Checking your distance from the restaurant…" });
    navigator.geolocation.getCurrentPosition((position) => {
      const customerLocation = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      sessionStorage.setItem("restaurant-customer-location", JSON.stringify(customerLocation));
      const toRadians = (degrees) => degrees * Math.PI / 180;
      const latDelta = toRadians(location.latitude - customerLocation.latitude);
      const lngDelta = toRadians(location.longitude - customerLocation.longitude);
      const value = Math.sin(latDelta / 2) ** 2
        + Math.cos(toRadians(customerLocation.latitude)) * Math.cos(toRadians(location.latitude)) * Math.sin(lngDelta / 2) ** 2;
      const distance = 6371000 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
      const radius = Number(location.radiusMeters ?? 0);
      setLocationCheck(distance <= radius
        ? { status: "inside", message: `You’re within the restaurant’s ${radius} m service radius. You can place an order.` }
        : { status: "outside", message: `You’re about ${Math.ceil(distance)} m away. Orders can be placed within ${radius} m of this restaurant.` });
    }, () => {
      setLocationCheck({ status: "error", message: "Location access is needed to check whether you can order from this restaurant." });
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  }, [menu]);

  const filteredProducts = useMemo(() => {
    if (!menu) return [];

    return menu.products.filter((product) => {
      const matchesCategory =
        selectedCategory === "all" ||
        String(product.categoryId) === String(selectedCategory);

      const matchesSearch = product.name
        .toLowerCase()
        .includes(search.trim().toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [menu, selectedCategory, search]);

  useEffect(() => {
    setVisibleProductCount(12);
  }, [selectedCategory, search]);

  const displayedProducts = filteredProducts.slice(0, visibleProductCount);

  const addToCart = (product) => {
    setCart((previous) => {
      const existing = previous.find(
        (item) => item.productId === product._id
      );

      if (existing) {
        return previous.map((item) =>
          item.productId === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [
        ...previous,
        {
          productId: product._id,
          name: product.name,
          image: product.images?.[0]?.url || product.image,
          price: product.discountPrice ?? product.price,
          quantity: 1,
        },
      ];
    });
  };

  const updateQuantity = (productId, change) => {
    setCart((previous) =>
      previous
        .map((item) =>
          item.productId === productId
            ? { ...item, quantity: item.quantity + change }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const total = subtotal;

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Loading restaurant menu...</p>
      </main>
    );
  }

  if (error || !menu) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Menu unavailable</h1>
          <p className="mt-2 text-gray-500">
            {error || "Please check the restaurant menu link."}
          </p>
        </div>
      </main>
    );
  }

  const { restaurant, categories } = menu;
  const hasRestaurantLocation = Number.isFinite(restaurant.location?.latitude) && Number.isFinite(restaurant.location?.longitude);
  const locationRadius = Number(restaurant.location?.radiusMeters ?? 0);
  const locationCheckRequired = locationRadius > 0;
  if (locationCheckRequired && locationCheck.status !== "inside") {
    const locationMessage = !hasRestaurantLocation
      ? "This restaurant has not set its location yet. Please contact the restaurant."
      : locationCheck.message || "Allow location access to check whether you are within the restaurant’s service radius.";

    return <main className="flex min-h-screen items-center justify-center bg-[#fffaf3] p-5 text-[#202219]"><section className={`w-full max-w-md rounded-2xl border p-6 text-center shadow-sm ${locationCheck.status === "outside" || locationCheck.status === "error" || !hasRestaurantLocation ? "border-red-200 bg-white" : "border-blue-200 bg-white"}`}><MapPin className="mx-auto h-9 w-9 text-[#e9582a]" /><h1 className="mt-3 text-xl font-black">Check restaurant distance</h1><p role="status" className="mt-2 text-sm text-[#56584e]">{locationMessage}</p>{hasRestaurantLocation && locationCheck.status !== "checking" && <button type="button" onClick={() => requestCustomerLocation(restaurant.location, setLocationCheck)} className="mt-5 rounded-xl bg-[#e9582a] px-5 py-3 text-sm font-bold text-white">Allow location and check again</button>}</section></main>;
  }

  return (
    <main className="min-h-screen bg-[#fffaf3] pb-28 text-[#202219]">
      {Number.isFinite(restaurant.location?.latitude) && Number.isFinite(restaurant.location?.longitude) && <div role="status" className={`px-4 py-3 text-center text-sm font-semibold ${locationCheck.status === "inside" ? "bg-green-50 text-green-800" : locationCheck.status === "outside" || locationCheck.status === "error" ? "bg-red-50 text-red-700" : "bg-blue-50 text-blue-800"}`}>{locationCheck.message || "Checking your distance from the restaurant…"}</div>}
      {Number.isFinite(restaurant.location?.latitude) && Number.isFinite(restaurant.location?.longitude) && locationCheck.status !== "inside" && <div className="bg-blue-50 px-4 pb-3 text-center"><button type="button" onClick={() => requestCustomerLocation(restaurant.location, setLocationCheck)} className="rounded-lg border border-blue-300 px-3 py-1.5 text-xs font-bold text-blue-900">Allow location and check</button></div>}
      <header className="restaurant-hero relative overflow-hidden bg-black text-white shadow-xl">
        {restaurant.coverImage && (
          <img
            src={restaurant.coverImage}
            alt={restaurant.name}
            className="h-52 w-full object-cover opacity-75 transition duration-700 hover:scale-105 sm:h-64"
          />
        )}

        <div className="restaurant-hero-content relative mx-auto max-w-5xl px-4 py-8 sm:py-12">
          <div className="flex items-center gap-3">
            {restaurant.logo && (
              <img
                src={restaurant.logo}
                alt=""
                className="h-16 w-16 rounded-2xl object-cover ring-2 ring-[#e9582a] shadow-lg"
              />
            )}

            <div className="min-w-0">
              <h1 className="text-3xl font-black text-white">
                {(() => { const words = String(restaurant.name || "Restaurant").split(" "); const splitAt = Math.max(0, words.length - 2); return words.map((word, index) => <span key={`${word}-${index}`} className={index >= splitAt ? "text-[#ff7a4f]" : "text-white"}>{index ? " " : ""}{word}</span>); })()}
              </h1>
              <p className="mt-1 max-w-xl text-sm text-white/70">
                {restaurant.description}
              </p>
            </div>
          </div>

            <div className="mt-6 inline-flex rounded-full border border-[#ffad8f]/35 bg-[#e9582a]/20 px-4 py-2 text-sm font-bold text-[#ffc0a8] shadow-lg shadow-black/10">
            Order online · collect when ready
          </div>

          {(restaurant.contact?.phone || restaurant.contact?.email || restaurant.address?.street || restaurant.address?.city) && (
            <div className="mt-4 flex flex-wrap gap-2 text-sm text-white/80">
              {restaurant.contact?.phone && <a href={`tel:${restaurant.contact.phone}`} className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 transition hover:bg-white/20"><Phone size={14} /> {restaurant.contact.phone}</a>}
              {restaurant.contact?.email && <a href={`mailto:${restaurant.contact.email}`} className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 transition hover:bg-white/20"><Mail size={14} /> {restaurant.contact.email}</a>}
              {(restaurant.address?.street || restaurant.address?.city) && <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-2"><MapPin size={14} /> {[restaurant.address.street, restaurant.address.city, restaurant.address.state, restaurant.address.pincode].filter(Boolean).join(", ")}</span>}
            </div>
          )}
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-4 py-5">
        <label className="flex items-center gap-2 rounded-2xl border border-[#eee5d7] bg-white px-4 shadow-sm transition focus-within:border-[#e9582a] focus-within:shadow-md">
          <Search size={18} className="shrink-0 text-gray-400" />
          <input type="search" placeholder="Search food..." value={search} onChange={(event) => setSearch(event.target.value)} className="w-full py-3 outline-none" />
          {search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"><X size={17} /></button>}
        </label>

        {menu.products.length > 0 && <><div className="mb-3 mt-8 flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#e9582a]">Customer favourites</p><h2 className="mt-1 text-2xl font-black text-[#202219]">Popular dishes</h2></div><span className="text-xs font-semibold text-[#89877e]">Fresh from the kitchen</span></div><div ref={popularRef} className="-mx-1 flex gap-3 overflow-x-auto pb-2">{menu.products.slice(0, 8).map((product) => <button type="button" key={`popular-${product._id}`} onClick={() => setSelectedCategory(String(product.categoryId))} className="group min-w-[170px] overflow-hidden rounded-2xl border border-[#eee5d7] bg-white text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg"><div className="h-24 overflow-hidden bg-[#f6f2ea]">{product.images?.[0]?.url || product.image ? <img src={product.images?.[0]?.url || product.image} alt={product.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-110" /> : <div className="grid h-full place-items-center text-3xl">🍛</div>}</div><div className="p-3"><p className="truncate text-sm font-bold text-[#202219]">{product.name}</p><p className="mt-1 text-sm font-black text-[#e9582a]">{formatPrice(product.discountPrice ?? product.price, restaurant.currency)}</p></div></button>)}</div></>}

        <p className="mt-6 text-xs font-bold uppercase tracking-[.18em] text-[#e9582a]">Explore the menu</p>
        <h2 className="mt-2 text-2xl font-black text-[#202219]">What are you craving?</h2>
        <div className="mt-4 flex gap-6 overflow-x-auto px-2 pb-4 sm:gap-10">
          <button
            onClick={() => setSelectedCategory("all")}
            className={`group flex min-w-[96px] flex-col items-center gap-2 text-center text-sm font-bold transition hover:-translate-y-1 ${
              selectedCategory === "all"
                ? "text-[#e9582a]"
                : "text-[#73746a]"
            }`}
          >
            <span className={`grid h-24 w-24 place-items-center rounded-full border-4 text-4xl shadow-md transition duration-500 group-hover:scale-105 ${selectedCategory === "all" ? "border-[#e9582a] bg-[#fff0e7]" : "border-white bg-[#f6f2ea]"}`}>🍽️</span>
            <span>All Category</span>
          </button>

          {categories.map((category) => (
            <button
              key={category._id}
              onClick={() => setSelectedCategory(category._id)}
            className={`group flex min-w-[96px] flex-col items-center gap-2 text-center text-sm font-bold transition hover:-translate-y-1 ${
                selectedCategory === category._id
                ? "text-[#e9582a]"
                : "text-[#73746a]"
              }`}
            >
              {category.image ? <img src={category.image} alt="" className={`h-24 w-24 rounded-full border-4 object-cover shadow-md transition duration-500 group-hover:scale-105 ${selectedCategory === category._id ? "border-[#e9582a]" : "border-white"}`} /> : <span className={`grid h-24 w-24 place-items-center rounded-full border-4 bg-[#f6f2ea] text-4xl shadow-md ${selectedCategory === category._id ? "border-[#e9582a]" : "border-white"}`}>🥘</span>}
              <span>{category.name}</span>
            </button>
          ))}
        </div>

        <div className="mb-4 mt-8 flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#e9582a]">Freshly prepared</p><h2 className="mt-1 text-2xl font-black text-[#202219]">Our Menu</h2></div><span className="text-sm font-semibold text-[#89877e]">{filteredProducts.length} items</span></div>

        {filteredProducts.length === 0 ? (
          <div className="no-products-state rounded-2xl border border-dashed border-[#ded9cf] bg-white p-10 text-center text-[#73746a]">
            <div className="no-products-icon mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#fff0e7] text-3xl shadow-sm">🍽️</div>
            <h3 className="mt-4 text-lg font-black text-[#202219]">No products found</h3>
            <p className="mx-auto mt-1 max-w-xs text-sm">Try another category or search for a different dish.</p>
          </div>
        ) : (
          <>
            <div className="menu-grid grid gap-4 sm:grid-cols-2">
            {displayedProducts.map((product) => {
              const cartItem = cart.find(
                (item) => item.productId === product._id
              );

              const price = product.discountPrice ?? product.price;

              return (
                <article
                  key={product._id}
                  className="menu-rise menu-3d-card group flex gap-5 rounded-[1.5rem] border border-[#eee5d7] bg-white p-4 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-5"
                >
                  <ProductImageCarousel product={product} onOpen={(images, index) => setImagePreview({ product, images, index })} />

                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-3 w-3 shrink-0 rounded-sm border-2 ${
                          product.foodType === "veg"
                            ? "border-green-600"
                            : product.foodType === "egg"
                              ? "border-yellow-500"
                              : "border-red-600"
                        }`}
                      />
                      <span className="text-xs font-semibold capitalize text-[#73746a]">
                        {product.foodType.replace("_", " ")}
                      </span>
                    </div>

                    <h3 className="mt-1 text-lg font-black text-[#202219]">
                      {product.name}
                    </h3>

                    <p className="mt-1 line-clamp-2 text-sm text-[#73746a]">
                      {product.description}
                    </p>

                    <p className="mt-2 text-sm text-[#89877e]">
                      {product.preparationTime} min preparation
                    </p>

                    <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                      <div>
                        <span className="text-xl font-black text-[#202219]">
                          {formatPrice(price, restaurant.currency)}
                        </span>

                        {product.discountPrice != null && (
                          <span className="ml-2 text-xs text-gray-400 line-through">
                            {formatPrice(
                              product.price,
                              restaurant.currency
                            )}
                          </span>
                        )}
                      </div>

                      {cartItem ? (
                        <div className="flex items-center gap-3 rounded-lg border px-2 py-1">
                          <button
                            onClick={() =>
                              updateQuantity(product._id, -1)
                            }
                            className="font-bold text-orange-600"
                          >
                            −
                          </button>
                          <span className="text-sm font-semibold">
                            {cartItem.quantity}
                          </span>
                          <button
                            onClick={() => addToCart(product)}
                            className="font-bold text-orange-600"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => addToCart(product)}
                          className="add-to-cart-btn rounded-xl bg-[#e9582a] px-5 py-3 text-sm font-black text-white transition hover:scale-105 hover:bg-[#cf4821] active:scale-95"
                        >
                          Add
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
            </div>
            {displayedProducts.length < filteredProducts.length && (
            <button
              type="button"
              onClick={() => setVisibleProductCount((count) => count + 12)}
              className="mx-auto mt-6 block rounded-xl border border-[#e9582a] px-5 py-2.5 text-sm font-bold text-[#e9582a] transition hover:bg-[#fff0e7]"
            >
              See more
            </button>
            )}
          </>
        )}
      </section>

      {cartCount > 0 && (
        <div className="cart-bar fixed bottom-0 left-0 right-0 z-40 border-t border-[#eee5d7] bg-white/95 p-3 shadow-[0_-12px_35px_rgba(32,34,25,.12)] backdrop-blur sm:p-4">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 rounded-2xl bg-[#202219] px-4 py-3 text-white sm:px-5">
            <div>
              <p className="text-xs font-semibold text-white/60">
                {cartCount} item(s)
              </p>
              <p className="text-lg font-black">
                {formatPrice(total, restaurant.currency)}
              </p>
            </div>

            <button
              onClick={() => setShowCart(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#e9582a] px-5 py-3 text-sm font-black text-white transition hover:-translate-y-0.5 hover:bg-[#cf4821]"
            >
              View cart <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs">{cartCount}</span>
            </button>
          </div>
        </div>
      )}

      {showCart && (
        <div className="cart-overlay backdrop-blur-xs fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4" onClick={() => setShowCart(false)}>
          <div className="cart-sheet max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-[2rem] bg-[#fffaf3] p-5 shadow-2xl sm:rounded-[2rem] sm:p-6" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#e9582a]">Order summary</p><h2 className="mt-1 text-2xl font-black text-[#202219] ">Your cart</h2></div>
              <button
                onClick={() => setShowCart(false)}
                className="grid h-10 w-10 place-items-center rounded-full border border-[#e5dfd4] text-xl text-[#73746a] transition hover:bg-white hover:text-[#202219]"
              >
                ×
              </button>
            </div>

            <div className="mt-5 space-y-3">
              {cart.map((item) => (
                <div
                  key={item.productId}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#eee5d7] bg-white p-3"
                >
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-gray-500">
                      {formatPrice(item.price, restaurant.currency)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 rounded-xl bg-[#f6f2ea] px-2 py-1.5">
                    <button
                      onClick={() =>
                        updateQuantity(item.productId, -1)
                      }
                      className="grid h-7 w-7 place-items-center rounded-lg bg-white font-bold text-[#e9582a] shadow-sm"
                    >
                      −
                    </button>
                    {item.quantity}
                    <button
                      onClick={() =>
                        updateQuantity(item.productId, 1)
                      }
                      className="grid h-7 w-7 place-items-center rounded-lg bg-white font-bold text-[#e9582a] shadow-sm"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 space-y-2 border-t pt-4">
              <div className="flex justify-between text-sm">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal, restaurant.currency)}</span>
              </div>

              <div className="flex justify-between text-lg font-bold">
                <span>Total</span>
                <span>{formatPrice(total, restaurant.currency)}</span>
              </div>
            </div>

            <button
              onClick={() => {
                sessionStorage.setItem(
                  "restaurant-cart",
                  JSON.stringify(cart)
                );
                const checkoutUrl = new URL(
                  `/r/${encodeURIComponent(restaurantSlug)}/checkout`,
                  window.location.origin
                );
                const selectedTable = String(tableNumber || "").trim();
                if (selectedTable) {
                  checkoutUrl.searchParams.set("table", selectedTable);
                  if (initialQrToken) checkoutUrl.searchParams.set("qr", initialQrToken);
                }
                window.location.href = `${checkoutUrl.pathname}${checkoutUrl.search}`;
              }}
              className="mt-6 w-full rounded-xl bg-[#e9582a] py-3.5 font-black text-white transition hover:bg-[#cf4821] hover:shadow-lg"
            >
              Proceed to Checkout
            </button>
          </div>
        </div>
      )}

      {imagePreview && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-black/75 p-4" onClick={() => setImagePreview(null)}>
          <div className="relative w-full max-w-4xl rounded-3xl bg-white p-4 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <button type="button" onClick={() => setImagePreview(null)} aria-label="Close image preview" className="absolute right-5 top-5 z-10 grid h-10 w-10 place-items-center rounded-full bg-black/70 text-2xl text-white">×</button>
            <div className="flex h-[65vh] items-center justify-center overflow-hidden rounded-2xl bg-[#f6f2ea]">
              <img src={imagePreview.images[imagePreview.index]} alt={imagePreview.product.name} className="h-full w-full object-contain" />
            </div>
            {imagePreview.images.length > 1 && (
              <div className="mt-4 flex items-center justify-center gap-5">
                <button type="button" onClick={() => setImagePreview((current) => ({ ...current, index: (current.index - 1 + current.images.length) % current.images.length }))} className="rounded-full border border-[#ded9cf] px-5 py-2 text-xl font-bold hover:bg-[#f6f0e7]">←</button>
                <span className="text-sm font-bold text-[#56584e]">{imagePreview.index + 1} / {imagePreview.images.length}</span>
                <button type="button" onClick={() => setImagePreview((current) => ({ ...current, index: (current.index + 1) % current.images.length }))} className="rounded-full border border-[#ded9cf] px-5 py-2 text-xl font-bold hover:bg-[#f6f0e7]">→</button>
              </div>
            )}
            <p className="mt-3 text-center text-lg font-black text-[#202219]">{imagePreview.product.name}</p>
          </div>
        </div>
      )}
    </main>
  );
}

function ProductImageCarousel({ product, onOpen }) {
  const images = product.images?.map((image) => image.url).filter(Boolean) || [];
  const sources = images.length ? images : product.image ? [product.image] : [];
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (sources.length < 2) return undefined;
    const timer = setInterval(() => setActiveIndex((current) => (current + 1) % sources.length), 3000);
    return () => clearInterval(timer);
  }, [sources.length]);

  return <button type="button" onClick={() => sources.length && onOpen(sources, activeIndex)} aria-label={`View ${product.name} images`} className="relative h-32 w-32 shrink-0 overflow-hidden rounded-2xl bg-[#f6f2ea] text-left sm:h-36 sm:w-36">
    {sources.length ? <img src={sources[activeIndex]} alt={product.name} className="h-full w-full object-cover transition duration-700 group-hover:scale-110" /> : <div className="flex h-full items-center justify-center text-xs text-gray-400">No image</div>}
    {sources.length > 1 && <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1">{sources.map((source, index) => <span key={source} className={`h-1.5 rounded-full transition-all ${index === activeIndex ? "w-4 bg-white" : "w-1.5 bg-white/60"}`} />)}</div>}
  </button>;
}

