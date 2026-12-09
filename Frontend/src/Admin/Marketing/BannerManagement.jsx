import { useState } from "react";
import { createPortal } from "react-dom";
import imageCompression from "browser-image-compression";
import {
  ChevronDown as ChevronDownIcon,
  Edit3,
  Eye,
  FileText,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Link as LinkIcon,
  List,
  LoaderCircle,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Tag,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import api, { getBackendAssetUrl } from "../../api";
import useAdminCachedList from "../useAdminCachedList";

const resolveAssetUrl = (url) => getBackendAssetUrl(url);

function BannerPreviewModal({ banner, onClose, onEdit }) {
  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="banner-preview-title"
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-3.5 text-white sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-200">
              {banner.type || "hero"} Section
            </span>
            <h2 id="banner-preview-title" className="truncate text-sm font-extrabold sm:text-base">
              {banner.title || "Banner Preview"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close banner preview"
            className="shrink-0 rounded-xl border border-white/15 bg-white/10 p-2 text-white/85 transition hover:bg-white/20 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-4 overflow-y-auto bg-slate-950 p-4 sm:p-6">
          <div className="grid gap-4 lg:grid-cols-12">
            <div className={banner.mobile_image ? "lg:col-span-8" : "lg:col-span-12"}>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Desktop Creative
              </p>
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900">
                {banner.image ? (
                  <img
                    src={resolveAssetUrl(banner.image)}
                    alt={banner.title || "Desktop banner"}
                    className="max-h-[50vh] w-full object-contain"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/logo1.jpeg";
                    }}
                  />
                ) : (
                  <div className="flex h-48 items-center justify-center text-slate-600">
                    <ImageIcon className="h-10 w-10" />
                  </div>
                )}
              </div>
            </div>

            {banner.mobile_image && (
              <div className="lg:col-span-4">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Mobile Creative
                </p>
                <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900">
                  <img
                    src={resolveAssetUrl(banner.mobile_image)}
                    alt={`${banner.title || "Banner"} mobile`}
                    className="max-h-[50vh] w-full object-contain"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/logo1.jpeg";
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        <footer className="flex flex-col justify-between gap-3 border-t border-slate-100 bg-white px-5 py-4 sm:flex-row sm:items-center sm:px-6">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[#081A59]">
              {banner.subtitle || "No subtitle"}
            </p>
            {banner.link && (
              <p className="mt-0.5 truncate font-mono text-xs text-[#059669]">{banner.link}</p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(banner);
              }}
              aria-label={`Edit ${banner.title || "banner"}`}
              title={`Edit ${banner.title || "banner"}`}
              className="rounded-xl bg-gradient-to-r from-[#081A59] to-[#0B3B8C] p-2.5 text-white shadow-sm transition hover:shadow-md"
            >
              <Edit3 className="h-4 w-4" />
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}

const BannerManagement = () => {
  const {
    data: banners,
    setData: setBanners,
    loading,
    refreshing,
    refresh: refreshBanners,
    error: loadError,
  } = useAdminCachedList(
    "admin:banners",
    async () => {
      const response = await api.get("/banners/manage");
      return Array.isArray(response.data) ? response.data : [];
    },
    [],
  );

  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [previewBanner, setPreviewBanner] = useState(null);
  const [currentBanner, setCurrentBanner] = useState({
    title: "",
    subtitle: "",
    description: "",
    image: "",
    mobile_image: "",
    link: "",
    type: "hero",
    active: true,
  });
  const [isEditing, setIsEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [mobileUploading, setMobileUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [viewMode, setViewMode] = useState("table");
  const [typeFilter, setTypeFilter] = useState("all");
  const [activeFilter, setActiveFilter] = useState("all");

  const handleDelete = async (id) => {
    if (refreshing) return;
    if (!window.confirm("Are you sure you want to delete this banner?")) return;
    try {
      await api.delete(`/banners/${id}`);
      setBanners(banners.filter((b) => b.id !== id));
      toast.success("Banner deleted successfully");
    } catch (error) {
      console.error("Error deleting banner:", error);
      toast.error(error.response?.data?.message || error.message || "Failed to delete banner");
    }
  };

  const handleOpenModal = (
    banner = {
      title: "",
      subtitle: "",
      description: "",
      image: "",
      mobile_image: "",
      link: "",
      type: "hero",
      active: true,
    },
  ) => {
    if (refreshing) return;
    setCurrentBanner(banner);
    setIsEditing(Boolean(banner.id));
    setIsModalOpen(true);
  };

  const handleImageUpload = async (e, isMobile = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Choose a JPG, PNG, or WebP image.");
      e.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image too large! Max 5MB.");
      e.target.value = "";
      return;
    }

    if (isMobile) setMobileUploading(true);
    else setUploading(true);

    try {
      const optimizedImage = await imageCompression(file, {
        maxSizeMB: 0.5,
        maxWidthOrHeight: isMobile ? 900 : 1920,
        useWebWorker: true,
        fileType: "image/webp",
        initialQuality: 0.82,
      });
      const formData = new FormData();
      formData.append("type", currentBanner.type || "hero");
      formData.append("image", optimizedImage);
      const response = await api.post("/banners/upload", formData);
      const imageUrl = response.data.url;
      if (isMobile) {
        setCurrentBanner((prev) => ({ ...prev, mobile_image: imageUrl }));
      } else {
        setCurrentBanner((prev) => ({ ...prev, image: imageUrl }));
      }
      toast.success(`${isMobile ? "Mobile" : "Desktop"} image ready!`);
    } catch (error) {
      console.error("Error uploading banner image:", error);
      toast.error(error.response?.data?.message || error.message || "Image upload failed");
    } finally {
      e.target.value = "";
      if (isMobile) setMobileUploading(false);
      else setUploading(false);
    }
  };

  const handleSubmit = async (e, shouldContinue = false) => {
    e.preventDefault();
    if (refreshing) return;
    setSaving(true);
    try {
      const bannerPayload = {
        title: currentBanner.title,
        subtitle: currentBanner.subtitle,
        description: currentBanner.description,
        image: currentBanner.image,
        mobile_image: currentBanner.mobile_image,
        link: currentBanner.link,
        type: currentBanner.type,
        active: currentBanner.active,
      };
      if (isEditing) {
        await api.put(`/banners/${currentBanner.id}`, bannerPayload);
        toast.success("Banner updated successfully");
      } else {
        await api.post("/banners", bannerPayload);
        toast.success("Banner added successfully");
      }
      await refreshBanners();

      if (shouldContinue && !isEditing) {
        setCurrentBanner({
          title: "",
          subtitle: "",
          description: "",
          image: "",
          mobile_image: "",
          link: "",
          type: currentBanner.type,
          active: true,
        });
        toast.success("Ready for next banner!");
      } else {
        setIsModalOpen(false);
      }
    } catch (error) {
      console.error("Error saving banner:", error);
      toast.error(error.response?.data?.message || error.message || "Failed to save banner");
    } finally {
      setSaving(false);
    }
  };

  const filteredBanners = banners.filter((banner) => {
    const query = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !query ||
      (banner.title || "").toLowerCase().includes(query) ||
      (banner.subtitle || "").toLowerCase().includes(query);
    const matchesType = typeFilter === "all" || banner.type === typeFilter;
    const matchesActive =
      activeFilter === "all" || (activeFilter === "active" ? banner.active : !banner.active);
    return matchesSearch && matchesType && matchesActive;
  });

  const totalBanners = banners.length;
  const offerBanners = banners.filter((banner) => banner.type === "offer").length;
  const heroBanners = banners.filter((banner) => banner.type === "hero").length;
  const hasFilters = Boolean(
    searchTerm.trim() || typeFilter !== "all" || activeFilter !== "all",
  );

  const resetFilters = () => {
    setSearchTerm("");
    setTypeFilter("all");
    setActiveFilter("all");
  };

  const summaryCards = [
    {
      label: "Total Banners",
      value: totalBanners.toLocaleString(),
      subtitle: `${filteredBanners.length} matching current view`,
      badge: "Creatives",
      filterType: "all",
      icon: ImageIcon,
      cardBg: "from-[#081A59] via-[#102E7A] to-[#1D4ED8] border-[#38B6FF]/30 shadow-blue-950/20",
      glowClass: "bg-[#38B6FF]/35",
      dotClass: "bg-[#38B6FF]",
    },
    {
      label: "Offer Banners",
      value: offerBanners.toLocaleString(),
      subtitle: "Promotional & seasonal sections",
      badge: "Offers",
      filterType: "offer",
      icon: Tag,
      cardBg: "from-[#78350F] via-[#B45309] to-[#F59E0B] border-amber-300/30 shadow-amber-950/20",
      glowClass: "bg-amber-200/30",
      dotClass: "bg-amber-200",
    },
    {
      label: "Hero Section",
      value: heroBanners.toLocaleString(),
      subtitle: "Primary homepage slides",
      badge: "Hero",
      filterType: "hero",
      icon: Layers,
      cardBg: "from-[#064E3B] via-[#047857] to-[#08C98B] border-emerald-300/30 shadow-emerald-950/20",
      glowClass: "bg-emerald-200/30",
      dotClass: "bg-[#6EE7B7]",
    },
  ];

  return (
    <div className="space-y-6 pb-6">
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
              Marketing Studio
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Banner &amp; Promotion Management
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-blue-100/80">
              Manage desktop and mobile hero slides, promotional offer banners, and destination links for Ozone Enterprises.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void refreshBanners()}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenModal()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] shadow-lg shadow-emerald-950/25 transition hover:-translate-y-0.5 hover:bg-[#34D399]"
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} />
              <span>New Promotion</span>
            </button>
          </div>
        </div>
      </section>

      {/* Rich Gradient Summary Cards */}
      <section aria-label="Banner summary" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          const isSelected = typeFilter === card.filterType;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => setTypeFilter(card.filterType)}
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
        aria-label="Search and filter banners"
        className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] lg:flex-row lg:items-center lg:justify-between"
      >
        {/* Left: Search */}
        <label className="relative block w-full lg:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search banners by title or subtitle..."
            aria-label="Search banners by title"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-8 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </label>

        {/* Right: Type, Status, Reset & View Switch */}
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

          {/* Type Select */}
          <label className="relative block">
            <span className="sr-only">Filter by banner type</span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter by banner type"
              className="appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-3 pr-8 text-xs font-bold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
            >
              <option value="all">All Types</option>
              <option value="hero">Hero</option>
              <option value="offer">Offers</option>
            </select>
            <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </label>

          {/* Status Select */}
          <label className="relative block">
            <span className="sr-only">Filter by visibility</span>
            <select
              value={activeFilter}
              onChange={(e) => setActiveFilter(e.target.value)}
              aria-label="Filter by visibility"
              className="appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-3 pr-8 text-xs font-bold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
            >
              <option value="all">All Statuses</option>
              <option value="active">Published</option>
              <option value="inactive">Draft</option>
            </select>
            <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </label>

          {/* View Switch */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-label="Table mode"
              title="Table mode"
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
              onClick={() => setViewMode("card")}
              aria-label="Card mode"
              title="Card mode"
              className={`rounded-lg p-1.5 transition ${
                viewMode === "card"
                  ? "bg-white text-[#081A59] shadow-xs"
                  : "text-slate-400 hover:text-slate-700"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800"
        >
          <div className="flex items-center gap-2.5 font-semibold">
            <ShieldAlert className="h-5 w-5 text-rose-500" />
            <span>{loadError.message || "Failed to load banners."}</span>
          </div>
          <button
            type="button"
            onClick={() => void refreshBanners()}
            className="shrink-0 rounded-xl bg-rose-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-800"
          >
            Retry
          </button>
        </div>
      )}

      {/* Content */}
      {loading && banners.length === 0 ? (
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-white text-sm font-semibold text-slate-500">
          <LoaderCircle className="h-7 w-7 animate-spin text-[#08C98B]" />
          <span>Synchronizing banner creatives...</span>
        </div>
      ) : filteredBanners.length === 0 ? (
        <section className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center shadow-sm">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <ImageIcon className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-base font-bold text-[#081A59]">
            {hasFilters ? "No matching banners" : "No promotional banners yet"}
          </h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            {hasFilters
              ? "Try adjusting your search or resetting the type/status filters."
              : "Upload hero or offer creatives to showcase promotions across the website."}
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
              onClick={() => handleOpenModal()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] shadow-md transition hover:bg-[#34D399]"
            >
              <Plus className="h-4 w-4" />
              New Promotion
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
                  <th className="px-4 py-4 text-white">Visual Assets</th>
                  <th className="px-4 py-4 text-white">Promotion Details</th>
                  <th className="px-4 py-4">Configuration</th>
                  <th className="px-5 py-4 text-right text-white">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBanners.map((banner, index) => (
                  <tr key={banner.id} className="group transition hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-4 py-3.5 text-center text-xs font-bold text-slate-500 tabular-nums">
                      {index + 1}
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setPreviewBanner(banner)}
                          aria-label={`Preview ${banner.title || "banner"}`}
                          className="relative h-12 w-24 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-2xs"
                        >
                          <img
                            src={resolveAssetUrl(banner.image)}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            alt=""
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = "/logo1.jpeg";
                            }}
                          />
                          <span className="absolute right-1 top-1 rounded bg-slate-950/70 px-1 py-0.5 text-[8px] font-bold uppercase text-white">
                            D
                          </span>
                        </button>
                        {banner.mobile_image && (
                          <button
                            type="button"
                            onClick={() => setPreviewBanner(banner)}
                            aria-label={`Preview mobile ${banner.title || "banner"}`}
                            className="relative h-12 w-8 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 shadow-2xs"
                          >
                            <img
                              src={resolveAssetUrl(banner.mobile_image)}
                              className="h-full w-full object-cover"
                              alt=""
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = "/logo1.jpeg";
                              }}
                            />
                            <span className="absolute right-0.5 top-0.5 rounded bg-slate-950/70 px-1 text-[7px] font-bold uppercase text-white">
                              M
                            </span>
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="max-w-xs px-4 py-3.5">
                      <p className="truncate text-sm font-bold text-[#081A59]">
                        {banner.title || "Untitled Banner"}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[11px] font-semibold text-emerald-700">
                        {banner.businessCode || `Record #${banner.id}`}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {banner.subtitle || "No subtitle"}
                      </p>
                      {banner.link && (
                        <p className="mt-0.5 truncate font-mono text-[10px] font-semibold text-[#059669]">
                          {banner.link}
                        </p>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="flex flex-col items-start gap-1.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            banner.type === "hero"
                              ? "bg-sky-50 text-[#081A59] ring-1 ring-sky-200/80"
                              : "bg-amber-50 text-amber-700 ring-1 ring-amber-200/80"
                          }`}
                        >
                          {banner.type || "hero"} Section
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            banner.active
                              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                              : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              banner.active ? "bg-emerald-500" : "bg-slate-400"
                            }`}
                          />
                          {banner.active ? "Published" : "Draft"}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewBanner(banner)}
                          aria-label={`Preview ${banner.title || "banner"}`}
                          title="Preview"
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-sky-300 hover:bg-sky-50 hover:text-[#081A59]"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={refreshing}
                          onClick={() => handleOpenModal(banner)}
                          aria-label={`Edit ${banner.title || "banner"}`}
                          title={`Edit ${banner.title || "banner"}`}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={refreshing}
                          onClick={() => handleDelete(banner.id)}
                          aria-label={`Delete ${banner.title || "banner"}`}
                          title="Delete"
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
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
        <section
          aria-label="Banner showcase cards"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
        >
          {filteredBanners.map((banner, index) => (
            <article
              key={banner.id}
              className="group flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-xl"
            >
              <div>
                <div className="relative aspect-[16/9] overflow-hidden bg-slate-100">
                  {banner.image ? (
                    <img
                      src={resolveAssetUrl(banner.image)}
                      alt={banner.title || "Banner"}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = "/logo1.jpeg";
                      }}
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-300">
                      <ImageIcon className="h-9 w-9" aria-hidden="true" />
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/50 to-transparent" />
                  <span className="absolute left-3 top-3 rounded-lg bg-slate-950/60 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-md tabular-nums">
                    S No. {index + 1}
                  </span>
                  <span
                    className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider shadow-sm ${
                      banner.type === "hero"
                        ? "bg-sky-400 text-slate-950"
                        : "bg-amber-400 text-amber-950"
                    }`}
                  >
                    {banner.type || "banner"}
                  </span>
                  {banner.mobile_image && (
                    <div className="absolute bottom-3 right-3 h-14 w-10 overflow-hidden rounded-md border-2 border-white bg-white shadow-md">
                      <img
                        src={resolveAssetUrl(banner.mobile_image)}
                        alt={`${banner.title || "Banner"} mobile preview`}
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = "/logo1.jpeg";
                        }}
                      />
                      <span className="absolute inset-x-0 bottom-0 bg-slate-950/70 py-0.5 text-center text-[8px] font-bold uppercase tracking-wide text-white">
                        Mobile
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        banner.active
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                          : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          banner.active ? "bg-emerald-500" : "bg-slate-400"
                        }`}
                      />
                      {banner.active ? "Published" : "Draft"}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      {banner.mobile_image ? "Desktop + Mobile" : "Desktop Only"}
                    </span>
                  </div>

                  <h3 className="mt-3 line-clamp-1 text-base font-extrabold text-[#081A59]">
                    {banner.title || "Untitled Banner"}
                  </h3>
                  <p className="mt-1 line-clamp-1 text-xs font-medium text-slate-500">
                    {banner.subtitle || "No subtitle"}
                  </p>
                  {banner.description && (
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500">
                      {banner.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/50 px-5 py-3">
                <button
                  type="button"
                  onClick={() => setPreviewBanner(banner)}
                  aria-label={`Preview ${banner.title || "banner"}`}
                  title={`Preview ${banner.title || "banner"}`}
                  className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-sky-300 hover:bg-sky-50 hover:text-[#081A59]"
                >
                  <Eye className="h-4 w-4 text-[#38B6FF]" />
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={refreshing}
                    onClick={() => handleOpenModal(banner)}
                    aria-label={`Edit ${banner.title || "banner"}`}
                    title={`Edit ${banner.title || "banner"}`}
                    className="rounded-lg bg-[#081A59] p-1.5 text-white transition hover:bg-[#102E7A] disabled:opacity-50"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={refreshing}
                    onClick={() => handleDelete(banner.id)}
                    aria-label={`Delete ${banner.title || "banner"}`}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {previewBanner &&
        createPortal(
          <BannerPreviewModal
            banner={previewBanner}
            onClose={() => setPreviewBanner(null)}
            onEdit={(banner) => handleOpenModal(banner)}
          />,
          document.body,
        )}

      {/* Add / Edit Modal */}
      {isModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-6"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !saving && !uploading && !mobileUploading) {
                setIsModalOpen(false);
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="banner-modal-title"
              className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <header className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:px-7">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 backdrop-blur-md">
                    <ImageIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-300">
                      <Sparkles className="h-3 w-3" />
                      Banner Studio
                    </p>
                    <h3 id="banner-modal-title" className="mt-0.5 text-lg font-extrabold sm:text-xl">
                      {isEditing ? "Edit Promotional Banner" : "Create New Promotion"}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  aria-label="Close banner modal"
                  className="rounded-xl border border-white/15 bg-white/10 p-2 text-white/80 transition hover:bg-white/20 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </header>

              <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
                <div className="space-y-5 overflow-y-auto px-5 py-5 sm:px-7">
                  {/* Visual Assets */}
                  <div>
                    <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                      Media Assets
                    </span>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {/* Desktop Asset */}
                      <div className="group relative flex min-h-[160px] flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-4 text-center transition hover:border-[#08C98B] hover:bg-emerald-50/30">
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => handleImageUpload(e, false)}
                          required={!isEditing && !currentBanner.image}
                          className="absolute inset-0 z-10 cursor-pointer opacity-0"
                        />
                        {currentBanner.image ? (
                          <div className="absolute inset-0">
                            <img
                              src={resolveAssetUrl(currentBanner.image)}
                              className="h-full w-full object-cover"
                              alt="Desktop Preview"
                            />
                            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/45 text-white opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100">
                              <UploadCloud className="h-6 w-6" />
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center space-y-1.5">
                            <UploadCloud className="h-7 w-7 text-slate-400" />
                            <p className="text-xs font-bold text-[#081A59]">
                              Desktop Visual <span className="text-rose-500">*</span>
                            </p>
                            <p className="text-[11px] text-slate-400">JPG, PNG, WebP · Max 5 MB</p>
                          </div>
                        )}
                        {uploading && (
                          <div className="absolute inset-0 flex items-center justify-center bg-white/85">
                            <LoaderCircle className="h-6 w-6 animate-spin text-[#08C98B]" />
                          </div>
                        )}
                        <span className="absolute left-3 top-3 rounded-md bg-slate-950/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-xs">
                          Desktop
                        </span>
                      </div>

                      {/* Mobile Asset */}
                      <div className="group relative flex min-h-[160px] flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-4 text-center transition hover:border-[#08C98B] hover:bg-emerald-50/30">
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => handleImageUpload(e, true)}
                          className="absolute inset-0 z-10 cursor-pointer opacity-0"
                        />
                        {currentBanner.mobile_image ? (
                          <div className="absolute inset-0">
                            <img
                              src={resolveAssetUrl(currentBanner.mobile_image)}
                              className="h-full w-full object-cover"
                              alt="Mobile Preview"
                            />
                            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/45 text-white opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100">
                              <UploadCloud className="h-6 w-6" />
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center space-y-1.5">
                            <UploadCloud className="h-7 w-7 text-slate-400" />
                            <p className="text-xs font-bold text-[#081A59]">
                              Mobile Visual (Optional)
                            </p>
                            <p className="text-[11px] text-slate-400">Vertical / compact crop</p>
                          </div>
                        )}
                        {mobileUploading && (
                          <div className="absolute inset-0 flex items-center justify-center bg-white/85">
                            <LoaderCircle className="h-6 w-6 animate-spin text-[#08C98B]" />
                          </div>
                        )}
                        <span className="absolute left-3 top-3 rounded-md bg-slate-950/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-xs">
                          Mobile
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Headline & Subtitle */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="banner-title-input"
                        className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
                      >
                        Headline
                      </label>
                      <input
                        id="banner-title-input"
                        type="text"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                        placeholder="e.g. Custom Mosquito Screens"
                        value={currentBanner.title}
                        onChange={(e) =>
                          setCurrentBanner({ ...currentBanner, title: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="banner-subtitle-input"
                        className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
                      >
                        Subtitle
                      </label>
                      <input
                        id="banner-subtitle-input"
                        type="text"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                        placeholder="Supporting tagline"
                        value={currentBanner.subtitle}
                        onChange={(e) =>
                          setCurrentBanner({ ...currentBanner, subtitle: e.target.value })
                        }
                      />
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <label
                      htmlFor="banner-desc-input"
                      className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
                    >
                      Description
                    </label>
                    <div className="relative">
                      <FileText className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                      <textarea
                        id="banner-desc-input"
                        rows={3}
                        className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-3.5 text-sm font-medium text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                        placeholder="Describe the promotion or product highlight..."
                        value={currentBanner.description}
                        onChange={(e) =>
                          setCurrentBanner({ ...currentBanner, description: e.target.value })
                        }
                      />
                    </div>
                  </div>

                  {/* Destination Link */}
                  <div>
                    <label
                      htmlFor="banner-link-input"
                      className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
                    >
                      Action Destination (Link)
                    </label>
                    <div className="relative">
                      <LinkIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="banner-link-input"
                        type="text"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-3.5 font-mono text-sm text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                        placeholder="e.g. /products or /quote"
                        value={currentBanner.link}
                        onChange={(e) =>
                          setCurrentBanner({ ...currentBanner, link: e.target.value })
                        }
                      />
                    </div>
                  </div>

                  {/* Target Section & Visibility */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                        Target Section
                      </span>
                      <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1">
                        <button
                          type="button"
                          onClick={() => setCurrentBanner({ ...currentBanner, type: "hero" })}
                          className={`rounded-lg py-2 text-xs font-bold transition ${
                            currentBanner.type === "hero"
                              ? "bg-[#081A59] text-white shadow-xs"
                              : "text-slate-600 hover:text-[#081A59]"
                          }`}
                        >
                          Hero Section
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentBanner({ ...currentBanner, type: "offer" })}
                          className={`rounded-lg py-2 text-xs font-bold transition ${
                            currentBanner.type === "offer"
                              ? "bg-[#081A59] text-white shadow-xs"
                              : "text-slate-600 hover:text-[#081A59]"
                          }`}
                        >
                          Offers
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="banner-status-select"
                        className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
                      >
                        Visibility Status
                      </label>
                      <div className="relative">
                        <select
                          id="banner-status-select"
                          value={currentBanner.active ? "published" : "draft"}
                          onChange={(e) =>
                            setCurrentBanner({
                              ...currentBanner,
                              active: e.target.value === "published",
                            })
                          }
                          className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-3.5 pr-9 text-sm font-semibold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                        >
                          <option value="published">Published on Website</option>
                          <option value="draft">Held as Draft</option>
                        </select>
                        <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      </div>
                    </div>
                  </div>
                </div>

                <footer className="flex flex-wrap justify-end gap-3 border-t border-slate-100 bg-slate-50/80 px-5 py-4 sm:px-7">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    disabled={saving || uploading || mobileUploading}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  {!isEditing && (
                    <button
                      type="button"
                      disabled={saving || uploading || mobileUploading || !currentBanner.image}
                      onClick={(e) => handleSubmit(e, true)}
                      className="rounded-xl border border-[#08C98B] bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Save &amp; Add Another
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={saving || uploading || mobileUploading || !currentBanner.image}
                    className="rounded-xl bg-gradient-to-r from-[#081A59] to-[#0B3B8C] px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving || uploading || mobileUploading
                      ? "Processing..."
                      : isEditing
                        ? "Save Changes"
                        : "Save & Close"}
                  </button>
                </footer>
              </form>
            </section>
          </div>,
          document.body,
        )}
    </div>
  );
};

export default BannerManagement;
