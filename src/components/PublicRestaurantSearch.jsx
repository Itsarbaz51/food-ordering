"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  MapPin,
  ArrowRight,
  ChefHat,
  Loader2,
  X,
  UtensilsCrossed,
} from "lucide-react";

export default function PublicRestaurantSearch() {
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");

  const searchRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const value = query.trim();

    if (value.length < 2) {
      setRestaurants([]);
      setLoading(false);
      setSearched(false);
      setError("");
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/restaurants/search?q=${encodeURIComponent(value)}`,
          { signal: controller.signal },
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Restaurant search failed.");
        }

        setRestaurants(result.data.restaurants || []);
        setSearched(true);
        setOpen(true);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(
            err.message || "Could not search restaurants. Please try again.",
          );
          setRestaurants([]);
          setSearched(false);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function openRestaurant(slug) {
    if (!slug) return;

    setOpen(false);
    setQuery("");
    setRestaurants([]);
    router.push(`/r/${slug}`);
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (restaurants.length > 0) {
      openRestaurant(restaurants[0].slug);
    } else if (query.trim().length < 2) {
      setError("Enter at least 2 characters to search.");
    }
  }

  return (
    <section
      id="find-restaurants"
      className="relative z-20 border-y border-orange-100 bg-white/80 px-5 py-16 sm:px-8"
    >
      <div className="mx-auto max-w-4xl">
        <div className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-orange-100 px-4 py-2 text-xs font-black uppercase tracking-widest text-orange-700">
            <UtensilsCrossed size={14} />
            Discover restaurants
          </span>

          <h2 className="mt-5 text-3xl font-black tracking-tight sm:text-4xl">
            Find your favorite{" "}
            <span className="text-orange-600">food place.</span>
          </h2>

          <p className="mt-3 text-[#74746a]">
            Search restaurants and explore their digital menus.
          </p>
        </div>

        <div className="relative mx-auto mt-8 max-w-2xl" ref={searchRef}>
          <form
            onSubmit={handleSubmit}
            className="flex gap-2 rounded-2xl border border-[#eee5d7] bg-white p-2 shadow-[0_15px_45px_-20px_rgba(70,45,20,.25)] transition focus-within:border-orange-400 focus-within:ring-4 focus-within:ring-orange-100"
          >
            <div className="flex min-w-0 flex-1 items-center gap-3 px-3 sm:px-4">
              <Search className="shrink-0 text-orange-500" size={22} />

              <input
                id="restaurant-search"
                type="text"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setOpen(true);
                }}
                onFocus={() => setOpen(true)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    setOpen(false);
                  }

                  if (event.key === "Enter" && restaurants.length > 0) {
                    event.preventDefault();
                    openRestaurant(restaurants[0].slug);
                  }
                }}
                placeholder="Search restaurant name or city..."
                autoComplete="off"
                className="w-full min-w-0 bg-transparent py-3 text-sm font-semibold outline-none placeholder:text-[#aaa69d] sm:text-base"
              />

              {loading && (
                <Loader2
                  className="shrink-0 animate-spin text-orange-500"
                  size={20}
                />
              )}

              {query && !loading && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setRestaurants([]);
                    setOpen(false);
                    setError("");
                  }}
                  className="shrink-0 rounded-full p-2 transition hover:bg-orange-50"
                  aria-label="Clear search"
                >
                  <X size={18} />
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#f15a35] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#d94827] disabled:opacity-60 sm:px-5"
            >
              <Search size={17} />
              <span className="hidden sm:inline">Search</span>
            </button>
          </form>

          {open && query.trim().length >= 2 && (
            <div className="absolute left-0 right-0 top-full z-50 mt-3 overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200">
              {loading && restaurants.length === 0 ? (
                <div className="flex items-center justify-center gap-2 p-5 text-sm text-[#74746a]">
                  <Loader2 size={18} className="animate-spin text-orange-500" />
                  Searching restaurants...
                </div>
              ) : restaurants.length > 0 ? (
                <div className="p-2">
                  <p className="px-4 py-3 text-xs font-black uppercase tracking-wider text-[#99958b]">
                    Restaurants
                  </p>

                  {restaurants.map((restaurant) => (
                    <button
                      type="button"
                      key={restaurant._id}
                      onClick={() => openRestaurant(restaurant.slug)}
                      className="group flex w-full items-center gap-4 rounded-xl px-4 py-4 text-left transition hover:bg-orange-50"
                    >
                      <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-orange-100 text-orange-600">
                        {restaurant.logo ? (
                          <img
                            src={restaurant.logo}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ChefHat size={23} />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-bold text-[#25251f]">
                          {restaurant.name}
                        </h3>

                        {restaurant.address && (
                          <p className="mt-1 flex items-center gap-1 truncate text-xs text-[#89877e]">
                            <MapPin size={13} className="shrink-0" />
                            {typeof restaurant.address === "string"
                              ? restaurant.address
                              : restaurant.address.city || ""}
                          </p>
                        )}

                        {restaurant.description && (
                          <p className="mt-1 truncate text-xs text-[#89877e]">
                            {restaurant.description}
                          </p>
                        )}
                      </div>

                      <span className="flex shrink-0 items-center gap-1 text-xs font-bold text-orange-600 sm:text-sm">
                        Menu
                        <ArrowRight
                          size={17}
                          className="transition group-hover:translate-x-1"
                        />
                      </span>
                    </button>
                  ))}
                </div>
              ) : searched && !error ? (
                <div className="p-6 text-center">
                  <ChefHat className="mx-auto text-orange-300" size={30} />

                  <p className="mt-3 font-bold text-[#25251f]">
                    No restaurants found
                  </p>

                  <p className="mt-1 text-sm text-[#89877e]">
                    Try another restaurant name or city.
                  </p>
                </div>
              ) : null}

              {error && (
                <p
                  role="alert"
                  className="p-4 text-center text-sm text-red-600"
                >
                  {error}
                </p>
              )}
            </div>
          )}
        </div>

        <p className="mt-4 text-center text-xs text-[#89877e]">
          Type at least 2 characters to discover restaurants.
        </p>
      </div>
    </section>
  );
}
