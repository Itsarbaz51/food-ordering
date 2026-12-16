"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Clock3, MapPin, Search, Star } from "lucide-react";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

export default function MarketplaceHome({ restaurants, categories, products }) {
  const [showAllRestaurants, setShowAllRestaurants] = useState(false);
  const popularRef = useRef(null);
  const visibleRestaurants = showAllRestaurants ? restaurants : restaurants.slice(0, 12);

  useEffect(() => {
    if (!products.length) return undefined;
    const timer = setInterval(() => {
      const slider = popularRef.current;
      if (!slider) return;
      const reachedEnd = slider.scrollLeft + slider.clientWidth >= slider.scrollWidth - 8;
      slider.scrollTo({ left: reachedEnd ? 0 : slider.scrollLeft + 220, behavior: "smooth" });
    }, 3200);
    return () => clearInterval(timer);
  }, [products.length]);
  return <section className="bg-[#fffaf3] pb-16 text-[#202219]">
    <div className="mx-auto max-w-7xl px-5 pt-5 sm:px-8">
      <div className="relative overflow-hidden rounded-[2rem] bg-[#202219] px-6 py-12 text-white shadow-2xl sm:px-12 sm:py-16">
        <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-[#e9582a]/40 blur-3xl" />
        <div className="relative max-w-2xl"><p className="text-sm font-bold uppercase tracking-[.2em] text-[#ffad8f]">Good food, delivered simply</p><h1 className="mt-4 text-4xl font-black leading-tight sm:text-6xl">Order food you’ll love in Jaipur</h1><p className="mt-4 max-w-xl text-white/65">Discover local restaurants, popular dishes and fresh flavours near you.</p><div className="mt-7 flex max-w-xl items-center gap-3 rounded-2xl bg-white p-2 text-[#73746a] shadow-xl"><Search size={20} className="ml-3" /><span className="text-sm">Search for restaurant or food</span></div></div>
      </div>

      <SliderHeading title="What's on your mind?" />
      <div className="market-slider -mx-1 flex gap-4 overflow-x-auto pb-4">
        {categories.map((category) => <Link href={category.restaurantSlug ? `/r/${category.restaurantSlug}` : "#restaurants"} key={category.id} className="group min-w-[112px] text-center"><div className="mx-auto h-24 w-24 overflow-hidden rounded-full bg-[#f6f2ea] shadow-sm transition duration-300 group-hover:-translate-y-1 group-hover:shadow-lg">{category.image ? <img src={category.image} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-110" /> : <span className="grid h-full place-items-center text-4xl">🍽️</span>}</div><p className="mt-2 text-sm font-bold text-[#56584e]">{category.name}</p></Link>)}
      </div>

      <SliderHeading title="Top restaurants near you" />
      <div id="restaurants" className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {visibleRestaurants.map((restaurant) => <Link href={`/r/${restaurant.slug}`} key={restaurant.id} className="group overflow-hidden rounded-2xl border border-[#eee5d7] bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"><div className="h-44 overflow-hidden bg-[#f6f2ea]">{restaurant.coverImage ? <img src={restaurant.coverImage} alt={restaurant.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : <div className="grid h-full place-items-center text-5xl">🍴</div>}</div><div className="p-4"><h3 className="truncate text-lg font-black">{restaurant.name}</h3><div className="mt-2 flex items-center gap-3 text-xs text-[#73746a]"><span className="inline-flex items-center gap-1 rounded-full bg-[#edf3e6] px-2 py-1 font-bold text-[#54813e]"><Star size={12} fill="currentColor" /> 4.5</span><span className="inline-flex items-center gap-1"><Clock3 size={13} /> 25-35 mins</span></div><p className="mt-2 line-clamp-1 text-sm text-[#89877e]">{restaurant.description || "Fresh food and local favourites"}</p><p className="mt-2 inline-flex items-center gap-1 text-xs text-[#89877e]"><MapPin size={12} />{restaurant.city || "Jaipur"}</p></div></Link>)}
      </div>
      {restaurants.length > 12 && <button type="button" onClick={() => setShowAllRestaurants((current) => !current)} className="mx-auto mt-10 flex w-full max-w-md items-center justify-center gap-2 rounded-2xl border border-[#dedede] bg-white py-4 font-bold text-[#e9582a] transition hover:border-[#e9582a] hover:shadow-md">{showAllRestaurants ? "Show less" : "Show more"}<span className={`text-lg transition ${showAllRestaurants ? "rotate-180" : ""}`}>⌄</span></button>}

      <SliderHeading title="Popular dishes" />
      <div ref={popularRef} className="market-slider -mx-1 flex gap-4 overflow-x-auto pb-4">{products.map((product) => <Link href={`/r/${product.restaurantSlug}`} key={product.id} className="group min-w-[190px] overflow-hidden rounded-2xl border border-[#eee5d7] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"><div className="h-36 overflow-hidden bg-[#f6f2ea]">{product.image ? <img src={product.image} alt={product.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-110" /> : <div className="grid h-full place-items-center text-4xl">🍛</div>}</div><div className="p-3"><p className="text-xs font-semibold text-[#e9582a]">{product.restaurantName}</p><h3 className="mt-1 truncate font-black">{product.name}</h3><p className="mt-1 font-bold">{money(product.price)}</p></div></Link>)}</div>
    </div>
  </section>;
}

function SliderHeading({ title }) { return <div className="mt-10 flex items-end justify-between"><h2 className="text-2xl font-black sm:text-3xl">{title}</h2><button type="button" className="text-sm font-bold text-[#e9582a]">View all <ArrowRight className="ml-1 inline" size={15} /></button></div>; }
