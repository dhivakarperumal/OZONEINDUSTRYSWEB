import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Archive,
  CheckCircle2,
  Eye,
  ImagePlus,
  LoaderCircle,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Tag,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";
import api, { getBackendAssetUrl } from "../../api";
import productsData from "../../data/products.json";
import AddProduct from "./AddProduct";
import ProductPreview from "./ProductPreview";

const initialCategories = [...new Set(productsData.map((product) => product.category))];
const initialBadges = [...new Set(productsData.map((product) => product.badge).filter(Boolean))];

function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState(initialCategories);
  const [managedCategories, setManagedCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState("All");
  const [badge, setBadge] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formProduct, setFormProduct] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [previewProduct, setPreviewProduct] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        search: search.trim(),
        category,
        status,
        badge,
      });
      const { data } = await api.get(`/api/admin/products?${params.toString()}`);
      if (!Array.isArray(data?.products) || !Array.isArray(data?.categories)) {
        throw new Error("The products response was invalid.");
      }
      setProducts(data.products);
      setCategories([...new Set([...initialCategories, ...data.categories])]);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [search, category, status, badge]);

  useEffect(() => {
    const timeout = window.setTimeout(loadProducts, 250);
    return () => window.clearTimeout(timeout);
  }, [loadProducts]);

  useEffect(() => {
    let active = true;
    const loadManagedCategories = async () => {
      try {
        const { data } = await api.get("/api/admin/categories?status=Active");
        if (!Array.isArray(data?.categories)) {
          throw new Error("The category options response was invalid.");
        }
        if (active) {
          setManagedCategories(data.categories.map((item) => item.name));
        }
      } catch (requestError) {
        if (active) toast.error(`Could not load managed categories: ${requestError.message}`);
      }
    };
    loadManagedCategories();
    return () => {
      active = false;
    };
  }, []);

  const categoryOptions = useMemo(
    () => [...new Set([...categories, ...managedCategories])],
    [categories, managedCategories],
  );
  const badgeOptions = useMemo(
    () => [...new Set([...initialBadges, ...products.map((product) => product.badge).filter(Boolean)])],
    [products],
  );
  const activeCount = products.filter((product) => product.isActive).length;
  const inactiveCount = products.filter((product) => !product.isActive).length;

  const openCreateForm = () => {
    setFormProduct(null);
    setFormOpen(true);
  };

  const openEditForm = (product) => {
    setFormProduct(product);
    setFormOpen(true);
    setPreviewProduct(null);
  };

  const saveProduct = async (formData) => {
    setSaving(true);
    try {
      if (formProduct) {
        await api.put(`/api/admin/products/${formProduct.id}`, formData);
        toast.success("Product updated.");
      } else {
        await api.post("/api/admin/products", formData);
        toast.success("Product created.");
      }
      setFormOpen(false);
      setFormProduct(null);
      await loadProducts();
    } catch (requestError) {
      toast.error(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const deactivateProduct = async (product) => {
    const confirmed = window.confirm(
      `Deactivate "${product.name}" (${product.productId})? It will remain in your product records.`,
    );
    if (!confirmed) return;

    try {
      await api.delete(`/api/admin/products/${product.id}`);
      toast.success("Product deactivated.");
      await loadProducts();
    } catch (requestError) {
      toast.error(requestError.message);
    }
  };

  return (
    <div className="space-y-6 pb-4">
      <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[#061844] via-[#082558] to-[#0A5253] p-6 text-white shadow-[0_18px_45px_rgba(8,26,89,0.16)] sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-16 -z-10 h-56 w-56 rounded-full bg-[#38B6FF]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 left-1/3 -z-10 h-56 w-56 rounded-full bg-[#08C98B]/20 blur-3xl"
        />
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-200">
              <Package className="h-3.5 w-3.5" />
              Catalog Management
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Product Management
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-blue-100/80">
              Manage product details, specifications, options, badges, and images.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={loadProducts}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center gap-2 rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] shadow-lg shadow-emerald-950/25 transition hover:-translate-y-0.5 hover:bg-[#34D399]"
            >
              <Plus className="h-4 w-4" />
              Add Product
            </button>
          </div>
        </div>
      </section>

      <section aria-label="Product summary" className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Matching Products", value: products.length, icon: Package, tone: "bg-blue-50 text-blue-700" },
          { label: "Active Products", value: activeCount, icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-700" },
          { label: "Inactive Products", value: inactiveCount, icon: Archive, tone: "bg-slate-100 text-slate-600" },
        ].map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}>
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold text-slate-500">{label}</p>
              <p className="text-xl font-extrabold text-[#081A59]">{value}</p>
            </div>
          </div>
        ))}
      </section>

      <section
        aria-label="Search and filter products"
        className="grid gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:grid-cols-2 xl:grid-cols-4"
      >
        <label className="relative block sm:col-span-2 xl:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search product names..."
            aria-label="Search by product name"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-9 pr-3 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
          />
        </label>
        <label>
          <span className="sr-only">Filter by category</span>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            aria-label="Filter by category"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
          >
            <option value="All">All categories</option>
            {categories.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </label>
        <label>
          <span className="sr-only">Filter by status</span>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            aria-label="Filter by status"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
          >
            <option value="All">All statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </label>
        <label>
          <span className="sr-only">Filter by badge</span>
          <select
            value={badge}
            onChange={(event) => setBadge(event.target.value)}
            aria-label="Filter by badge"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
          >
            <option value="All">All badges</option>
            {badgeOptions.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </label>
      </section>

      {error ? (
        <section className="flex flex-col items-center rounded-2xl border border-rose-100 bg-white px-6 py-14 text-center shadow-sm">
          <ShieldAlert className="h-9 w-9 text-rose-500" />
          <h2 className="mt-3 font-bold text-slate-800">Could not load products</h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">{error}</p>
          <button
            type="button"
            onClick={loadProducts}
            className="mt-4 rounded-lg bg-[#081A59] px-4 py-2 text-sm font-semibold text-white"
          >
            Try again
          </button>
        </section>
      ) : loading ? (
        <div className="flex min-h-56 items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white text-sm font-medium text-slate-500">
          <LoaderCircle className="h-5 w-5 animate-spin text-emerald-600" />
          Loading products...
        </div>
      ) : products.length === 0 ? (
        <section className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white px-6 py-14 text-center shadow-sm">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-400">
            <ImagePlus className="h-7 w-7" />
          </span>
          <h2 className="mt-4 font-bold text-slate-800">
            {search || category !== "All" || badge !== "All" || status !== "All"
              ? "No matching products"
              : "No products in your admin catalog"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {search || category !== "All" || badge !== "All" || status !== "All"
              ? "Adjust your filters or try a different product name."
              : "Add your first product to get started."}
          </p>
          {!search && category === "All" && badge === "All" && status === "All" && (
            <button
              type="button"
              onClick={openCreateForm}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#081A59] px-4 py-2.5 text-sm font-bold text-white"
            >
              <Plus className="h-4 w-4" />
              Add Product
            </button>
          )}
        </section>
      ) : (
        <section aria-label="Product records" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((product, index) => (
            <article
              key={product.id}
              className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                {product.coverImage ? (
                  <img
                    src={getBackendAssetUrl(product.coverImage)}
                    alt={product.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-slate-300">
                    <ImagePlus className="h-10 w-10" />
                  </div>
                )}
                <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                  {product.badge && (
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold text-white shadow ${product.badgeColor}`}>
                      {product.badge}
                    </span>
                  )}
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold shadow ${
                    product.isActive ? "bg-emerald-400 text-emerald-950" : "bg-slate-200 text-slate-700"
                  }`}>
                    {product.status}
                  </span>
                </div>
                <span className="absolute right-3 top-3 rounded-lg bg-slate-950/55 px-2 py-1 font-mono text-[10px] font-bold text-white backdrop-blur">
                  {product.productId}
                </span>
                {product.gallery.length > 0 && (
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-lg bg-slate-950/55 px-2 py-1 text-[10px] font-bold text-white backdrop-blur">
                    <ImagePlus className="h-3 w-3" />
                    {product.gallery.length + product.additionalImages.length + 1} images
                  </span>
                )}
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                    <Tag className="h-3 w-3" />
                    {product.category}
                  </span>
                  <span className="text-[11px] font-semibold tabular-nums text-slate-400">
                    S No. {index + 1}
                  </span>
                </div>
                <h2 className="mt-2 line-clamp-1 text-base font-extrabold text-[#081A59]">{product.name}</h2>
                <p className="mt-1 line-clamp-2 min-h-10 text-xs leading-relaxed text-slate-500">
                  {product.shortDescription}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {product.features.slice(0, 3).map((feature, featureIndex) => (
                    <span
                      key={`${product.id}-${featureIndex}`}
                      className="max-w-36 truncate rounded-md bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-500"
                      title={feature}
                    >
                      {feature}
                    </span>
                  ))}
                  {product.features.length > 3 && (
                    <span className="rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">
                      +{product.features.length - 3}
                    </span>
                  )}
                </div>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => setPreviewProduct(product)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </button>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditForm(product)}
                      aria-label={`Edit ${product.name}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#081A59] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#102a78]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deactivateProduct(product)}
                      disabled={!product.isActive}
                      aria-label={`Deactivate ${product.name}`}
                      title={product.isActive ? "Deactivate product" : "Already inactive"}
                      className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {formOpen && (
        <AddProduct
          key={formProduct?.id || "new-product"}
          product={formProduct}
          categories={categoryOptions}
          saving={saving}
          onClose={() => {
            setFormOpen(false);
            setFormProduct(null);
          }}
          onSave={saveProduct}
        />
      )}
      {previewProduct && (
        <ProductPreview
          product={previewProduct}
          onClose={() => setPreviewProduct(null)}
          onEdit={() => openEditForm(previewProduct)}
        />
      )}
    </div>
  );
}

export default Products;
