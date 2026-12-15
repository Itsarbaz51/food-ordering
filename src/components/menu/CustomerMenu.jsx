"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";

const formatPrice = (amount, currency = "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount || 0);

export default function CustomerMenu({ restaurantSlug, initialTableNumber = "" }) {
  const [menu, setMenu] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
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

  return (
    <main className="min-h-screen bg-gray-50 pb-28">
      <header className="bg-white">
        {restaurant.coverImage && (
          <img
            src={restaurant.coverImage}
            alt={restaurant.name}
            className="h-48 w-full object-cover"
          />
        )}

        <div className="mx-auto max-w-5xl px-4 py-5">
          <div className="flex items-center gap-3">
            {restaurant.logo && (
              <img
                src={restaurant.logo}
                alt=""
                className="h-16 w-16 rounded-xl object-cover"
              />
            )}

            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {restaurant.name}
              </h1>
              <p className="text-sm text-gray-500">
                {restaurant.description}
              </p>
            </div>
          </div>

          <div className="mt-4 inline-flex rounded-lg bg-orange-50 px-3 py-2 text-sm font-medium text-orange-700">
            Order online · collect when ready
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-4 py-5">
        <label className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 focus-within:border-orange-500">
          <Search size={18} className="shrink-0 text-gray-400" />
          <input type="search" placeholder="Search food..." value={search} onChange={(event) => setSearch(event.target.value)} className="w-full py-3 outline-none" />
          {search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"><X size={17} /></button>}
        </label>

        <div className="mt-5 flex gap-2 overflow-x-auto pb-3">
          <button
            onClick={() => setSelectedCategory("all")}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm ${
              selectedCategory === "all"
                ? "bg-orange-600 text-white"
                : "bg-white text-gray-700 border"
            }`}
          >
            All
          </button>

          {categories.map((category) => (
            <button
              key={category._id}
              onClick={() => setSelectedCategory(category._id)}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-sm ${
                selectedCategory === category._id
                  ? "bg-orange-600 text-white"
                  : "bg-white text-gray-700 border"
              }`}
            >
              {category.name}
            </button>
          ))}
        </div>

        <h2 className="mb-4 mt-4 text-xl font-bold text-gray-900">
          Our Menu
        </h2>

        {filteredProducts.length === 0 ? (
          <div className="rounded-xl bg-white p-8 text-center text-gray-500">
            No products found.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {filteredProducts.map((product) => {
              const cartItem = cart.find(
                (item) => item.productId === product._id
              );

              const price = product.discountPrice ?? product.price;

              return (
                <article
                  key={product._id}
                  className="flex gap-4 rounded-xl border border-gray-100 bg-white p-3 shadow-sm"
                >
                  <div className="h-28 w-28 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-gray-400">
                        No image
                      </div>
                    )}
                  </div>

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
                      <span className="text-xs capitalize text-gray-500">
                        {product.foodType.replace("_", " ")}
                      </span>
                    </div>

                    <h3 className="mt-1 font-semibold text-gray-900">
                      {product.name}
                    </h3>

                    <p className="mt-1 line-clamp-2 text-xs text-gray-500">
                      {product.description}
                    </p>

                    <p className="mt-2 text-xs text-gray-400">
                      {product.preparationTime} min preparation
                    </p>

                    <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                      <div>
                        <span className="font-bold text-gray-900">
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
                          className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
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
        )}
      </section>

      {cartCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 border-t bg-white p-4 shadow-lg">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
            <div>
              <p className="text-sm text-gray-500">
                {cartCount} item(s)
              </p>
              <p className="font-bold">
                {formatPrice(total, restaurant.currency)}
              </p>
            </div>

            <button
              onClick={() => setShowCart(true)}
              className="rounded-xl bg-orange-600 px-6 py-3 font-semibold text-white"
            >
              View Cart
            </button>
          </div>
        </div>
      )}

      {showCart && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 sm:rounded-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Your Cart</h2>
              <button
                onClick={() => setShowCart(false)}
                className="text-2xl text-gray-500"
              >
                ×
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {cart.map((item) => (
                <div
                  key={item.productId}
                  className="flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-gray-500">
                      {formatPrice(item.price, restaurant.currency)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() =>
                        updateQuantity(item.productId, -1)
                      }
                      className="rounded border px-2"
                    >
                      −
                    </button>
                    {item.quantity}
                    <button
                      onClick={() =>
                        updateQuantity(item.productId, 1)
                      }
                      className="rounded border px-2"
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
                if (selectedTable) checkoutUrl.searchParams.set("table", selectedTable);
                window.location.href = `${checkoutUrl.pathname}${checkoutUrl.search}`;
              }}
              className="mt-6 w-full rounded-xl bg-orange-600 py-3 font-semibold text-white"
            >
              Proceed to Checkout
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
