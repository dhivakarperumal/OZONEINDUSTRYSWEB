import { useCallback, useEffect, useState } from "react";
import {
  Archive,
  CheckCircle2,
  ChevronDown,
  Eye,
  FolderTree,
  ImagePlus,
  LayoutGrid,
  List,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import api, { getBackendAssetUrl } from "../../api";
import CategoryForm from "./CategoryForm";
import { CategoryIcon } from "./CategoryIcon";

function CategoryDetails({ category, onClose, onEdit }) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-view-title"
        className="w-full max-w-xl overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-3 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 backdrop-blur-md">
              <CategoryIcon name={category.icon} className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                {category.categoryId}
              </p>
              <h2 id="category-view-title" className="truncate text-lg font-extrabold">
                {category.name}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close category details"
            className="shrink-0 rounded-xl border border-white/15 bg-white/10 p-2 text-white/85 transition hover:bg-white/20 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-4 p-5 sm:p-6">
          {category.image && (
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50">
              <img
                src={getBackendAssetUrl(category.image)}
                alt={category.name}
                className="max-h-60 w-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Slug
              </p>
              <p className="mt-1 break-all font-mono text-xs font-semibold text-slate-700">
                {category.slug}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Status
              </p>
              <span
                className={`mt-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  category.isActive
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                    : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    category.isActive ? "bg-emerald-500" : "bg-slate-400"
                  }`}
                />
                {category.status}
              </span>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 sm:col-span-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Category Path
              </p>
              <p className="mt-1 text-sm font-semibold text-[#081A59]">
                {category.path || category.name}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Description
            </p>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
              {category.description || "No description provided."}
            </p>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Close
            </button>
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#081A59] to-[#0B3B8C] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:shadow-md"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Category
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function Categories() {
  const [categories, setCategories] = useState([]);
  const [allCategories, setAllCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [parentId, setParentId] = useState("All");
  const [viewMode, setViewMode] = useState("table");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formCategory, setFormCategory] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [viewCategory, setViewCategory] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ search: search.trim(), status, parentId });
      const { data } = await api.get(`/api/admin/categories?${params.toString()}`);
      if (!Array.isArray(data?.categories) || !Array.isArray(data?.allCategories)) {
        throw new Error("The categories response was invalid.");
      }
      setCategories(data.categories);
      setAllCategories(data.allCategories);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [search, status, parentId]);

  useEffect(() => {
    const timeout = window.setTimeout(loadCategories, 200);
    return () => window.clearTimeout(timeout);
  }, [loadCategories]);

  const openCreateForm = () => {
    setFormCategory(null);
    setFormOpen(true);
  };

  const openEditForm = (category) => {
    setFormCategory(category);
    setFormOpen(true);
    setViewCategory(null);
  };

  const saveCategory = async (formData) => {
    setSaving(true);
    try {
      if (formCategory) {
        await api.put(`/api/admin/categories/${formCategory.id}`, formData);
        toast.success("Category updated.");
      } else {
        await api.post("/api/admin/categories", formData);
        toast.success("Category created.");
      }
      setFormOpen(false);
      setFormCategory(null);
      await loadCategories();
    } catch (requestError) {
      toast.error(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (category) => {
    const confirmed = window.confirm(
      `Permanently delete "${category.name}" (${category.categoryId})? This cannot be undone.`,
    );
    if (!confirmed) return;
    try {
      await api.delete(`/api/admin/categories/${category.id}`);
      toast.success("Category deleted.");
      await loadCategories();
    } catch (requestError) {
      toast.error(requestError.message);
    }
  };

  const activeCount = allCategories.filter((category) => category.isActive).length;
  const inactiveCount = allCategories.length - activeCount;
  const hasFilters = Boolean(search.trim() || status !== "All" || parentId !== "All");

  const resetFilters = () => {
    setSearch("");
    setStatus("All");
    setParentId("All");
  };

  const summaryCards = [
    {
      label: "Total Categories",
      value: allCategories.length,
      subtitle: `${categories.length} matching current view`,
      badge: "Hierarchy",
      filterStatus: "All",
      icon: FolderTree,
      cardBg: "from-[#081A59] via-[#102E7A] to-[#1D4ED8] border-[#38B6FF]/30 shadow-blue-950/20",
      glowClass: "bg-[#38B6FF]/35",
      dotClass: "bg-[#38B6FF]",
    },
    {
      label: "Active Categories",
      value: activeCount,
      subtitle: "Visible across catalog",
      badge: "Live",
      filterStatus: "Active",
      icon: CheckCircle2,
      cardBg: "from-[#064E3B] via-[#047857] to-[#08C98B] border-emerald-300/30 shadow-emerald-950/20",
      glowClass: "bg-emerald-200/30",
      dotClass: "bg-[#6EE7B7]",
    },
    {
      label: "Inactive Categories",
      value: inactiveCount,
      subtitle: "Hidden from active catalog",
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
              Catalog Organization
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Category Management
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-blue-100/80">
              Organize product lines, parent categories, and nested subcategories for Ozone Enterprises.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={loadCategories}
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
              <span>Add Category</span>
            </button>
          </div>
        </div>
      </section>

      {/* Rich Gradient Summary Cards */}
      <section aria-label="Category summary" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
        aria-label="Search and filter categories"
        className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] lg:flex-row lg:items-center lg:justify-between"
      >
        {/* Left: Search */}
        <label className="relative block w-full lg:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search category, slug, ID..."
            aria-label="Search categories"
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

        {/* Right: Filters & View Switch */}
        <div className="flex flex-wrap items-center justify-end gap-2.5">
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

          {/* Parent Category Select */}
          <label className="relative block">
            <span className="sr-only">Filter by parent category</span>
            <select
              value={parentId}
              onChange={(event) => setParentId(event.target.value)}
              aria-label="Filter by parent category"
              className="max-w-[220px] appearance-none truncate rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-3 pr-8 text-xs font-bold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
            >
              <option value="All">All Parent Categories</option>
              <option value="Root">Top-level Only</option>
              {allCategories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.path || item.name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </label>

          {/* View Switch */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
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
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Card view"
              title="Card view"
              className={`rounded-lg p-1.5 transition ${
                viewMode === "grid"
                  ? "bg-white text-[#081A59] shadow-xs"
                  : "text-slate-400 hover:text-slate-700"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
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
          <h2 className="mt-4 text-base font-bold text-slate-800">Could not load categories</h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">{error}</p>
          <button
            type="button"
            onClick={loadCategories}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#081A59] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#102E7A]"
          >
            <RefreshCw className="h-4 w-4" />
            Try again
          </button>
        </section>
      ) : loading ? (
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-white text-sm font-semibold text-slate-500">
          <LoaderCircle className="h-7 w-7 animate-spin text-[#08C98B]" />
          <span>Loading categories...</span>
        </div>
      ) : categories.length === 0 ? (
        <section className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center shadow-sm">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <ImagePlus className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-base font-bold text-[#081A59]">
            {hasFilters ? "No matching categories" : "No categories created yet"}
          </h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            {hasFilters
              ? "Try adjusting your search or resetting the status/parent filters."
              : "Create your first Ozone product category to organize the catalog."}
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
              Add Category
            </button>
          )}
        </section>
      ) : viewMode === "grid" ? (
        <section
          aria-label="Category cards"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          {categories.map((category, index) => (
            <article
              key={category.id}
              className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg"
            >
              <div>
                <div className="relative flex h-36 items-center justify-center overflow-hidden bg-gradient-to-br from-slate-100 to-slate-50">
                  {category.image ? (
                    <img
                      src={getBackendAssetUrl(category.image)}
                      alt={category.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#081A59] to-[#0B3B8C] text-white shadow-md">
                      <CategoryIcon name={category.icon} className="h-7 w-7" />
                    </span>
                  )}

                  <span className="absolute left-3 top-3 rounded-lg bg-slate-950/60 px-2 py-1 text-[10px] font-bold text-white backdrop-blur-md tabular-nums">
                    #{index + 1} · {category.categoryId}
                  </span>

                  <span
                    className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold shadow ${
                      category.isActive
                        ? "bg-emerald-400 text-emerald-950"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        category.isActive ? "bg-emerald-900" : "bg-slate-500"
                      }`}
                    />
                    {category.status}
                  </span>
                </div>

                <div className="p-5">
                  <p className="truncate font-mono text-[11px] font-bold text-[#059669]">
                    /{category.slug}
                  </p>
                  <h3 className="mt-1 truncate text-base font-extrabold text-[#081A59]">
                    {category.name}
                  </h3>
                  <p className="mt-1 truncate text-xs font-medium text-slate-400">
                    {category.path || category.name}
                  </p>
                  <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
                    {category.description || "No description provided."}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-5 py-3">
                <button
                  type="button"
                  onClick={() => setViewCategory(category)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#081A59] transition hover:text-[#059669]"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Details
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditForm(category)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCategory(category)}
                    aria-label={`Delete ${category.name}`}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-extrabold tracking-tight text-[#081A59] sm:text-lg">
                Category Directory
              </h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600 tabular-nums">
                {categories.length}
              </span>
            </div>
            <p className="text-xs font-medium text-slate-500">
              {categories.length} matching categor{categories.length === 1 ? "y" : "ies"}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-[#08C98B]/40 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] text-[11px] font-bold uppercase tracking-wider text-sky-100">
                  <th className="w-16 px-4 py-4 text-center text-white">S No</th>
                  <th className="px-4 py-4 text-white">Category</th>
                  <th className="px-4 py-4">Category ID</th>
                  <th className="px-4 py-4">Hierarchy / Path</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-5 py-4 text-right text-white">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categories.map((category, index) => (
                  <tr key={category.id} className="group transition hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-4 py-3.5 text-center text-xs font-bold text-slate-500 tabular-nums">
                      {index + 1}
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        {category.image ? (
                          <img
                            src={getBackendAssetUrl(category.image)}
                            alt={category.name}
                            className="h-11 w-14 shrink-0 rounded-xl border border-slate-200 bg-slate-50 object-cover"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = "/logo1.jpeg";
                            }}
                          />
                        ) : (
                          <span className="flex h-11 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#081A59] to-[#0B3B8C] text-white shadow-xs">
                            <CategoryIcon name={category.icon} className="h-5 w-5" />
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="max-w-[220px] truncate text-sm font-bold text-[#081A59]">
                            {category.name}
                          </p>
                          <p className="mt-0.5 max-w-[220px] truncate font-mono text-[11px] text-slate-400">
                            /{category.slug}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span className="inline-block rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-[#081A59]">
                        {category.categoryId}
                      </span>
                    </td>

                    <td className="max-w-xs px-4 py-3.5">
                      <p className="truncate text-xs font-semibold text-slate-600">
                        {category.path || category.name}
                      </p>
                      {category.parentId ? (
                        <span className="mt-1 inline-block rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                          Subcategory
                        </span>
                      ) : (
                        <span className="mt-1 inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                          Top-level
                        </span>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          category.isActive
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                            : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            category.isActive ? "bg-emerald-500" : "bg-slate-400"
                          }`}
                        />
                        {category.status}
                      </span>
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewCategory(category)}
                          aria-label={`View ${category.name}`}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-sky-300 hover:bg-sky-50 hover:text-[#081A59]"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditForm(category)}
                          aria-label={`Edit ${category.name}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCategory(category)}
                          aria-label={`Delete ${category.name}`}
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
      )}

      {formOpen && (
        <CategoryForm
          key={formCategory?.id || "new-category"}
          category={formCategory}
          allCategories={allCategories}
          saving={saving}
          onClose={() => {
            setFormOpen(false);
            setFormCategory(null);
          }}
          onSave={saveCategory}
        />
      )}
      {viewCategory && (
        <CategoryDetails
          category={viewCategory}
          onClose={() => setViewCategory(null)}
          onEdit={() => openEditForm(viewCategory)}
        />
      )}
    </div>
  );
}

export default Categories;
