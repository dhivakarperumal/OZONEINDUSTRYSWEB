import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Archive,
  CheckCircle2,
  ChevronDown,
  Eye,
  ImagePlus,
  LayoutGrid,
  List,
  LoaderCircle,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import api, { getBackendAssetUrl } from "../../api";
import DateFilter from "../DateFilter/DateFilter.jsx";
import {
  DEFAULT_DATE_RANGE,
  withDateRange,
} from "../DateFilter/dateFilterUtils.js";

function Products() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState("All");
  const [badge, setBadge] = useState("All");
  const [dateRange, setDateRange] = useState(DEFAULT_DATE_RANGE);
  const [viewMode, setViewMode] = useState("table");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const productRequestId = useRef(0);

  const loadProducts = useCallback(async () => {
    const requestId = ++productRequestId.current;
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        search: search.trim(),
        category,
        status,
        badge,
      });
      const [productResponse, categoryResponse] = await Promise.all([
        api.get(withDateRange(`/api/admin/products?${params.toString()}`, dateRange)),
        api.get("/api/admin/categories?status=All"),
      ]);
      if (!Array.isArray(productResponse.data?.products)) {
        throw new Error("The products response was invalid.");
      }
      if (!Array.isArray(categoryResponse.data?.categories)) {
        throw new Error("The categories response was invalid.");
      }
      if (requestId === productRequestId.current) {
        setProducts(productResponse.data.products);
        setCategories([
          ...new Set(categoryResponse.data.categories.map((item) => item.name)),
        ]);
      }
    } catch (requestError) {
      if (requestId === productRequestId.current) {
        setError(requestError.message);
      }
    } finally {
      if (requestId === productRequestId.current) setLoading(false);
    }
  }, [search, category, status, badge, dateRange]);

  useEffect(() => {
    const timeout = window.setTimeout(loadProducts, 250);
    return () => {
      window.clearTimeout(timeout);
      productRequestId.current += 1;
    };
  }, [loadProducts]);

  const badgeOptions = useMemo(
    () => [...new Set(products.map((product) => product.badge).filter(Boolean))],
    [products],
  );

  const activeCount = products.filter((product) => product.isActive).length;
  const inactiveCount = products.filter((product) => !product.isActive).length;
  const hasFilters = Boolean(
    search.trim() ||
      category !== "All" ||
      status !== "All" ||
      badge !== "All" ||
      dateRange.filter !== DEFAULT_DATE_RANGE.filter,
  );

  const resetFilters = () => {
    setSearch("");
    setCategory("All");
    setStatus("All");
    setBadge("All");
    setDateRange(DEFAULT_DATE_RANGE);
  };

  const openCreateForm = () => {
    navigate("/admin/products/new");
  };

  const openProductDetails = (product) => {
    navigate(`/admin/products/${product.id}`);
  };

  const openEditForm = (product) => {
    navigate(`/admin/products/${product.id}/edit`);
  };

  const deleteProduct = async (product) => {
    const confirmed = window.confirm(
      `Permanently delete "${product.name}" (${product.productId})? Its images and linked reviews will also be deleted. This cannot be undone.`,
    );
    if (!confirmed) return;

    try {
      await api.delete(`/api/admin/products/${product.id}`);
      toast.success("Product permanently deleted.");
      await loadProducts();
    } catch (requestError) {
      toast.error(requestError.message);
    }
  };

  const summaryCards = [
    {
      label: "Matching Products",
      value: products.length,
      subtitle: category === "All" ? "Across all categories" : `Category: ${category}`,
      badge: "Catalog",
      filterStatus: "All",
      icon: Package,
      cardBg: "from-[#081A59] via-[#102E7A] to-[#1D4ED8] border-[#38B6FF]/30 shadow-blue-950/20",
      glowClass: "bg-[#38B6FF]/35",
      dotClass: "bg-[#38B6FF]",
    },
    {
      label: "Active Products",
      value: activeCount,
      subtitle: "Live in product catalog",
      badge: "Live",
      filterStatus: "Active",
      icon: CheckCircle2,
      cardBg: "from-[#064E3B] via-[#047857] to-[#08C98B] border-emerald-300/30 shadow-emerald-950/20",
      glowClass: "bg-emerald-200/30",
      dotClass: "bg-[#6EE7B7]",
    },
    {
      label: "Inactive Products",
      value: inactiveCount,
      subtitle: "Archived from active view",
      badge: "Archived",
      filterStatus: "Inactive",
      icon: Archive,
      cardBg: "from-[#1E293B] via-[#334155] to-[#475569] border-slate-300/25 shadow-slate-950/20",
      glowClass: "bg-slate-300/20",
      dotClass: "bg-slate-300",
    },
  ];

  return (
    <div className="space-y-6 pb-4">
      {/* Hero Banner */}
      <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[#061844] via-[#082558] to-[#0A5253] p-6 text-white shadow-[0_18px_45px_rgba(8,26,89,0.16)] sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-16 -z-10 h-56 w-56 rounded-full bg-[#38B6FF]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 left-1/3 -z-10 h-56 w-56 rounded-full bg-[#08C98B]/20 blur-3xl"
        />

        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" />
              Catalog Management
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Product Management
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-blue-100/80">
              Manage Ozone Enterprises mosquito nets, doors, blinds, and UPVC systems, specifications, badges, and imagery.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={loadProducts}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center gap-2 rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] shadow-lg shadow-emerald-950/25 transition hover:-translate-y-0.5 hover:bg-[#34D399]"
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} />
              <span>Add Product</span>
            </button>
          </div>
        </div>
      </section>

      {/* Rich Gradient Summary Cards */}
      <section aria-label="Product summary" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          const isSelected = status === card.filterStatus;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => setStatus(card.filterStatus)}
              className={`group relative isolate flex flex-col justify-between overflow-hidden rounded-2xl border bg-gradient-to-br ${card.cardBg} p-5 text-left text-white shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                isSelected ? "ring-2 ring-white/70 ring-offset-2 ring-offset-[#F4F7FB]" : ""
              }`}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -right-8 -top-8 -z-10 h-28 w-28 rounded-full blur-2xl ${card.glowClass}`}
              />
              <Icon
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-3 right-3 -z-10 h-20 w-20 text-white/[0.08] transition-transform duration-300 group-hover:scale-110"
              />

              <div className="flex w-full items-center justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/25 bg-white/15 text-white shadow-inner backdrop-blur-md">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white">
                  <span className={`h-1.5 w-1.5 rounded-full ${card.dotClass}`} />
                  {card.badge}
                </span>
              </div>

              <div className="mt-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/75">
                  {card.label}
                </p>
                <p className="mt-1 text-3xl font-black tracking-tight text-white tabular-nums">
                  {card.value}
                </p>
                <p className="mt-1 text-xs font-medium text-white/75">{card.subtitle}</p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Standalone Filter & Search Bar */}
      <section
        aria-label="Search and filter products"
        className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] xl:flex-row xl:items-center xl:justify-between"
      >
        {/* Left: Search */}
        <label className="relative block w-full xl:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search product names or IDs..."
            aria-label="Search by product name"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-8 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </label>

        {/* Right: Category, Status, Badge & View Switch */}
        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <DateFilter
            key={`${dateRange.filter}-${dateRange.startDate}-${dateRange.endDate}`}
            value={dateRange}
            onChange={setDateRange}
            showLabel={false}
            compact
            className="min-w-[160px]"
          />

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-3.5 w-3.5" />
              Reset
            </button>
          )}

          {/* Category Select */}
          <label className="relative block">
            <span className="sr-only">Filter by category</span>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              aria-label="Filter by category"
              className="appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-3 pr-8 text-xs font-bold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
            >
              <option value="All">All Categories</option>
              {categories.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </label>

          {/* Badge Select */}
          <label className="relative block">
            <span className="sr-only">Filter by badge</span>
            <select
              value={badge}
              onChange={(event) => setBadge(event.target.value)}
              aria-label="Filter by badge"
              className="appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-3 pr-8 text-xs font-bold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
            >
              <option value="All">All Badges</option>
              {badgeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </label>

          {/* Status Select */}
          <label className="relative block">
            <span className="sr-only">Filter by status</span>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              aria-label="Filter by status"
              className="appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-3 pr-8 text-xs font-bold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </label>

          {/* View Switch */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              title="Grid view"
              className={`rounded-lg p-1.5 transition ${
                viewMode === "grid"
                  ? "bg-white text-[#081A59] shadow-xs"
                  : "text-slate-400 hover:text-slate-700"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-label="Table view"
              title="Table view"
              className={`rounded-lg p-1.5 transition ${
                viewMode === "table"
                  ? "bg-white text-[#081A59] shadow-xs"
                  : "text-slate-400 hover:text-slate-700"
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Content */}
      {error ? (
        <section className="flex flex-col items-center rounded-2xl border border-rose-100 bg-white px-6 py-16 text-center shadow-sm">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-800">Could not load products</h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">{error}</p>
          <button
            type="button"
            onClick={loadProducts}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#081A59] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#102E7A]"
          >
            <RefreshCw className="h-4 w-4" />
            Try again
          </button>
        </section>
      ) : loading ? (
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-white text-sm font-semibold text-slate-500">
          <LoaderCircle className="h-7 w-7 animate-spin text-[#08C98B]" />
          <span>Loading products...</span>
        </div>
      ) : products.length === 0 ? (
        <section className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center shadow-sm">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <ImagePlus className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-base font-bold text-[#081A59]">
            {hasFilters ? "No matching products" : "No products in your admin catalog"}
          </h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            {hasFilters
              ? "Try adjusting your search or resetting the filters."
              : "Create your first product to populate the Ozone catalog."}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
            >
              Reset filters
            </button>
          ) : (
            <button
              type="button"
              onClick={openCreateForm}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] shadow-md transition hover:bg-[#34D399]"
            >
              <Plus className="h-4 w-4" />
              Add Product
            </button>
          )}
        </section>
      ) : viewMode === "table" ? (
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-[#08C98B]/40 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] text-[11px] font-bold uppercase tracking-wider text-sky-100">
                  <th className="w-16 px-4 py-4 text-center text-white">S No</th>
                  <th className="px-4 py-4 text-white">Product</th>
                  <th className="px-4 py-4">Business code</th>
                  <th className="px-4 py-4">Category &amp; Badge</th>
                  <th className="px-4 py-4">Specs &amp; Warranty</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-5 py-4 text-right text-white">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((product, index) => (
                  <tr key={product.id} className="group transition hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-4 py-3.5 text-center text-xs font-bold text-slate-500 tabular-nums">
                      {index + 1}
                    </td>

                    <td className="max-w-xs px-4 py-3.5">
                      <div className="flex items-center gap-3.5">
                        <button
                          type="button"
                          onClick={() => openProductDetails(product)}
                          className="h-12 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                        >
                          {product.coverImage ? (
                            <img
                              src={getBackendAssetUrl(product.coverImage)}
                              alt={product.name}
                              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = "/logo1.jpeg";
                              }}
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-300">
                              <ImagePlus className="h-5 w-5" />
                            </div>
                          )}
                        </button>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#081A59]">
                            {product.name}
                          </p>
                          <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                            {product.shortDescription}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span className="inline-block rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-[#081A59]">
                        {product.businessCode || product.productId}
                      </span>
                      {product.businessCode && (
                        <p className="mt-1 font-mono text-[10px] text-slate-400">
                          Legacy ID: {product.productId}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex flex-col items-start gap-1.5">
                        <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-[#081A59] ring-1 ring-sky-200/80">
                          {product.category}
                        </span>
                        {product.badge && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${product.badgeColor}`}
                          >
                            {product.badge}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 text-xs">
                      <p className="font-semibold text-slate-700">
                        {product.warranty ? (
                          <span className="inline-flex items-center gap-1">
                            <ShieldCheck className="h-3.5 w-3.5 text-[#08C98B]" />
                            {product.warranty}
                          </span>
                        ) : (
                          "—"
                        )}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {product.availableColors.length > 0
                          ? `${product.availableColors.length} colors`
                          : product.sizes || "Standard"}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          product.isActive
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                            : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            product.isActive ? "bg-emerald-500" : "bg-slate-400"
                          }`}
                        />
                        {product.status}
                      </span>
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openProductDetails(product)}
                          aria-label={`View ${product.name}`}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-sky-300 hover:bg-sky-50 hover:text-[#081A59]"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditForm(product)}
                          aria-label={`Edit ${product.name}`}
                          title={`Edit ${product.name}`}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteProduct(product)}
                          aria-label={`Delete ${product.name}`}
                          title="Permanently delete product"
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section aria-label="Product records" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((product, index) => (
            <article
              key={product.id}
              className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-xl"
            >
              <div>
                <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                  {product.coverImage ? (
                    <img
                      src={getBackendAssetUrl(product.coverImage)}
                      alt={product.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "/logo1.jpeg";
                      }}
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-300">
                      <ImagePlus className="h-10 w-10" />
                    </div>
                  )}

                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    {product.badge && (
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold text-white shadow ${product.badgeColor}`}
                      >
                        {product.badge}
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold shadow ${
                        product.isActive
                          ? "bg-emerald-400 text-emerald-950"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          product.isActive ? "bg-emerald-900" : "bg-slate-500"
                        }`}
                      />
                      {product.status}
                    </span>
                  </div>

                  <span className="absolute right-3 top-3 rounded-lg border border-white/15 bg-slate-950/60 px-2 py-1 font-mono text-[10px] font-bold text-white backdrop-blur-md">
                    {product.businessCode || product.productId}
                  </span>

                  {product.gallery.length + product.additionalImages.length > 0 && (
                    <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-lg bg-slate-950/65 px-2 py-1 text-[10px] font-bold text-white backdrop-blur-md">
                      <ImagePlus className="h-3 w-3" />
                      {product.gallery.length + product.additionalImages.length + 1} images
                    </span>
                  )}
                </div>

                <div className="p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200/70">
                      <Tag className="h-3 w-3" />
                      {product.category}
                    </span>
                    <span className="text-[11px] font-bold text-slate-400 tabular-nums">
                      S No. {index + 1}
                    </span>
                  </div>

                  <h2 className="mt-2.5 line-clamp-1 text-base font-extrabold text-[#081A59] group-hover:text-[#059669]">
                    {product.name}
                  </h2>
                  <p className="mt-1 line-clamp-2 min-h-[34px] text-xs leading-relaxed text-slate-500">
                    {product.shortDescription}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {product.features.slice(0, 3).map((feature, featureIndex) => (
                      <span
                        key={`${product.id}-${featureIndex}`}
                        className="max-w-36 truncate rounded-md border border-slate-200/70 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
                        title={feature}
                      >
                        {feature}
                      </span>
                    ))}
                    {product.features.length > 3 && (
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        +{product.features.length - 3}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/50 px-5 py-3">
                <button
                  type="button"
                  onClick={() => openProductDetails(product)}
                  aria-label={`View ${product.name}`}
                  title={`View ${product.name}`}
                  className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-sky-300 hover:bg-sky-50 hover:text-[#081A59]"
                >
                  <Eye className="h-4 w-4 text-[#38B6FF]" />
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditForm(product)}
                    aria-label={`Edit ${product.name}`}
                    title={`Edit ${product.name}`}
                    className="rounded-lg bg-[#081A59] p-1.5 text-white transition hover:bg-[#102E7A]"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteProduct(product)}
                    aria-label={`Delete ${product.name}`}
                    title="Permanently delete product"
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}

export default Products;
