import { useCallback, useEffect, useState } from "react";
import {
  Check,
  CheckCheck,
  ChevronDown,
  Clock3,
  Eye,
  MessageSquareReply,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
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

const statusClass = {
  Pending: "border-amber-200 bg-amber-50 text-amber-700",
  Approved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Rejected: "border-rose-200 bg-rose-50 text-rose-700",
};

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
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
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        <header className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:px-7">
          <div className="min-w-0">
            <p className="font-mono text-xs font-bold text-emerald-200">{review.reviewId}</p>
            <h2 id="review-detail-title" className="mt-1 truncate text-lg font-extrabold">
              {review.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close review details"
            className="rounded-xl border border-white/15 bg-white/10 p-2 text-white/85 hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="space-y-5 p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-3">
            <RatingStars rating={review.rating} size={18} />
            <span className="text-sm font-extrabold text-slate-700">{review.rating}/5</span>
            <span className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${statusClass[review.status]}`}>
              {review.status}
            </span>
            {review.isFeatured && <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">Featured</span>}
            {review.isVerifiedPurchase && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" /> Verified purchase
              </span>
            )}
          </div>
          <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{review.description}</p>
          <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Customer</p>
              <p className="mt-1 font-bold text-slate-800">{review.customerName}</p>
              <p className="text-xs text-slate-600">{review.customerEmail}</p>
              {review.customerPhone && <p className="text-xs text-slate-600">{review.customerPhone}</p>}
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Product &amp; Location</p>
              <p className="mt-1 font-bold text-slate-800">{review.productName}</p>
              <p className="text-xs text-slate-600">{review.location || "Location not provided"}</p>
              <p className="mt-1 text-xs text-slate-500">Submitted {formatDate(review.createdAt)}</p>
            </div>
          </div>
          {review.images.length > 0 && (
            <div>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Review Images</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {review.images.map((image, index) => (
                  <a
                    key={image}
                    href={getBackendAssetUrl(image)}
                    target="_blank"
                    rel="noreferrer"
                    className="aspect-square overflow-hidden rounded-xl border border-slate-200"
                  >
                    <img src={getBackendAssetUrl(image)} alt={`Review image ${index + 1}`} className="h-full w-full object-cover" />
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
          <div className="flex justify-end">
            <button type="button" onClick={() => onEdit(review)} className="inline-flex items-center gap-2 rounded-xl bg-[#081A59] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#102E7A]">
              <Pencil className="h-4 w-4" /> Edit Review
            </button>
          </div>
        </div>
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
      const params = new URLSearchParams({ search: search.trim(), status, rating, featured, active });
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
    api.get("/api/admin/reviews/products")
      .then(({ data }) => {
        if (!Array.isArray(data?.products)) throw new Error("The product list response was invalid.");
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
    if (!window.confirm(`Soft delete ${review.reviewId}? It will be hidden from the website and retained in admin records.`)) return;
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

  const statCards = [
    { label: "Total Reviews", value: stats.totalReviews, icon: MessageSquareReply, color: "text-blue-700", bg: "bg-blue-50" },
    { label: "Average Rating", value: Number(stats.averageRating).toFixed(1), icon: Star, color: "text-amber-700", bg: "bg-amber-50" },
    { label: "Five-Star", value: stats.fiveStarReviews, icon: CheckCheck, color: "text-emerald-700", bg: "bg-emerald-50" },
    { label: "Pending", value: stats.pendingReviews, icon: Clock3, color: "text-orange-700", bg: "bg-orange-50" },
    { label: "Approved", value: stats.approvedReviews, icon: Check, color: "text-green-700", bg: "bg-green-50" },
    { label: "Rejected", value: stats.rejectedReviews, icon: XCircle, color: "text-rose-700", bg: "bg-rose-50" },
  ];
  const filterOptions = [
    ["Status", status, setStatus, ["All", "Pending", "Approved", "Rejected"]],
    ["Rating", rating, setRating, ["All", "5", "4", "3", "2", "1"]],
    ["Featured", featured, setFeatured, ["All", "Featured", "Standard"]],
    ["Record", active, setActive, ["Active", "Inactive", "All"]],
  ];

  return (
    <div className="space-y-6 pb-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#061844] via-[#082558] to-[#0A5253] p-6 text-white shadow-[0_18px_45px_rgba(8,26,89,0.16)] sm:p-7">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-200">
              <Star className="h-3.5 w-3.5 fill-current" /> Customer Voice
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">Reviews &amp; Ratings</h1>
            <p className="mt-1.5 max-w-2xl text-sm text-blue-100/80">Review, moderate, and reply to customer feedback.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingReview(null);
              setFormOpen(true);
            }}
            disabled={!products.length}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] shadow-lg transition hover:-translate-y-0.5 hover:bg-[#34D399] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus className="h-4 w-4" /> Add Review
          </button>
        </div>
      </section>

      {productError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Could not load product options: {productError}
        </p>
      )}
      {!productError && products.length === 0 && !loading && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Add a product before creating a review.
        </p>
      )}

      <section aria-label="Review dashboard" className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <article key={card.label} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.bg} ${card.color}`}><Icon className="h-4 w-4" /></div>
              <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">{card.label}</p>
              <p className="mt-1 text-2xl font-black text-[#081A59] tabular-nums">{card.value}</p>
            </article>
          );
        })}
      </section>

      <section aria-label="Search and filter reviews" className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm xl:flex-row xl:items-center xl:justify-between">
        <label className="relative block w-full xl:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search reviews, customers, products..."
            aria-label="Search reviews"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#08C98B] focus:bg-white"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {filterOptions.map(([label, value, setter, options]) => (
            <label key={label} className="relative">
              <span className="sr-only">Filter by {label.toLowerCase()}</span>
              <select
                value={value}
                onChange={(event) => setter(event.target.value)}
                aria-label={`Filter by ${label.toLowerCase()}`}
                className="appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-3 pr-8 text-xs font-bold text-slate-700 outline-none focus:border-[#08C98B]"
              >
                {options.map((option) => (
                  <option key={option} value={option}>
                    {label === "Rating" && option !== "All"
                      ? `${option} star${option === "1" ? "" : "s"}`
                      : option === "All"
                        ? `All ${label === "Status" ? "Statuses" : label === "Record" ? "Records" : label}`
                        : option}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            </label>
          ))}
        </div>
      </section>

      {error && (
        <section role="alert" className="rounded-2xl border border-rose-100 bg-white px-6 py-10 text-center shadow-sm">
          <XCircle className="mx-auto h-8 w-8 text-rose-500" />
          <p className="mt-3 text-sm font-semibold text-rose-700">{error}</p>
          <button type="button" onClick={loadReviews} className="mt-4 rounded-lg bg-[#081A59] px-4 py-2 text-sm font-semibold text-white">
            Retry
          </button>
        </section>
      )}

      {!error && (
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          {loading ? (
            <div className="flex min-h-56 items-center justify-center gap-2 text-sm font-medium text-slate-500">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" /> Loading reviews...
            </div>
          ) : reviews.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <MessageSquareReply className="mx-auto h-9 w-9 text-slate-300" />
              <h2 className="mt-3 text-base font-bold text-slate-800">No reviews found</h2>
              <p className="mt-1 text-sm text-slate-500">Adjust your filters or add a review.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left">
                <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3.5">Customer / Review</th>
                    <th className="px-4 py-3.5">Product</th>
                    <th className="px-4 py-3.5">Rating</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reviews.map((review) => (
                    <tr key={review.id} className={`align-top transition hover:bg-slate-50/70 ${!review.isActive ? "opacity-60" : ""}`}>
                      <td className="max-w-[320px] px-4 py-4">
                        <div className="font-bold text-slate-800">{review.customerName}</div>
                        <p className="mt-0.5 truncate text-xs font-semibold text-[#081A59]">{review.title}</p>
                        <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-slate-500">{review.description}</p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-slate-500">{review.reviewId}</span>
                          {review.isFeatured && <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold text-amber-700">Featured</span>}
                          {review.isVerifiedPurchase && <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700">Verified</span>}
                          {!review.isActive && <span className="rounded-md bg-slate-200 px-1.5 py-0.5 text-[9px] font-bold text-slate-600">Inactive</span>}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-xs font-semibold text-slate-700">
                        {review.productName}
                        {review.location && <p className="mt-1 font-normal text-slate-400">{review.location}</p>}
                      </td>
                      <td className="px-4 py-4"><RatingStars rating={review.rating} /><p className="mt-1 text-[10px] font-bold text-slate-500">{review.rating}/5</p></td>
                      <td className="px-4 py-4"><span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${statusClass[review.status]}`}>{review.status}</span></td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-500">{formatDate(review.createdAt)}</td>
                      <td className="px-4 py-4">
                        <div className="flex justify-end gap-1">
                          <button type="button" onClick={() => setDetailReview(review)} title="View details" aria-label={`View ${review.reviewId}`} className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700"><Eye className="h-4 w-4" /></button>
                          <button
                            type="button"
                            onClick={() => changeReview(review, { isFeatured: !review.isFeatured }, review.isFeatured ? "Review unfeatured." : "Review featured.")}
                            title={review.isFeatured ? "Unfeature review" : "Feature review"}
                            aria-label={review.isFeatured ? "Unfeature review" : "Feature review"}
                            className={`rounded-lg p-2 ${review.isFeatured ? "text-amber-600 hover:bg-amber-50" : "text-slate-400 hover:bg-amber-50 hover:text-amber-600"}`}
                          >
                            <Star className={`h-4 w-4 ${review.isFeatured ? "fill-current" : ""}`} />
                          </button>
                          {review.status !== "Approved" && review.isActive && (
                            <button type="button" onClick={() => changeReview(review, { status: "Approved" }, "Review approved.")} title="Approve review" aria-label="Approve review" className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50"><Check className="h-4 w-4" /></button>
                          )}
                          {review.status !== "Rejected" && review.isActive && (
                            <button type="button" onClick={() => changeReview(review, { status: "Rejected" }, "Review rejected.")} title="Reject review" aria-label="Reject review" className="rounded-lg p-2 text-rose-500 hover:bg-rose-50"><X className="h-4 w-4" /></button>
                          )}
                          <button type="button" onClick={() => startEdit(review)} title="Edit review" aria-label={`Edit ${review.reviewId}`} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-[#081A59]"><Pencil className="h-4 w-4" /></button>
                          {review.isActive && (
                            <button type="button" onClick={() => deleteReview(review)} title="Soft delete review" aria-label={`Delete ${review.reviewId}`} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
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
      {detailReview && <ReviewDetails review={detailReview} onClose={() => setDetailReview(null)} onEdit={startEdit} />}
    </div>
  );
}

export default Customer;