"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Layers3,
  Pencil,
  Plus,
  Search,
  Trash2,
  Utensils,
  X,
} from "lucide-react";

const emptyProduct = {
  categoryId: "",
  name: "",
  description: "",
  image: "",
  images: [],
  price: "",
  discountPrice: "",
  foodType: "veg",
  isAvailable: true,
  preparationTime: 15,
  isActive: true,
  sortOrder: 0,
};
const emptyCategory = {
  name: "",
  description: "",
  image: "",
  images: [],
  sortOrder: 0,
  isActive: true,
};
const firstProductImage = (product) =>
  typeof product.images?.[0] === "string"
    ? product.images[0]
    : product.images?.[0]?.url || product.image;
const firstCategoryImage = (category) =>
  typeof category.images?.[0] === "string"
    ? category.images[0]
    : category.images?.[0]?.url || category.image;
const imageUrl = (image) =>
  typeof image === "string" ? image : image?.url || "";
const apiErrorMessage = (result, fallback) => {
  const errors = result?.errors?.fieldErrors || result?.errors || {};
  const details = Object.entries(errors).flatMap(([field, messages]) => {
    const values = Array.isArray(messages)
      ? messages
      : typeof messages === "object" && messages
        ? Object.values(messages).flat()
        : [messages];
    return values
      .filter(Boolean)
      .map((message) => `${field}: ${String(message)}`);
  });
  return details.length ? details.join(" • ") : result?.message || fallback;
};
const normalizeProductImages = (product) =>
  product.images?.length
    ? product.images
        .map((image) => ({
          url: imageUrl(image),
          fileId:
            typeof image === "string" ? "legacy" : image.fileId || "legacy",
        }))
        .filter((image) => image.url)
    : product.image
      ? [{ url: product.image, fileId: "legacy" }]
      : [];
const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

