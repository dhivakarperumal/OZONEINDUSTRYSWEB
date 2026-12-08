import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  Eye,
  LayoutGrid,
  List,
  LoaderCircle,
  MessageSquareReply,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import api, { getBackendAssetUrl } from "../../api";
import ReviewForm from "./ReviewForm";

const initialStats = {
  totalReviews: 0,
  averageRating: 0,
  fiveStarReviews: 0,
  pendingReviews: 0,
  approvedReviews: 0,
  rejectedReviews: 0,
};

const statusStyles = {
  Pending: {
    pill: "border-amber-200 bg-amber-50 text-amber-700",
    dot: "bg-amber-500",
  },
  Approved: {
    pill: "border-emerald-200 bg-emerald-50 text-emerald-700",
    dot: "bg-emerald-500",
  },
  Rejected: {
    pill: "border-rose-200 bg-rose-50 text-rose-700",
    dot: "bg-rose-500",
  },
};

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(date);
}

function RatingStars({ rating, size = 14 }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          className={value <= rating ? "fill-amber-400 text-amber-400" : "text-slate-200"}
          style={{ width: size, height: size }}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

function ReviewDetails({ review, onClose, onEdit }) {
  const badge = statusStyles[review.status] || statusStyles.Pending;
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
        aria-labelledby="review-detail-title"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:px-7">
          <div className="min-w-0">
            <p className="font-mono text-xs font-bold text-emerald-300">{review.reviewId}</p>
            <h2 id="review-detail-title" className="mt-1 truncate text-lg font-extrabold">
              {review.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close review details"
            className="shrink-0 rounded-xl border border-white/15 bg-white/10 p-2 text-white/85 transition hover:bg-white/20 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-5 overflow-y-auto p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2.5">
            <RatingStars rating={review.rating} size={18} />
            <span className="text-sm font-extrabold text-[#081A59]">{review.rating}/5</span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${badge.pill}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
              {review.status}
            </span>
            {review.isFeatured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200/80">
                <Star className="h-3 w-3 fill-current" />
                Featured
              </span>
            )}
            {review.isVerifiedPurchase && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/80">
                <ShieldCheck className="h-3.5 w-3.5" /> Verified Purchase
              </span>
            )}
          </div>

          <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
            {review.description}
          </p>

          <div className="grid gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Customer
              </p>
              <p className="mt-1 font-bold text-[#081A59]">{review.customerName}</p>
              <p className="text-xs text-slate-600">{review.customerEmail}</p>
              {review.customerPhone && (
                <p className="text-xs text-slate-600">{review.customerPhone}</p>
              )}
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Product &amp; Location
              </p>
              <p className="mt-1 font-bold text-[#081A59]">{review.productName}</p>
              <p className="text-xs text-slate-600">
                {review.location || "Location not provided"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Submitted {formatDate(review.createdAt)}
              </p>
            </div>
          </div>

          {review.images.length > 0 && (
            <div>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                Review Images ({review.images.length})
              </h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {review.images.map((image, index) => (
                  <a
                    key={image}
                    href={getBackendAssetUrl(image)}
                    target="_blank"
                    rel="noreferrer"
                    className="aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                  >
                    <img
                      src={getBackendAssetUrl(image)}
                      alt={`Review image ${index + 1}`}
                      className="h-full w-full object-cover transition duration-300 hover:scale-105"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "/logo1.jpeg";
                      }}
                    />
                  </a>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-4">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-900">
              <MessageSquareReply className="h-3.5 w-3.5" /> Admin Reply
            </h3>
            <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
              {review.adminReply || "No reply added yet."}
            </p>
          </div>
        </div>

        <footer className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/80 px-5 py-3.5 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => onEdit(review)}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#081A59] to-[#0B3B8C] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:shadow-md"
          >
            <Pencil className="h-3.5 w-3.5" /> Edit Review
          </button>
        </footer>
      </section>
    </div>
  );
}

function Customer() {
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState(initialStats);
  const [products, setProducts] = useState([]);
  const [productError, setProductError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [rating, setRating] = useState("All");
  const [featured, setFeatured] = useState("All");
  const [active, setActive] = useState("Active");
  const [viewMode, setViewMode] = useState("table");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingReview, setEditingReview] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [detailReview, setDetailReview] = useState(null);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        search: search.trim(),
        status,
        rating,
        featured,
        active,
      });
      const { data } = await api.get(`/api/admin/reviews?${params.toString()}`);
      if (!Array.isArray(data?.reviews) || !data?.stats) {
        throw new Error("The reviews response was invalid.");
      }
      setReviews(data.reviews);
      setStats(data.stats);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [active, featured, rating, search, status]);

  useEffect(() => {
    const timeout = window.setTimeout(loadReviews, 200);
    return () => window.clearTimeout(timeout);
  }, [loadReviews]);

  useEffect(() => {
    let activeRequest = true;
    api
      .get("/api/admin/reviews/products")
      .then(({ data }) => {
        if (!Array.isArray(data?.products)) {
          throw new Error("The product list response was invalid.");
        }
        if (activeRequest) setProducts(data.products);
      })
      .catch((requestError) => {
        if (activeRequest) setProductError(requestError.message);
      });
    return () => {
      activeRequest = false;
    };
  }, []);

  const closeForm = () => {
    setFormOpen(false);
    setEditingReview(null);
  };

  const saveReview = async (formData) => {
    setSaving(true);
    try {
      if (editingReview) {
        await api.put(`/api/admin/reviews/${editingReview.id}`, formData);
        toast.success("Review updated.");
      } else {
        await api.post("/api/admin/reviews", formData);
        toast.success("Review added.");
      }
      closeForm();
      await loadReviews();
    } catch (requestError) {
      toast.error(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const changeReview = async (review, patch, message) => {
    try {
      await api.patch(`/api/admin/reviews/${review.id}`, patch);
      toast.success(message);
      await loadReviews();
    } catch (requestError) {
      toast.error(requestError.message);
    }
  };

  const deleteReview = async (review) => {
    if (
      !window.confirm(
        `Soft delete ${review.reviewId}? It will be hidden from the website and retained in admin records.`,
      )
    ) {
      return;
    }
    try {
      await api.delete(`/api/admin/reviews/${review.id}`);
      toast.success("Review moved to inactive records.");
      await loadReviews();
    } catch (requestError) {
      toast.error(requestError.message);
    }
  };

  const startEdit = (review) => {
    setDetailReview(null);
    setEditingReview(review);
    setFormOpen(true);
  };

  const hasFilters = Boolean(
    search.trim() ||
      status !== "All" ||
      rating !== "All" ||
      featured !== "All" ||
      active !== "Active",
  );

  const resetFilters = () => {
    setSearch("");
    setStatus("All");
    setRating("All");
    setFeatured("All");
    setActive("Active");
  };

  const statCards = [
    {
      label: "Total Reviews",
      value: stats.totalReviews,
      subtitle: `${Number(stats.averageRating || 0).toFixed(1)}★ avg · ${stats.fiveStarReviews} five-star`,
      badge: "Feedback",
      icon: MessageSquareReply,
      cardBg: "from-[#081A59] via-[#102E7A] to-[#1D4ED8] border-[#38B6FF]/30 shadow-blue-950/20",
      glowClass: "bg-[#38B6FF]/35",
      dotClass: "bg-[#38B6FF]",
      onClick: () => {
        setStatus("All");
        setRating("All");
      },
      selected: status === "All" && rating === "All",
    },
    {
      label: "Pending",
      value: stats.pendingReviews,
      subtitle: "Awaiting admin moderation",
      badge: "Queue",
      icon: Clock3,
      cardBg: "from-[#78350F] via-[#B45309] to-[#F59E0B] border-amber-300/30 shadow-amber-950/20",
      glowClass: "bg-amber-200/30",
      dotClass: "bg-amber-200",
      onClick: () => setStatus((prev) => (prev === "Pending" ? "All" : "Pending")),
      selected: status === "Pending",
    },
    {
      label: "Approved",
      value: stats.approvedReviews,
      subtitle: "Published on website",
      badge: "Live",
      icon: Check,
      cardBg: "from-[#064E3B] via-[#047857] to-[#08C98B] border-emerald-300/30 shadow-emerald-950/20",
      glowClass: "bg-emerald-200/30",
      dotClass: "bg-[#6EE7B7]",
      onClick: () => setStatus((prev) => (prev === "Approved" ? "All" : "Approved")),
      selected: status === "Approved",
    },
    {
      label: "Rejected",
      value: stats.rejectedReviews,
      subtitle: "Declined or hidden reviews",
      badge: "Hidden",
      icon: XCircle,
      cardBg: "from-[#881337] via-[#BE123C] to-[#FB7185] border-rose-300/30 shadow-rose-950/20",
      glowClass: "bg-rose-200/30",
      dotClass: "bg-rose-200",
      onClick: () => setStatus((prev) => (prev === "Rejected" ? "All" : "Rejected")),
      selected: status === "Rejected",
    },
  ];

  const filterOptions = [
    ["Status", status, setStatus, ["All", "Pending", "Approved", "Rejected"]],
    ["Rating", rating, setRating, ["All", "5", "4", "3", "2", "1"]],
    ["Featured", featured, setFeatured, ["All", "Featured", "Standard"]],
    ["Record", active, setActive, ["Active", "Inactive", "All"]],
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
              Customer Voice
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Reviews &amp; Ratings
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-blue-100/80">
              Moderate customer feedback, approve verified testimonials, spotlight top ratings, and publish official replies.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={loadReviews}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingReview(null);
                setFormOpen(true);
              }}
              disabled={!products.length}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] shadow-lg shadow-emerald-950/25 transition hover:-translate-y-0.5 hover:bg-[#34D399] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} />
              <span>Add Review</span>
            </button>
          </div>
        </div>
      </section>

      {productError && (
        <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          Could not load product options: {productError}
        </p>
      )}
      {!productError && products.length === 0 && !loading && (
        <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
          Add a product before creating a review.
        </p>
      )}

      {/* Rich Gradient Summary Cards */}
      <section
        aria-label="Review dashboard"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className={`group relative isolate flex flex-col justify-between overflow-hidden rounded-2xl border bg-gradient-to-br ${card.cardBg} p-5 text-left text-white shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                card.selected ? "ring-2 ring-white/70 ring-offset-2 ring-offset-[#F4F7FB]" : ""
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
                <p className="mt-1 truncate text-xs font-medium text-white/75">
                  {card.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Standalone Filter & Search Bar */}
      <section
        aria-label="Search and filter reviews"
        className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] xl:flex-row xl:items-center xl:justify-between"
      >
        {/* Left: Search */}
        <label className="relative block w-full xl:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search reviews, customers, products..."
            aria-label="Search reviews"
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

        {/* Right: Selects, Reset & View Switch */}
        <div className="flex flex-wrap items-center justify-end gap-2">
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

          {filterOptions.map(([label, value, setter, options]) => (
            <label key={label} className="relative">
              <span className="sr-only">Filter by {label.toLowerCase()}</span>
              <select
                value={value}
                onChange={(event) => setter(event.target.value)}
                aria-label={`Filter by ${label.toLowerCase()}`}
                className="appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-3 pr-8 text-xs font-bold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
              >
                {options.map((option) => (
                  <option key={option} value={option}>
                    {label === "Rating" && option !== "All"
                      ? `${option} Star${option === "1" ? "" : "s"}`
                      : option === "All"
                        ? `All ${label === "Status" ? "Statuses" : label === "Record" ? "Records" : label}`
                        : option}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            </label>
          ))}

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

      {error ? (
        <section
          role="alert"
          className="flex flex-col items-center rounded-2xl border border-rose-100 bg-white px-6 py-16 text-center shadow-sm"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-800">Could not load reviews</h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">{error}</p>
          <button
            type="button"
            onClick={loadReviews}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#081A59] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#102E7A]"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        </section>
      ) : loading ? (
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-white text-sm font-semibold text-slate-500">
          <LoaderCircle className="h-7 w-7 animate-spin text-[#08C98B]" />
          <span>Loading reviews...</span>
        </div>
      ) : reviews.length === 0 ? (
        <section className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center shadow-sm">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <MessageSquareReply className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-base font-bold text-[#081A59]">No reviews found</h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            {hasFilters
              ? "Try adjusting your search or resetting the filters."
              : "Add your first customer review to showcase feedback."}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
            >
              Reset filters
            </button>
          )}
        </section>
      ) : viewMode === "grid" ? (
        <section
          aria-label="Customer reviews grid"
          className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
        >
          {reviews.map((review, index) => {
            const badge = statusStyles[review.status] || statusStyles.Pending;
            return (
              <article
                key={review.id}
                className={`flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg ${
                  !review.isActive ? "opacity-65" : ""
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#081A59] to-[#0B3B8C] text-sm font-black text-white shadow-xs">
                        {(review.customerName || "C").charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#081A59]">
                          {review.customerName}
                        </p>
                        <p className="truncate text-[11px] font-medium text-slate-400">
                          #{index + 1} · {review.reviewId}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${badge.pill}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                      {review.status}
                    </span>
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center gap-2">
                    <RatingStars rating={review.rating} size={15} />
                    <span className="text-xs font-extrabold text-[#081A59]">{review.rating}/5</span>
                    {review.isFeatured && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 ring-1 ring-amber-200/80">
                        <Star className="h-2.5 w-2.5 fill-current" />
                        Featured
                      </span>
                    )}
                    {review.isVerifiedPurchase && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200/80">
                        <ShieldCheck className="h-3 w-3" />
                        Verified
                      </span>
                    )}
                  </div>

                  <h3 className="mt-3 line-clamp-1 text-sm font-extrabold text-[#081A59]">
                    {review.title}
                  </h3>
                  <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-slate-600">
                    {review.description}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-500">
                    <span className="rounded-lg bg-sky-50 px-2.5 py-1 text-[#081A59] ring-1 ring-sky-200/70">
                      {review.productName}
                    </span>
                    {review.location && <span className="text-slate-400">{review.location}</span>}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {formatDate(review.createdAt)}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setDetailReview(review)}
                      title="View details"
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-sky-300 hover:bg-sky-50 hover:text-[#081A59]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        changeReview(
                          review,
                          { isFeatured: !review.isFeatured },
                          review.isFeatured ? "Review unfeatured." : "Review featured.",
                        )
                      }
                      title={review.isFeatured ? "Unfeature review" : "Feature review"}
                      className={`rounded-lg border border-slate-200 bg-white p-1.5 transition ${
                        review.isFeatured
                          ? "border-amber-200 bg-amber-50 text-amber-600"
                          : "text-slate-400 hover:bg-amber-50 hover:text-amber-600"
                      }`}
                    >
                      <Star className={`h-3.5 w-3.5 ${review.isFeatured ? "fill-current" : ""}`} />
                    </button>
                    {review.status !== "Approved" && review.isActive && (
                      <button
                        type="button"
                        onClick={() => changeReview(review, { status: "Approved" }, "Review approved.")}
                        title="Approve review"
                        className="rounded-lg border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-700 transition hover:bg-emerald-100"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => startEdit(review)}
                      title="Edit review"
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    {review.isActive && (
                      <button
                        type="button"
                        onClick={() => deleteReview(review)}
                        title="Soft delete review"
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-[#08C98B]/40 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] text-[11px] font-bold uppercase tracking-wider text-sky-100">
                  <th className="w-16 px-4 py-4 text-center text-white">S No</th>
                  <th className="px-4 py-4 text-white">Customer &amp; Review</th>
                  <th className="px-4 py-4">Product</th>
                  <th className="px-4 py-4">Rating</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-4 py-4">Date</th>
                  <th className="px-5 py-4 text-right text-white">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reviews.map((review, index) => {
                  const badge = statusStyles[review.status] || statusStyles.Pending;
                  return (
                    <tr
                      key={review.id}
                      className={`align-top transition hover:bg-slate-50/80 ${
                        !review.isActive ? "opacity-60" : ""
                      }`}
                    >
                      <td className="whitespace-nowrap px-4 py-4 text-center text-xs font-bold text-slate-500 tabular-nums">
                        {index + 1}
                      </td>

                      <td className="max-w-[330px] px-4 py-4">
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#081A59] to-[#0B3B8C] text-xs font-black text-white shadow-xs">
                            {(review.customerName || "C").charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <div className="font-bold text-[#081A59]">{review.customerName}</div>
                            <p className="mt-0.5 truncate text-xs font-semibold text-slate-800">
                              {review.title}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-slate-500">
                              {review.description}
                            </p>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600">
                                {review.reviewId}
                              </span>
                              {review.isFeatured && (
                                <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 ring-1 ring-amber-200/70">
                                  Featured
                                </span>
                              )}
                              {review.isVerifiedPurchase && (
                                <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200/70">
                                  Verified
                                </span>
                              )}
                              {!review.isActive && (
                                <span className="rounded-md bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                                  Inactive
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4 text-xs">
                        <span className="inline-block rounded-full bg-sky-50 px-2.5 py-1 font-bold text-[#081A59] ring-1 ring-sky-200/80">
                          {review.productName}
                        </span>
                        {review.location && (
                          <p className="mt-1.5 text-[11px] font-medium text-slate-400">
                            {review.location}
                          </p>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4">
                        <RatingStars rating={review.rating} />
                        <p className="mt-1 text-[11px] font-bold text-slate-500 tabular-nums">
                          {review.rating}/5
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${badge.pill}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                          {review.status}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-xs font-medium text-slate-500">
                        <CalendarDays className="mr-1 inline h-3.5 w-3.5 text-slate-400" />
                        {formatDate(review.createdAt)}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailReview(review)}
                            title="View details"
                            aria-label={`View ${review.reviewId}`}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-sky-300 hover:bg-sky-50 hover:text-[#081A59]"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              changeReview(
                                review,
                                { isFeatured: !review.isFeatured },
                                review.isFeatured ? "Review unfeatured." : "Review featured.",
                              )
                            }
                            title={review.isFeatured ? "Unfeature review" : "Feature review"}
                            aria-label={review.isFeatured ? "Unfeature review" : "Feature review"}
                            className={`rounded-lg border p-1.5 transition ${
                              review.isFeatured
                                ? "border-amber-200 bg-amber-50 text-amber-600"
                                : "border-slate-200 bg-white text-slate-400 hover:bg-amber-50 hover:text-amber-600"
                            }`}
                          >
                            <Star className={`h-4 w-4 ${review.isFeatured ? "fill-current" : ""}`} />
                          </button>
                          {review.status !== "Approved" && review.isActive && (
                            <button
                              type="button"
                              onClick={() => changeReview(review, { status: "Approved" }, "Review approved.")}
                              title="Approve review"
                              aria-label="Approve review"
                              className="rounded-lg border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-700 transition hover:bg-emerald-100"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                          )}
                          {review.status !== "Rejected" && review.isActive && (
                            <button
                              type="button"
                              onClick={() => changeReview(review, { status: "Rejected" }, "Review rejected.")}
                              title="Reject review"
                              aria-label="Reject review"
                              className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 transition hover:bg-rose-100"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => startEdit(review)}
                            title="Edit review"
                            aria-label={`Edit ${review.reviewId}`}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          {review.isActive && (
                            <button
                              type="button"
                              onClick={() => deleteReview(review)}
                              title="Soft delete review"
                              aria-label={`Delete ${review.reviewId}`}
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {formOpen && (
        <ReviewForm
          key={editingReview?.id || "new-review"}
          review={editingReview}
          products={products}
          saving={saving}
          onClose={closeForm}
          onSave={saveReview}
        />
      )}
      {detailReview && (
        <ReviewDetails
          review={detailReview}
          onClose={() => setDetailReview(null)}
          onEdit={startEdit}
        />
      )}
    </div>
  );
}

export default Customer;
