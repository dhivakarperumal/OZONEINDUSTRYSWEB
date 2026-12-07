import { useCallback, useEffect, useState } from "react";
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  Eye,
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
  Star,
  Trash2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import api, { getBackendAssetUrl } from "../../api";
import AddGallery from "./AddGallery";

const spanClasses = {
  default: "",
  wide: "xl:col-span-2",
  tall: "xl:row-span-2",
  large: "xl:col-span-2 xl:row-span-2",
};

const spanLabels = {
  default: "Standard",
  wide: "Wide 2×1",
  tall: "Tall 1×2",
  large: "Large 2×2",
};

function GalleryPreview({ gallery, onClose, onEdit }) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="gallery-preview-title"
        className="relative w-full max-w-4xl overflow-hidden rounded-3xl border border-white/15 bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-3.5 text-white sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="rounded-lg bg-white/15 px-2.5 py-1 font-mono text-xs font-bold text-emerald-200">
              {gallery.galleryId}
            </span>
            <h2 id="gallery-preview-title" className="truncate text-sm font-extrabold sm:text-base">
              {gallery.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close image preview"
            className="shrink-0 rounded-xl border border-white/15 bg-white/10 p-2 text-white/85 transition hover:bg-white/20 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="bg-slate-950">
          <img
            src={getBackendAssetUrl(gallery.image)}
            alt={gallery.title}
            className="max-h-[68vh] w-full object-contain"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = "/logo1.jpeg";
            }}
          />
        </div>

        <div className="flex flex-col justify-between gap-3 border-t border-slate-100 bg-white p-4 sm:flex-row sm:items-center sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-[#081A59] ring-1 ring-sky-200/80">
              {gallery.category}
            </span>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              {spanLabels[gallery.span] || "Standard"}
            </span>
            {gallery.featured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 ring-1 ring-amber-200">
                <Star className="h-3.5 w-3.5 fill-current" />
                Featured
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(gallery);
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#081A59] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#102E7A]"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Details
          </button>
        </div>
      </section>
    </div>
  );
}

