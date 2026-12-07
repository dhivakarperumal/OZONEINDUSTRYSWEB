import { useEffect, useState } from "react";
import {
  BarChart3,
  BriefcaseBusiness,
  CheckCircle2,
  Image,
  Package,
  Star,
  Tags,
  XCircle,
} from "lucide-react";
import api from "../api";

const emptyReport = {
  products: [],
  categories: [],
  gallery: [],
  services: [],
  reviews: {
    totalReviews: 0,
    averageRating: 0,
    pendingReviews: 0,
    approvedReviews: 0,
    rejectedReviews: 0,
  },
};

function SummaryCard({ label, value, note, icon: Icon, tone }) {
  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-black tabular-nums text-[#081A59]">{value}</p>
          <p className="mt-1 text-xs text-slate-500">{note}</p>
        </div>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
          <Icon className="h-5 w-5" />
        </span>
      </div>
    </article>
  );
}

function BreakdownRow({ label, value, total, color }) {
  const percentage = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
        <span className="font-semibold text-slate-600">{label}</span>
        <span className="font-bold tabular-nums text-slate-800">{value} <span className="font-medium text-slate-400">({percentage}%)</span></span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-label={`${label} share`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentage}
      >
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
}

export default function AdminReports() {
  const [report, setReport] = useState(emptyReport);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get("/api/admin/products?status=All"),
      api.get("/api/admin/categories?status=All"),
      api.get("/api/admin/gallery?status=All"),
      api.get("/api/admin/services?status=All"),
      api.get("/api/admin/reviews?active=All"),
    ])
      .then(([productResponse, categoryResponse, galleryResponse, serviceResponse, reviewResponse]) => {
        const products = productResponse.data?.products;
        const categories = categoryResponse.data?.categories;
        const gallery = galleryResponse.data?.gallery;
        const services = serviceResponse.data?.services;
        const reviews = reviewResponse.data?.stats;

        if (
          !Array.isArray(products) ||
          !Array.isArray(categories) ||
          !Array.isArray(gallery) ||
          !Array.isArray(services) ||
          !reviews
        ) {
          throw new Error("The report data response was invalid.");
        }

        if (active) {
          setReport({ products, categories, gallery, services, reviews });
          setUpdatedAt(new Date());
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [retryCount]);

  const activeProducts = report.products.filter((item) => item.isActive).length;
  const inactiveProducts = report.products.length - activeProducts;
  const activeGallery = report.gallery.filter((item) => item.status === "Active").length;
  const featuredGallery = report.gallery.filter((item) => item.featured).length;
  const activeServices = report.services.filter((item) => item.status === "Active").length;
  const inactiveServices = report.services.length - activeServices;
  const reviewStatusTotal =
    report.reviews.pendingReviews +
    report.reviews.approvedReviews +
    report.reviews.rejectedReviews;

  const cards = [
    {
      label: "Products",
      value: report.products.length,
      note: `${activeProducts} active · ${inactiveProducts} inactive`,
      icon: Package,
      tone: "bg-blue-50 text-blue-700",
    },
    {
      label: "Categories",
      value: report.categories.length,
      note: "Product catalog categories",
      icon: Tags,
      tone: "bg-violet-50 text-violet-700",
    },
    {
      label: "Gallery Items",
      value: report.gallery.length,
      note: `${activeGallery} active · ${featuredGallery} featured`,
      icon: Image,
      tone: "bg-cyan-50 text-cyan-700",
    },
    {
      label: "Services",
      value: report.services.length,
      note: `${activeServices} active · ${inactiveServices} inactive`,
      icon: BriefcaseBusiness,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Reviews",
      value: report.reviews.totalReviews,
      note: `${Number(report.reviews.averageRating || 0).toFixed(1)} average rating`,
      icon: Star,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "Pending Reviews",
      value: report.reviews.pendingReviews,
      note: "Awaiting moderation",
      icon: BarChart3,
      tone: "bg-orange-50 text-orange-700",
    },
  ];

  return (
    <div className="space-y-6 pb-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#061844] via-[#082558] to-[#0A5253] p-6 text-white shadow-[0_18px_45px_rgba(8,26,89,0.16)] sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-200">
              <BarChart3 className="h-3.5 w-3.5" /> Admin Reports
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">Reports Overview</h1>
            <p className="mt-1.5 text-sm text-blue-100/80">A summary of your products, categories, gallery, services, and customer reviews.</p>
          </div>
          {updatedAt && (
            <p className="text-xs text-blue-100/65">
              Updated {updatedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </p>
          )}
        </div>
      </section>

      {error && (
        <section role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800">
          <p className="font-bold">Could not load reports</p>
          <p className="mt-1">{error}</p>
        </section>
      )}

      {loading ? (
        <div className="flex min-h-48 items-center justify-center gap-2 text-sm font-medium text-slate-500">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
          Loading report data...
        </div>
      ) : !error ? (
        <>
          <section aria-label="Report summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {cards.map((card) => <SummaryCard key={card.label} {...card} />)}
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="mb-5 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><Package className="h-4 w-4" /></span>
                <div>
                  <h2 className="text-sm font-extrabold text-[#081A59]">Product Status</h2>
                  <p className="text-xs text-slate-500">{report.products.length} total products</p>
                </div>
              </div>
              <div className="space-y-4">
                <BreakdownRow label="Active" value={activeProducts} total={report.products.length} color="bg-emerald-500" />
                <BreakdownRow label="Inactive" value={inactiveProducts} total={report.products.length} color="bg-slate-400" />
              </div>
            </article>

            <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="mb-5 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700"><Star className="h-4 w-4" /></span>
                <div>
                  <h2 className="text-sm font-extrabold text-[#081A59]">Review Moderation</h2>
                  <p className="text-xs text-slate-500">{reviewStatusTotal} active reviews by status</p>
                </div>
              </div>
              <div className="space-y-4">
                <BreakdownRow label="Approved" value={report.reviews.approvedReviews} total={reviewStatusTotal} color="bg-emerald-500" />
                <BreakdownRow label="Pending" value={report.reviews.pendingReviews} total={reviewStatusTotal} color="bg-amber-500" />
                <BreakdownRow label="Rejected" value={report.reviews.rejectedReviews} total={reviewStatusTotal} color="bg-rose-500" />
              </div>
            </article>

            <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="mb-5 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700"><Image className="h-4 w-4" /></span>
                <div>
                  <h2 className="text-sm font-extrabold text-[#081A59]">Gallery Activity</h2>
                  <p className="text-xs text-slate-500">{report.gallery.length} total gallery entries</p>
                </div>
              </div>
              <div className="space-y-4">
                <BreakdownRow label="Active" value={activeGallery} total={report.gallery.length} color="bg-cyan-500" />
                <BreakdownRow label="Featured" value={featuredGallery} total={report.gallery.length} color="bg-amber-500" />
              </div>
            </article>

            <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="mb-5 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><CheckCircle2 className="h-4 w-4" /></span>
                <div>
                  <h2 className="text-sm font-extrabold text-[#081A59]">Service Status</h2>
                  <p className="text-xs text-slate-500">{report.services.length} total services</p>
                </div>
              </div>
              <div className="space-y-4">
                <BreakdownRow label="Active" value={activeServices} total={report.services.length} color="bg-emerald-500" />
                <BreakdownRow label="Inactive" value={inactiveServices} total={report.services.length} color="bg-slate-400" />
              </div>
              {report.reviews.rejectedReviews > 0 && (
                <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700">
                  <XCircle className="h-3.5 w-3.5" />
                  {report.reviews.rejectedReviews} reviews currently rejected
                </p>
              )}
            </article>
          </section>
        </>
      ) : (
        <button
          type="button"
          onClick={() => {
            setError("");
            setLoading(true);
            setRetryCount((count) => count + 1);
          }}
          className="rounded-xl bg-[#081A59] px-4 py-2 text-sm font-semibold text-white"
        >
          Retry
        </button>
      )}
    </div>
  );
}