export default function MenuManager() {
  const [tab, setTab] = useState("products");
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [productCategory, setProductCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [productModal, setProductModal] = useState(false);
  const [categoryModal, setCategoryModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editingCategory, setEditingCategory] = useState(null);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [categoryForm, setCategoryForm] = useState(emptyCategory);
  const [productFiles, setProductFiles] = useState([]);
  const [categoryFiles, setCategoryFiles] = useState([]);
  const [pageSize, setPageSize] = useState(12);
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [productResponse, categoryResponse] = await Promise.all([
        fetch("/api/products", { cache: "no-store" }),
        fetch("/api/categories", { cache: "no-store" }),
      ]);
      const [productResult, categoryResult] = await Promise.all([
        productResponse.json(),
        categoryResponse.json(),
      ]);
      if (!productResponse.ok)
        throw new Error(productResult.message || "Unable to load menu items");
      if (!categoryResponse.ok)
        throw new Error(categoryResult.message || "Unable to load categories");
      setProducts(productResult.data || []);
      setCategories(categoryResult.data || []);
      setError("");
    } catch (err) {
      setError(err.message || "Unable to load menu");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    setPage(1);
    setPageSize(12);
  }, [tab]);

  function openProduct(product = null) {
    setEditingProduct(product);
    setProductForm(
      product
        ? {
            categoryId: product.categoryId?._id || product.categoryId || "",
            name: product.name || "",
            description: product.description || "",
            image: product.image || "",
            images: normalizeProductImages(product),
            price: product.price ?? "",
            discountPrice: product.discountPrice ?? "",
            foodType: product.foodType || "veg",
            isAvailable: product.isAvailable ?? true,
            preparationTime: product.preparationTime ?? 15,
            isActive: product.isActive ?? true,
            sortOrder: product.sortOrder ?? 0,
          }
        : { ...emptyProduct, categoryId: categories[0]?._id || "" },
    );
    setProductFiles([]);
    setProductModal(true);
    setError("");
  }

  function openCategory(category = null) {
    setEditingCategory(category);
    setCategoryForm(
      category
        ? {
            name: category.name,
            description: category.description || "",
            image: category.image || "",
            images: category.images?.length
              ? category.images
              : category.image
                ? [{ url: category.image, fileId: "" }]
                : [],
            sortOrder: category.sortOrder || 0,
            isActive: category.isActive,
          }
        : emptyCategory,
    );
    setCategoryFiles([]);
    setCategoryModal(true);
    setError("");
  }

  async function uploadImages(files, endpoint) {
    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));
    const response = await fetch(endpoint, { method: "POST", body: formData });
    const result = await response.json();
    if (!response.ok)
      throw new Error(apiErrorMessage(result, "Unable to upload images"));
    return result.data.images;
  }

  async function saveProduct(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (productForm.images.length + productFiles.length < 2)
        throw new Error("Product me minimum 2 images required hain");
      if (productForm.images.length + productFiles.length > 5)
        throw new Error("Product me maximum 5 images allowed hain");
      const uploadedImages = productFiles.length
        ? await uploadImages(productFiles, "/api/upload/product-image")
        : [];
      const images = productFiles.length
        ? [...productForm.images, ...uploadedImages]
        : productForm.images;
      if (!images || images.length < 2 || images.length > 5)
        throw new Error(
          "Product me minimum 2 aur maximum 5 images required hain",
        );
      const payload = {
        ...productForm,
        images,
        image: imageUrl(images[0]),
        price: Number(productForm.price),
        discountPrice:
          productForm.discountPrice === ""
            ? null
            : Number(productForm.discountPrice),
        preparationTime: Number(productForm.preparationTime),
        sortOrder: Number(productForm.sortOrder),
      };
      const response = await fetch(
        editingProduct
          ? `/api/products/${editingProduct._id}`
          : "/api/products",
        {
          method: editingProduct ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const result = await response.json();
      if (!response.ok)
        throw new Error(apiErrorMessage(result, "Unable to save product"));
      setProductModal(false);
      setProductFiles([]);
      await load();
    } catch (err) {
      setError(err.message || "Unable to save product");
    } finally {
      setSaving(false);
    }
  }

  async function saveCategory(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const images = categoryFiles.length
        ? await uploadImages(categoryFiles, "/api/upload/category-image")
        : categoryForm.images;
      if (!images || images.length !== 1)
        throw new Error("Category me exactly 1 image required hai");
      const response = await fetch(
        editingCategory
          ? `/api/categories/${editingCategory._id}`
          : "/api/categories",
        {
          method: editingCategory ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...categoryForm,
            images,
            image: images[0].url,
            sortOrder: Number(categoryForm.sortOrder),
          }),
        },
      );
      const result = await response.json();
      if (!response.ok)
        throw new Error(apiErrorMessage(result, "Unable to save category"));
      setCategoryModal(false);
      setCategoryFiles([]);
      await load();
    } catch (err) {
      setError(err.message || "Unable to save category");
    } finally {
      setSaving(false);
    }
  }

  async function deactivate(type, item) {
    if (
      !window.confirm(`Remove ${item.name}? It will be hidden from your menu.`)
    )
      return;
    try {
      const response = await fetch(`/api/${type}/${item._id}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(apiErrorMessage(result, "Unable to remove item"));
      await load();
    } catch (err) {
      setError(err.message || "Unable to remove item");
    }
  }

  async function restoreProduct(product) {
    setError("");
    try {
      const response = await fetch(`/api/products/${product._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: true, isAvailable: true }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(apiErrorMessage(result, "Unable to unhide product"));
      await load();
    } catch (err) {
      setError(err.message || "Unable to unhide product");
    }
  }

  async function restoreCategory(category) {
    setError("");
    try {
      const response = await fetch(`/api/categories/${category._id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: true }) });
      const result = await response.json();
      if (!response.ok) throw new Error(apiErrorMessage(result, "Unable to unhide category"));
      await load();
    } catch (err) { setError(err.message || "Unable to unhide category"); }
  }

  const filteredProducts = products.filter(
    (product) =>
      (!productCategory ||
        product.categoryId?._id === productCategory ||
        product.categoryId === productCategory) &&
      `${product.name} ${product.categoryId?.name || ""}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const filteredCategories = categories.filter((category) =>
    category.name.toLowerCase().includes(search.toLowerCase()),
  );
  const activeItems =
    tab === "products" ? filteredProducts : filteredCategories;
  const pageCount = Math.max(1, Math.ceil(activeItems.length / pageSize));
  const pagedItems = activeItems.slice((page - 1) * pageSize, page * pageSize);
  const resetListing = () => setPage(1);
  const changePageSize = (event) => {
    setPageSize(Number(event.target.value));
    setPage(1);
  };
  const visibleProducts = filteredProducts.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );
  const visibleCategories = filteredCategories.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );
  const inputClass =
    "mt-1.5 w-full rounded-xl border border-[#e5dfd4] bg-white px-3.5 py-3 text-sm outline-none transition focus:border-[#e9582a]";
  const labelClass = "block text-sm font-semibold text-[#56584e]";

  return (
    <>
      <main className="px-5 py-7 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-bold uppercase tracking-[.15em] text-[#e9582a]">
                Menu setup
              </p>
              <h1 className="mt-2 text-3xl font-black text-[#202219] sm:text-4xl">
                Products & categories
              </h1>
              <p className="mt-2 text-[#73746a]">
                Keep your restaurant menu accurate and up to date.
              </p>
            </div>
            <button
              onClick={() =>
                tab === "products" ? openProduct() : openCategory()
              }
              className="inline-flex items-center gap-2 rounded-xl bg-[#e9582a] px-4 py-3 text-sm font-bold text-white hover:bg-[#cf4821]"
            >
              <Plus size={17} /> Add{" "}
              {tab === "products" ? "product" : "category"}
            </button>
          </header>
          <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
            <div className="flex rounded-xl border border-[#e5dfd4] bg-white p-1">
              {[
                { id: "products", label: "Products", icon: Utensils },
                { id: "categories", label: "Categories", icon: Layers3 },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => {
                    setTab(id);
                    setSearch("");
                    setProductCategory("");
                  }}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold ${tab === id ? "bg-[#202219] text-white" : "text-[#73746a] hover:bg-[#f6f2ea]"}`}
                >
                  <Icon size={16} />
                  {label}
                </button>
              ))}
            </div>
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              {tab === "products" && (
                <select
                  value={productCategory}
                  onChange={(event) => setProductCategory(event.target.value)}
                  className="rounded-xl border border-[#e5dfd4] bg-white px-3.5 py-3 text-sm font-semibold text-[#56584e] outline-none focus:border-[#e9582a]"
                >
                  <option value="">All categories</option>
                  {categories.map((category) => (
                    <option key={category._id} value={category._id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              )}
              <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-[#e5dfd4] bg-white px-3.5 sm:w-72">
                <Search size={17} className="text-[#89877e]" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={`Search ${tab}...`}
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
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#73746a]">
              Showing {activeItems.length ? (page - 1) * pageSize + 1 : 0}-
              {Math.min(page * pageSize, activeItems.length)} of{" "}
              {activeItems.length}
            </p>
            <label className="flex items-center gap-2 text-sm font-semibold text-[#56584e]">
              Items per page
              <select
                value={pageSize}
                onChange={changePageSize}
                className="rounded-xl border border-[#e5dfd4] bg-white px-3 py-2.5"
              >
                <option value={12}>12</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={200}>200</option>
              </select>
            </label>
            {tab === "categories" && pageCount > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() => setPage((current) => current - 1)}
                  className="rounded-xl border px-3 py-2 text-sm font-bold disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="text-sm font-semibold">
                  {page} / {pageCount}
                </span>
                <button
                  type="button"
                  disabled={page === pageCount}
                  onClick={() => setPage((current) => current + 1)}
                  className="rounded-xl border px-3 py-2 text-sm font-bold disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </div>
          {error && (
            <p
              role="alert"
              className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}
          {loading ? (
            <div className="py-20 text-center text-sm text-[#89877e]">
              Loading your menu...
            </div>
          ) : tab === "products" ? (
            visibleProducts.length ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {visibleProducts.map((product) => {
                  const image = firstProductImage(product);
                  return (
                    <article
                      key={product._id}
                      className="overflow-hidden rounded-2xl border border-[#eee5d7] bg-white"
                    >
                      {image ? (
                        <img
                          src={image}
                          alt={product.name}
                          className="h-40 w-full object-cover"
                        />
                      ) : (
                        <div className="grid h-28 place-items-center bg-[#f6f2ea] text-sm text-[#aaa69b]">
                          No photo
                        </div>
                      )}
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h2 className="font-bold text-[#202219]">
                              {product.name}
                            </h2>
                            <p className="mt-1 text-xs text-[#89877e]">
                              {product.categoryId?.name || "Uncategorized"} ·{" "}
                              {product.foodType?.replace("_", " ")}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-bold ${!product.isActive ? "bg-red-50 text-red-700" : product.isAvailable ? "bg-[#edf3e6] text-[#54813e]" : "bg-[#f1ece2] text-[#73746a]"}`}
                          >
                            {!product.isActive
                              ? "Hidden"
                              : product.isAvailable
                                ? "Available"
                                : "Sold out"}
                          </span>
                        </div>
                        <p className="mt-3 text-xl font-black">
                          {money(product.discountPrice ?? product.price)}
                        </p>
                        <div className="mt-4 flex gap-2 border-t border-[#f0eee9] pt-3">
                          <Link
                            href={`/dashboard/menu/${product._id}`}
                            className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-bold text-[#e9582a] hover:bg-[#fff0e7]"
                          >
                            View
                          </Link>
                          <button
                            onClick={() => openProduct(product)}
                            className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-bold text-[#56584e] hover:bg-[#f6f2ea]"
                          >
                            <Pencil size={14} /> Edit
                          </button>
                    {product.isActive ? (
                            <button
                              onClick={() => deactivate("products", product)}
                              className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-bold text-[#b34a35] hover:bg-red-50"
                            >
                              <Trash2 size={14} /> Remove
                            </button>
                    ) : (
                      <button
                        onClick={() => restoreProduct(product)}
                        className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-bold text-[#54813e] hover:bg-[#edf3e6]"
                      >
                        Unhide
                      </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <Empty
                title="No products yet"
                detail="Add your first item to start building the customer menu."
              />
            )
          ) : visibleCategories.length ? (
            <div className="mt-5 overflow-hidden rounded-2xl border border-[#eee5d7] bg-white">
              <div className="grid grid-cols-[1fr_auto] gap-3 border-b bg-[#faf8f3]  px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#89877e]">
                <span>Category</span>
                <span>Actions</span>
              </div>
              {visibleCategories.map((category) => (
                <div
                  key={category._id}
                  className="grid grid-cols-[1fr_auto] w-fit items-center gap-3 border-b border-[#f0eee9] px-5 py-4 last:border-0"
                >
                  <div className="flex flex-wrap items-center gap-2 ">
                    <div>
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[#f6f2ea]">
                          {firstCategoryImage(category) ? (
                            <img
                              src={firstCategoryImage(category)}
                              alt={category.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="grid h-full place-items-center text-[10px] text-[#aaa69b]">
                              No image
                            </span>
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-[#202219]">
                            {category.name}
                          </p>
                          <p className="mt-1 text-sm text-[#89877e]">
                            {category.description
                              ? `${category.description.slice(0, 24)}${category.description.length > 24 ? "..." : ""}`
                              : "No description"}
                          </p>
                        </div>
                      </div>
                      {!category.isActive && (
                        <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700">
                          Hidden
                        </span>
                      )}
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => openCategory(category)}
                        aria-label={`Edit ${category.name}`}
                        className="rounded-lg p-2 text-[#56584e] hover:bg-[#f6f2ea]"
                      >
                        <Pencil size={16} />
                      </button>
                      {category.isActive ? (
                        <button
                          onClick={() => deactivate("categories", category)}
                          aria-label={`Remove ${category.name}`}
                          className="rounded-lg p-2 text-[#b34a35] hover:bg-red-50"
                        >
                          <Trash2 size={16} />
                        </button>
                      ) : (
                        <button
                          onClick={() => restoreCategory(category)}
                          className="rounded-lg px-2 py-2 text-xs font-bold text-[#54813e] hover:bg-[#edf3e6]"
                        >
                          Unhide
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Empty
              title="No categories yet"
              detail="Create categories to organize your customer menu."
            />
          )}
        </div>
        {productModal && (
          <Modal
            title={editingProduct ? "Edit product" : "Add a product"}
            onClose={() => setProductModal(false)}
          >
            <form onSubmit={saveProduct} className="grid gap-4 sm:grid-cols-2">
              <label className={`${labelClass} sm:col-span-2`}>
                Product name
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={productForm.name}
                  onChange={(e) =>
                    setProductForm({ ...productForm, name: e.target.value })
                  }
                  className={inputClass}
                />
              </label>
              <label className={`${labelClass} sm:col-span-2`}>
                Category
                <select
                  required
                  value={productForm.categoryId}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      categoryId: e.target.value,
                    })
                  }
                  className={inputClass}
                >
                  <option value="">Choose category</option>
                  {categories
                    .filter((c) => c.isActive)
                    .map((category) => (
                      <option key={category._id} value={category._id}>
                        {category.name}
                      </option>
                    ))}
                </select>
              </label>
              <label className={`${labelClass} sm:col-span-2`}>
                Description
                <textarea
                  maxLength={1000}
                  rows={2}
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      description: e.target.value,
                    })
                  }
                  className={inputClass}
                />
              </label>
              <label className={labelClass}>
                Price (₹)
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={productForm.price}
                  onChange={(e) =>
                    setProductForm({ ...productForm, price: e.target.value })
                  }
                  className={inputClass}
                />
              </label>
              <label className={labelClass}>
                Discount price (₹)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={productForm.discountPrice}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      discountPrice: e.target.value,
                    })
                  }
                  className={inputClass}
                />
              </label>
              <label className={labelClass}>
                Food type
                <select
                  value={productForm.foodType}
                  onChange={(e) =>
                    setProductForm({ ...productForm, foodType: e.target.value })
                  }
                  className={inputClass}
                >
                  <option value="veg">Vegetarian</option>
                  <option value="egg">Contains egg</option>
                  <option value="non_veg">Non-vegetarian</option>
                </select>
              </label>
              <label className={labelClass}>
                Prep time (minutes)
                <input
                  type="number"
                  min="0"
                  max="300"
                  value={productForm.preparationTime}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      preparationTime: e.target.value,
                    })
                  }
                  className={inputClass}
                />
              </label>
              <label className={`${labelClass} sm:col-span-2`}>
                Product images (minimum 2, maximum 5)
                <input
                  required={!editingProduct}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    setError(
                      files.length > 5
                        ? "Maximum 5 product images allowed"
                        : "",
                    );
                    setProductFiles(files.slice(0, 5));
                  }}
                  className={inputClass}
                />
                <span className="mt-1 block text-xs font-normal text-[#89877e]">
                  {productFiles.length
                    ? `${productFiles.length} new image(s) selected`
                    : `${productForm.images?.length || 0} saved image(s)`}
                </span>
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold text-[#56584e]">
                <input
                  type="checkbox"
                  checked={productForm.isAvailable}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      isAvailable: e.target.checked,
                    })
                  }
                />{" "}
                Available to order
              </label>
              <div className="flex justify-end gap-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setProductModal(false)}
                  className="rounded-xl border px-4 py-2.5 text-sm font-bold"
                >
                  Cancel
                </button>
                <button
                  disabled={saving || !categories.some((c) => c.isActive)}
                  className="rounded-xl bg-[#e9582a] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save product"}
                </button>
              </div>
            </form>
          </Modal>
        )}
        {categoryModal && (
          <Modal
            title={editingCategory ? "Edit category" : "Add a category"}
            onClose={() => setCategoryModal(false)}
          >
            <form onSubmit={saveCategory} className="space-y-4">
              <label className={labelClass}>
                Category name
                <input
                  required
                  minLength={2}
                  maxLength={60}
                  value={categoryForm.name}
                  onChange={(e) =>
                    setCategoryForm({ ...categoryForm, name: e.target.value })
                  }
                  className={inputClass}
                />
              </label>
              <label className={labelClass}>
                Description
                <textarea
                  maxLength={500}
                  rows={3}
                  value={categoryForm.description}
                  onChange={(e) =>
                    setCategoryForm({
                      ...categoryForm,
                      description: e.target.value,
                    })
                  }
                  className={inputClass}
                />
              </label>
              <label className={labelClass}>
                Display order
                <input
                  type="number"
                  min="0"
                  value={categoryForm.sortOrder}
                  onChange={(e) =>
                    setCategoryForm({
                      ...categoryForm,
                      sortOrder: e.target.value,
                    })
                  }
                  className={inputClass}
                />
              </label>
              <label className={labelClass}>
                Category image (exactly 1)
                <input
                  required={!editingCategory}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) =>
                    setCategoryFiles(
                      e.target.files?.[0] ? [e.target.files[0]] : [],
                    )
                  }
                  className={inputClass}
                />
                <span className="mt-1 block text-xs font-normal text-[#89877e]">
                  {categoryFiles[0]?.name ||
                    (categoryForm.images?.length
                      ? "1 saved image"
                      : "No image selected")}
                </span>
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold text-[#56584e]">
                <input
                  type="checkbox"
                  checked={categoryForm.isActive}
                  onChange={(e) =>
                    setCategoryForm({
                      ...categoryForm,
                      isActive: e.target.checked,
                    })
                  }
                />{" "}
                Show category on menu
              </label>
              {error && <p className="text-sm text-red-700">{error}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCategoryModal(false)}
                  className="rounded-xl border px-4 py-2.5 text-sm font-bold"
                >
                  Cancel
                </button>
                <button
                  disabled={saving}
                  className="rounded-xl bg-[#e9582a] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save category"}
                </button>
              </div>
            </form>
          </Modal>
        )}
        <div className="mt-6 flex justify-center">
          {pageSize === 12 && page < pageCount && (
            <button
              type="button"
              onClick={() => setPage((current) => current + 1)}
              className="rounded-xl border border-[#e9582a] px-5 py-2.5 text-sm font-bold text-[#e9582a] hover:bg-[#fff0e7]"
            >
              See more
            </button>
          )}
        </div>
      </main>
      {productModal && (
        <ImagePreview
          images={productForm.images}
          files={productFiles}
          onRemoveSaved={(index) =>
            setProductForm((current) => ({
              ...current,
              images: current.images.filter(
                (_, imageIndex) => imageIndex !== index,
              ),
            }))
          }
          onRemoveNew={(index) =>
            setProductFiles((current) =>
              current.filter((_, fileIndex) => fileIndex !== index),
            )
          }
        />
      )}
    </>
  );
}