function Gallery() {
  const [gallery, setGallery] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [featured, setFeatured] = useState("All");
  const [status, setStatus] = useState("All");
  const [viewMode, setViewMode] = useState("table");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formGallery, setFormGallery] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [previewGallery, setPreviewGallery] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadGallery = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        search: search.trim(),
        category,
        featured,
        status,
      });
      const [galleryResponse, categoryResponse] = await Promise.all([
        api.get(`/api/admin/gallery?${params.toString()}`),
        api.get("/api/admin/categories?status=All"),
      ]);
      if (!Array.isArray(galleryResponse.data?.gallery)) {
        throw new Error("The gallery response was invalid.");
      }
      if (!Array.isArray(categoryResponse.data?.categories)) {
        throw new Error("The categories response was invalid.");
      }
      setGallery(galleryResponse.data.gallery);
      setCategories([
        ...new Set(categoryResponse.data.categories.map((item) => item.name)),
      ]);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [search, category, featured, status]);

  useEffect(() => {
    const timeout = window.setTimeout(loadGallery, 250);
    return () => window.clearTimeout(timeout);
  }, [loadGallery]);

  const activeCount = gallery.filter((item) => item.status === "Active").length;
  const featuredCount = gallery.filter((item) => item.featured).length;
  const hasFilters = Boolean(
    search.trim() || category !== "All" || featured !== "All" || status !== "All",
  );

  const resetFilters = () => {
    setSearch("");
    setCategory("All");
    setFeatured("All");
    setStatus("All");
  };

  const openCreateForm = () => {
    setFormGallery(null);
    setFormOpen(true);
  };

  const openEditForm = (item) => {
    setFormGallery(item);
    setFormOpen(true);
  };

  const saveGalleryItem = async (formData) => {
    setSaving(true);
    try {
      if (formGallery) {
        await api.put(`/api/admin/gallery/${formGallery.id}`, formData);
        toast.success("Gallery image updated.");
      } else {
        await api.post("/api/admin/gallery", formData);
        toast.success("Gallery image added.");
      }
      setFormOpen(false);
      setFormGallery(null);
      await loadGallery();
    } catch (requestError) {
      toast.error(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const deactivateGalleryItem = async (item) => {
    const confirmed = window.confirm(
      `Deactivate "${item.title}" (${item.galleryId})? The image file will be retained.`,
    );
    if (!confirmed) return;

    try {
      await api.delete(`/api/admin/gallery/${item.id}`);
      toast.success("Gallery image deactivated.");
      await loadGallery();
    } catch (requestError) {
      toast.error(requestError.message);
    }
  };

  const summaryCards = [
    {
      label: "Matching Images",
      value: gallery.length,
      subtitle: category === "All" ? "Across all categories" : `Category: ${category}`,
      badge: "Media Library",
      icon: Camera,
      cardBg: "from-[#081A59] via-[#102E7A] to-[#1D4ED8] border-[#38B6FF]/30 shadow-blue-950/20",
      glowClass: "bg-[#38B6FF]/35",
      dotClass: "bg-[#38B6FF]",
      onClick: () => {
        setFeatured("All");
        setStatus("All");
      },
      isSelected: featured === "All" && status === "All",
    },
    {
      label: "Featured Highlights",
      value: featuredCount,
      subtitle: "Spotlighted in showcase",
      badge: "Spotlight",
      icon: Star,
      cardBg: "from-[#78350F] via-[#B45309] to-[#F59E0B] border-amber-300/30 shadow-amber-950/20",
      glowClass: "bg-amber-200/30",
      dotClass: "bg-amber-200",
      onClick: () => setFeatured((prev) => (prev === "Yes" ? "All" : "Yes")),
      isSelected: featured === "Yes",
    },
    {
      label: "Active Images",
      value: activeCount,
      subtitle: "Published in gallery",
      badge: "Live",
      icon: CheckCircle2,
      cardBg: "from-[#064E3B] via-[#047857] to-[#08C98B] border-emerald-300/30 shadow-emerald-950/20",
      glowClass: "bg-emerald-200/30",
      dotClass: "bg-[#6EE7B7]",
      onClick: () => setStatus((prev) => (prev === "Active" ? "All" : "Active")),
      isSelected: status === "Active",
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
              Gallery Management
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Project Gallery
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-blue-100/80">
              Upload, organize, feature, and manage completed installation photos across Ozone Enterprises categories.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={loadGallery}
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
              <span>Add Gallery Image</span>
            </button>
          </div>
        </div>
      </section>

      {/* Rich Gradient Summary Cards */}
      <section aria-label="Gallery summary" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className={`group relative isolate flex flex-col justify-between overflow-hidden rounded-2xl border bg-gradient-to-br ${card.cardBg} p-5 text-left text-white shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                card.isSelected ? "ring-2 ring-white/70 ring-offset-2 ring-offset-[#F4F7FB]" : ""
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
        aria-label="Search and filter gallery"
        className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] xl:flex-row xl:items-center xl:justify-between"
      >
        {/* Left: Search */}
        <label className="relative block w-full xl:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search image titles or IDs..."
            aria-label="Search gallery by title"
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

        {/* Right: Category, Featured, Status & View Switch */}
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

          {/* Category Select */}
          <label className="relative block">
            <span className="sr-only">Filter by category</span>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              aria-label="Filter by category"
              className="appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-3 pr-8 text-xs font-bold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
            >
              {["All", ...categories].map((option) => (
                <option key={option} value={option}>
                  {option === "All" ? "All Categories" : option}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </label>

          {/* Featured Filter Select */}
          <label className="relative block">
            <span className="sr-only">Filter by featured</span>
            <select
              value={featured}
              onChange={(event) => setFeatured(event.target.value)}
              aria-label="Filter by featured"
              className="appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-3 pr-8 text-xs font-bold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
            >
              <option value="All">All Highlights</option>
              <option value="Yes">Featured Only</option>
              <option value="No">Standard Only</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </label>

          {/* Status Filter Select */}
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

      {/* Gallery Directory Content */}
      {error ? (
        <section className="flex flex-col items-center rounded-2xl border border-rose-100 bg-white px-6 py-16 text-center shadow-sm">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-800">Could not load gallery</h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">{error}</p>
          <button
            type="button"
            onClick={loadGallery}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#081A59] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#102E7A]"
          >
            <RefreshCw className="h-4 w-4" />
            Try again
          </button>
        </section>
      ) : loading ? (
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-white text-sm font-semibold text-slate-500">
          <LoaderCircle className="h-7 w-7 animate-spin text-[#08C98B]" />
          <span>Loading gallery...</span>
        </div>
      ) : gallery.length === 0 ? (
        <section className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center shadow-sm">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <ImagePlus className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-base font-bold text-[#081A59]">
            {hasFilters ? "No matching images" : "Your gallery is empty"}
          </h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            {hasFilters
              ? "Adjust your search or reset the filters to see more gallery items."
              : "Upload your first installation photo to build the Ozone project gallery."}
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
              Add Gallery Image
            </button>
          )}
        </section>
      ) : viewMode === "table" ? (
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-[#08C98B]/40 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] text-[11px] font-bold uppercase tracking-wider text-sky-100">
                  <th className="w-16 px-4 py-4 text-center text-white">S No</th>
                  <th className="px-5 py-4 text-white">Image &amp; Title</th>
                  <th className="px-4 py-4">Gallery ID</th>
                  <th className="px-4 py-4">Category</th>
                  <th className="px-4 py-4">Layout &amp; Spotlight</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-5 py-4 text-right text-white">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {gallery.map((item, index) => {
                  const isActive = item.status === "Active";
                  return (
                    <tr key={item.id} className="group transition hover:bg-slate-50/80">
                      <td className="whitespace-nowrap px-4 py-3.5 text-center text-xs font-bold text-slate-500 tabular-nums">
                        {index + 1}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3.5">
                          <button
                            type="button"
                            onClick={() => setPreviewGallery(item)}
                            className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                          >
                            <img
                              src={getBackendAssetUrl(item.image)}
                              alt={item.title}
                              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = "/logo1.jpeg";
                              }}
                            />
                          </button>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[#081A59]">
                              {item.title}
                            </p>
                            <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                              Record #{item.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span className="inline-block rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-[#081A59]">
                          {item.galleryId}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-bold text-[#081A59] ring-1 ring-sky-200/80">
                          {item.category}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                            {spanLabels[item.span] || "Standard"}
                          </span>
                          {item.featured && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200/80">
                              <Star className="h-3 w-3 fill-current" />
                              Featured
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            isActive
                              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                              : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isActive ? "bg-emerald-500" : "bg-slate-400"
                            }`}
                          />
                          {item.status}
                        </span>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewGallery(item)}
                            aria-label={`View ${item.title}`}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-sky-300 hover:bg-sky-50 hover:text-[#081A59]"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditForm(item)}
                            aria-label={`Edit ${item.title}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => deactivateGalleryItem(item)}
                            disabled={!isActive}
                            aria-label={`Deactivate ${item.title}`}
                            title={isActive ? "Deactivate image" : "Already inactive"}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section
          aria-label="Gallery images"
          className="grid auto-rows-[270px] grid-flow-dense grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {gallery.map((item) => {
            const spanClass = spanClasses[item.span] || "";
            const isActive = item.status === "Active";
            return (
              <article
                key={item.id}
                className={`group relative isolate flex min-h-[270px] flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-900 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${spanClass}`}
              >
                <img
                  src={getBackendAssetUrl(item.image)}
                  alt={item.title}
                  loading="lazy"
                  className="absolute inset-0 -z-20 h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "/logo1.jpeg";
                  }}
                />
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#041230]/95 via-[#041230]/30 to-[#041230]/35" />

                {/* Top Overlay Badges */}
                <div className="flex items-start justify-between gap-2 p-3.5">
                  <div className="flex flex-wrap gap-1.5">
                    {item.featured && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-[10px] font-extrabold text-amber-950 shadow">
                        <Star className="h-3 w-3 fill-current" />
                        Featured
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold shadow ${
                        isActive
                          ? "bg-emerald-400/95 text-emerald-950"
                          : "bg-slate-200/95 text-slate-700"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isActive ? "bg-emerald-900" : "bg-slate-500"
                        }`}
                      />
                      {item.status}
                    </span>
                  </div>

                  <span className="rounded-lg border border-white/15 bg-slate-950/60 px-2 py-1 font-mono text-[10px] font-bold text-white backdrop-blur-md">
                    {item.galleryId}
                  </span>
                </div>

                {/* Bottom Frosted Content Panel */}
                <div className="m-3 rounded-xl border border-white/15 bg-slate-950/55 p-3.5 text-white backdrop-blur-md">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[10px] font-bold uppercase tracking-widest text-[#34D399]">
                      {item.category}
                    </p>
                    {item.span && item.span !== "default" && (
                      <span className="shrink-0 rounded bg-white/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-sky-200">
                        {spanLabels[item.span]}
                      </span>
                    )}
                  </div>

                  <h2 className="mt-1 line-clamp-1 text-sm font-extrabold text-white sm:text-base">
                    {item.title}
                  </h2>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewGallery(item)}
                      aria-label={`View ${item.title}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/15 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-white/25"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>View</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditForm(item)}
                      aria-label={`Edit ${item.title}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#08C98B] px-2.5 py-1.5 text-xs font-bold text-[#04241C] transition hover:bg-[#34D399]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deactivateGalleryItem(item)}
                      disabled={!isActive}
                      aria-label={`Deactivate ${item.title}`}
                      title={isActive ? "Deactivate image" : "Already inactive"}
                      className="ml-auto rounded-lg border border-white/20 bg-white/10 p-1.5 text-white/90 transition hover:border-rose-400 hover:bg-rose-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {formOpen && (
        <AddGallery
          key={formGallery?.id || "new-gallery"}
          gallery={formGallery}
          categories={categories}
          saving={saving}
          onClose={() => {
            setFormOpen(false);
            setFormGallery(null);
          }}
          onSave={saveGalleryItem}
        />
      )}
      {previewGallery && (
        <GalleryPreview
          gallery={previewGallery}
          onClose={() => setPreviewGallery(null)}
          onEdit={openEditForm}
        />
      )}
    </div>
  );
}

export default Gallery;