function Empty({ title, detail }) {
  return (
    <div className="mt-5 rounded-2xl border border-dashed border-[#ded9cf] bg-white py-16 text-center">
      <p className="font-bold text-[#202219]">{title}</p>
      <p className="mt-2 text-sm text-[#89877e]">{detail}</p>
    </div>
  );
}
function Modal({ title, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-[#fffaf3] p-5 shadow-2xl sm:p-7"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-black text-[#202219]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-2 hover:bg-[#f1ece2]"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
function ImagePreview({ images = [], files = [], onRemoveSaved, onRemoveNew }) {
  return (
    <div className="fixed bottom-5 right-5 z-[60] w-72 rounded-2xl border border-[#eee5d7] bg-white p-3 shadow-2xl">
      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#89877e]">
        Image preview{" "}
        <span className="normal-case font-normal text-[#89877e]">
          ({images.length + files.length}/5)
        </span>
      </p>
      <div className="grid grid-cols-4 gap-2">
        {images.map((image, index) => (
          <div key={`saved-${image.url}-${index}`} className="relative">
            <img
              src={image.url}
              alt={`Saved image ${index + 1}`}
              className="aspect-square w-full rounded-lg border object-cover"
            />
            <button
              type="button"
              onClick={() => onRemoveSaved(index)}
              className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-red-600 text-xs font-bold text-white shadow"
              aria-label={`Remove saved image ${index + 1}`}
            >
              ×
            </button>
          </div>
        ))}
        {files.map((file, index) => (
          <div key={`new-${file.name}-${index}`} className="relative">
            <img
              src={URL.createObjectURL(file)}
              alt={`New image ${index + 1}`}
              className="aspect-square w-full rounded-lg border-2 border-[#e9582a] object-cover"
            />
            <button
              type="button"
              onClick={() => onRemoveNew(index)}
              className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-red-600 text-xs font-bold text-white shadow"
              aria-label={`Remove new image ${index + 1}`}
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-[#89877e]">
        Minimum 2 and maximum 5 images
      </p>
    </div>
  );
}
