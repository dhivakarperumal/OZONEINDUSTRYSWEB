import { useEffect, useRef, useState } from "react";
import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Mail,
  MessageSquareText,
  Phone,
  Quote,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import api, { getBackendAssetUrl } from "../api";

const allowedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const emptyForm = {
  customerName: "",
  customerEmail: "",
  customerPhone: "",
  showContactDetails: false,
  location: "",
  productId: "",
  rating: 5,
  title: "",
  description: "",
};

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function StarRating({ rating, size = 16 }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          aria-hidden="true"
          style={{ width: size, height: size }}
          className={value <= rating ? "fill-amber-400 text-amber-400" : "text-white/25"}
        />
      ))}
    </span>
  );
}

function ReviewCard({ review, featured = false }) {
  const initials = review.customerName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <article className={`flex h-full flex-col gap-4 rounded-3xl border p-6 backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/20 ${featured ? "border-amber-300/30 bg-amber-100/10" : "border-white/15 bg-white/10 hover:bg-white/15"}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-amber-300">
          <Quote size={18} />
        </div>
        {featured && (
          <span className="rounded-full border border-amber-300/25 bg-amber-300/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-200">
            Featured
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        <StarRating rating={review.rating} />
        {review.isVerifiedPurchase && (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-2 py-1 text-[10px] font-bold text-emerald-200">
            <ShieldCheck className="h-3 w-3" /> Verified purchase
          </span>
        )}
      </div>
      <h3 className="text-base font-extrabold text-white">{review.title}</h3>
      <p className="flex-1 whitespace-pre-line text-sm leading-6 text-white/75">{review.description}</p>
      {review.images?.length > 0 && (
        <div className="flex gap-2 overflow-x-auto">
          {review.images.slice(0, 4).map((image) => (
            <a key={image} href={getBackendAssetUrl(image)} target="_blank" rel="noreferrer" className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-white/15">
              <img src={getBackendAssetUrl(image)} alt="" loading="lazy" className="h-full w-full object-cover" />
            </a>
          ))}
        </div>
      )}
      <div className="border-t border-white/10 pt-4">
        <p className="text-[10px] font-bold uppercase tracking-widest text-white/45">
          {review.productName}{review.location ? ` · ${review.location}` : ""}
        </p>
        {review.adminReply && (
          <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">Ozone reply</p>
            <p className="mt-1 whitespace-pre-line text-xs leading-5 text-white/70">{review.adminReply}</p>
          </div>
        )}
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-700 to-blue-900 text-xs font-black text-white">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">{review.customerName}</p>
              <p className="text-[11px] text-white/45">{formatDate(review.createdAt)}</p>
            </div>
          </div>
          {(review.customerPhone || review.customerEmail) && (
            <div className="flex min-w-0 flex-col gap-1 text-[10px] text-white/55 sm:items-end">
              {review.customerPhone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3 w-3 shrink-0" />
                  {review.customerPhone}
                </span>
              )}
              {review.customerEmail && (
                <span className="inline-flex max-w-full items-center gap-1.5">
                  <Mail className="h-3 w-3 shrink-0" />
                  <span className="truncate">{review.customerEmail}</span>
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function CustomerReviewForm({ products, onClose, onSubmitted }) {
  const [values, setValues] = useState(emptyForm);
  const [files, setFiles] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const objectUrls = useRef(new Set());

  useEffect(() => () => {
    objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const update = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  };

  const addImages = (event) => {
    const selected = Array.from(event.target.files || []);
    event.target.value = "";
    if (!selected.length) return;
    if (files.length + selected.length > 5) {
      setError("You can attach up to 5 images.");
      return;
    }
    if (selected.some((file) => !allowedImageTypes.has(file.type) || file.size > 5 * 1024 * 1024)) {
      setError("Images must be JPG, PNG, or WebP and no larger than 5 MB each.");
      return;
    }
    const additions = selected.map((file) => {
      const url = URL.createObjectURL(file);
      objectUrls.current.add(url);
      return { file, url };
    });
    setFiles((current) => [...current, ...additions]);
    setError("");
  };

  const removeImage = (index) => {
    const removed = files[index];
    if (removed) {
      URL.revokeObjectURL(removed.url);
      objectUrls.current.delete(removed.url);
    }
    setFiles((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    const body = new FormData();
    Object.entries(values).forEach(([key, value]) => body.append(key, String(value).trim()));
    files.forEach(({ file }) => body.append("images", file));
    try {
      const { data } = await api.post("/api/reviews", body, { auth: false });
      setSuccess(data?.message || "Your review has been submitted for moderation.");
      setValues(emptyForm);
      files.forEach(({ url }) => {
        URL.revokeObjectURL(url);
        objectUrls.current.delete(url);
      });
      setFiles([]);
      onSubmitted();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !saving) onClose();
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="public-review-title" className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <header className="flex items-center justify-between bg-gradient-to-r from-[#061844] to-[#0A5253] px-5 py-4 text-white sm:px-7">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-200">Customer feedback</p>
            <h2 id="public-review-title" className="mt-1 text-xl font-extrabold">Share your experience</h2>
          </div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close review form" className="rounded-xl bg-white/10 p-2 hover:bg-white/20 disabled:opacity-50"><X className="h-4 w-4" /></button>
        </header>
        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="space-y-4 overflow-y-auto p-5 sm:p-7">
            {success ? (
              <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm font-semibold text-emerald-800">{success}</div>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-bold text-slate-600">Your name *
                    <input required name="customerName" maxLength={150} value={values.customerName} onChange={update} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-500" />
                  </label>
                  <label className="text-xs font-bold text-slate-600">Email *
                    <input required type="email" name="customerEmail" maxLength={254} value={values.customerEmail} onChange={update} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-500" />
                  </label>
                  <label className="text-xs font-bold text-slate-600">Phone
                    <input type="tel" name="customerPhone" maxLength={32} value={values.customerPhone} onChange={update} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-500" />
                  </label>
                  <label className="flex items-start gap-2 text-xs font-medium leading-5 text-slate-600 sm:col-span-2">
                    <input
                      type="checkbox"
                      name="showContactDetails"
                      checked={values.showContactDetails}
                      onChange={(event) => setValues((current) => ({
                        ...current,
                        showContactDetails: event.target.checked,
                      }))}
                      className="mt-1 h-4 w-4 shrink-0 accent-emerald-600"
                    />
                    <span>I agree to display my full email address and phone number with my public review.</span>
                  </label>
                  <label className="text-xs font-bold text-slate-600">Location
                    <input name="location" maxLength={150} value={values.location} onChange={update} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-500" />
                  </label>
                  <label className="text-xs font-bold text-slate-600">Product *
                    <select required name="productId" value={values.productId} onChange={update} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-500">
                      <option value="">Select a product</option>
                      {products.map((product) => <option key={product.productId} value={product.productId}>{product.name}</option>)}
                    </select>
                  </label>
                  <div>
                    <span className="text-xs font-bold text-slate-600">Rating *</span>
                    <div className="mt-1 flex h-[42px] items-center gap-1" role="radiogroup" aria-label="Rating">
                      {[1, 2, 3, 4, 5].map((rating) => (
                        <button key={rating} type="button" role="radio" aria-checked={Number(values.rating) === rating} aria-label={`${rating} star${rating === 1 ? "" : "s"}`} onClick={() => setValues((current) => ({ ...current, rating }))} className="rounded p-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500">
                          <Star className={`h-6 w-6 ${rating <= Number(values.rating) ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <label className="block text-xs font-bold text-slate-600">Review title *
                  <input required name="title" maxLength={150} value={values.title} onChange={update} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-500" />
                </label>
                <label className="block text-xs font-bold text-slate-600">Your review *
                  <textarea required name="description" maxLength={5000} rows={4} value={values.description} onChange={update} className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-500" />
                </label>
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600">Images ({files.length}/5)</span>
                    <label className="cursor-pointer rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#081A59] hover:border-emerald-500">
                      <span className="inline-flex items-center gap-1.5"><ImagePlus className="h-3.5 w-3.5" /> Add Images</span>
                      <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={addImages} className="sr-only" />
                    </label>
                  </div>
                  {files.length > 0 && <div className="mt-2 grid grid-cols-5 gap-2">
                    {files.map(({ url }, index) => <div key={url} className="relative aspect-square overflow-hidden rounded-lg">
                      <img src={url} alt={`Selected review image ${index + 1}`} className="h-full w-full object-cover" />
                      <button type="button" onClick={() => removeImage(index)} aria-label={`Remove image ${index + 1}`} className="absolute right-1 top-1 rounded bg-black/70 p-1 text-white"><X className="h-3 w-3" /></button>
                    </div>)}
                  </div>}
                  <p className="mt-1 text-[11px] text-slate-400">JPG, PNG, or WebP · 5 MB max per image</p>
                </div>
                <p className="rounded-xl border border-sky-100 bg-sky-50 px-3 py-2.5 text-xs leading-5 text-sky-800">
                  Your review will be checked by our team before appearing publicly. A verified-purchase badge is only shown when backend purchase verification is available.
                </p>
              </>
            )}
            {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-700">{error}</p>}
          </div>
          <footer className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50 px-5 py-4 sm:px-7">
            <button type="button" onClick={onClose} disabled={saving} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600">Close</button>
            {!success && <button type="submit" disabled={saving || !products.length} className="rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] disabled:cursor-not-allowed disabled:opacity-60">{saving ? "Submitting..." : "Submit Review"}</button>}
          </footer>
        </form>
      </section>
    </div>
  );
}

export default function HomeReviews() {
  const [reviews, setReviews] = useState([]);
  const [featuredReviews, setFeaturedReviews] = useState([]);
  const [ratingSummary, setRatingSummary] = useState({ totalReviews: 0, averageRating: 0 });
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState("");
  const [productsError, setProductsError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [swiperInstance, setSwiperInstance] = useState(null);

  useEffect(() => {
    let active = true;
    api.get("/api/reviews", { auth: false })
      .then(({ data }) => {
        if (!Array.isArray(data?.reviews) || !Array.isArray(data?.featured) || !data?.ratingSummary) {
          throw new Error("The reviews response was invalid.");
        }
        if (!active) return;
        setReviews(data.reviews);
        setFeaturedReviews(data.featured);
        setRatingSummary(data.ratingSummary);
        setReviewsError("");
      })
      .catch((error) => {
        if (active) setReviewsError(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refresh]);

  useEffect(() => {
    let active = true;
    api.get("/api/reviews/products", { auth: false })
      .then(({ data }) => {
        if (!Array.isArray(data?.products)) throw new Error("The product list response was invalid.");
        if (active) setProducts(data.products);
      })
      .catch((error) => {
        if (active) setProductsError(error.message);
      });
    return () => {
      active = false;
    };
  }, []);

  const average = Number(ratingSummary.averageRating || 0);
  const total = Number(ratingSummary.totalReviews || 0);

  return (
    <section className="relative overflow-hidden py-20" style={{ background: "linear-gradient(135deg, #081A59 0%, #0c5940 100%)" }}>
      <div className="pointer-events-none absolute inset-0 opacity-5" style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "36px 36px" }} />
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-white/5 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-white/5 blur-3xl" />
      <div className="container relative z-10 mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-12 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2">
              <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
              <span className="text-xs font-black uppercase tracking-widest text-white/70">Customer Reviews</span>
            </div>
            <h2 className="text-4xl font-black leading-tight text-white sm:text-5xl">
              What our <span className="bg-gradient-to-r from-emerald-300 to-[#38B6FF] bg-clip-text text-transparent">customers say</span>
            </h2>
            <p className="mt-3 max-w-lg text-sm text-white/55">Feedback shared by customers who trust Ozone for their home and project needs.</p>
          </div>
          <div className="flex shrink-0 flex-col items-center gap-1 rounded-2xl border border-white/15 bg-white/10 px-8 py-5 backdrop-blur-md">
            <span className="text-5xl font-black text-white">{average.toFixed(1)}</span>
            <StarRating rating={Math.round(average)} />
            <span className="mt-1 text-xs font-semibold text-white/55">Based on {total} approved {total === 1 ? "review" : "reviews"}</span>
          </div>
        </div>

        {reviewsError && <p role="alert" className="mb-6 rounded-xl border border-rose-200/20 bg-rose-950/20 px-4 py-3 text-sm text-rose-100">Customer reviews are temporarily unavailable: {reviewsError}</p>}
        {loading && <div className="py-12 text-center text-sm font-semibold text-white/70">Loading customer reviews...</div>}
        {!loading && !reviewsError && featuredReviews.length > 0 && (
          <div className="mb-10">
            <h3 className="mb-4 text-lg font-extrabold text-white">Featured reviews</h3>
            <Swiper
              modules={[Autoplay]}
              spaceBetween={30}
              loop={featuredReviews.length >= 4}
              autoplay={featuredReviews.length > 1 ? {
                delay: 3500,
                disableOnInteraction: false,
                pauseOnMouseEnter: true,
              } : false}
              breakpoints={{
                0: { slidesPerView: 1 },
                640: { slidesPerView: 1.2 },
                768: { slidesPerView: 2 },
                1024: { slidesPerView: 3 },
              }}
              className="pb-12"
            >
              {featuredReviews.map((review) => (
                <SwiperSlide key={review.reviewId} className="h-auto">
                  <ReviewCard review={review} featured />
                </SwiperSlide>
              ))}
            </Swiper>
          </div>
        )}
        {!loading && !reviewsError && reviews.length > 0 && (
          <div className="relative">
            {featuredReviews.length > 0 && <h3 className="mb-4 text-lg font-extrabold text-white">More customer reviews</h3>}
            <Swiper
              modules={[Autoplay, Pagination]}
              spaceBetween={20}
              loop={reviews.length > 3}
              autoplay={reviews.length > 1 ? { delay: 4500, disableOnInteraction: false } : false}
              onSwiper={setSwiperInstance}
              pagination={{ clickable: true, dynamicBullets: true }}
              breakpoints={{ 320: { slidesPerView: 1 }, 640: { slidesPerView: 2 }, 1024: { slidesPerView: 3 } }}
              className="pb-12"
            >
              {reviews.map((review) => <SwiperSlide key={review.reviewId}><ReviewCard review={review} /></SwiperSlide>)}
            </Swiper>
            <button type="button" onClick={() => swiperInstance?.slidePrev()} aria-label="Previous reviews" className="absolute -left-4 top-1/2 z-10 hidden h-11 w-11 -translate-y-8 items-center justify-center rounded-full border border-white/20 bg-white/15 text-white backdrop-blur-md transition hover:bg-white/30 lg:flex"><ChevronLeft size={20} /></button>
            <button type="button" onClick={() => swiperInstance?.slideNext()} aria-label="Next reviews" className="absolute -right-4 top-1/2 z-10 hidden h-11 w-11 -translate-y-8 items-center justify-center rounded-full border border-white/20 bg-white/15 text-white backdrop-blur-md transition hover:bg-white/30 lg:flex"><ChevronRight size={20} /></button>
          </div>
        )}
        {!loading && !reviewsError && total === 0 && (
          <div className="rounded-2xl border border-white/10 bg-white/5 px-6 py-10 text-center">
            <MessageSquareText className="mx-auto h-8 w-8 text-white/50" />
            <p className="mt-3 text-sm font-semibold text-white/75">There are no approved reviews yet. Be the first to share your experience.</p>
          </div>
        )}
        {!loading && !reviewsError && (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              { value: total.toLocaleString(), label: "Approved Reviews" },
              { value: `${average.toFixed(1)}★`, label: "Average Rating" },
              { value: "Moderated", label: "Customer Feedback" },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-white/10 bg-white/5 px-3 py-4 text-center backdrop-blur-sm">
                <div className="text-2xl font-black text-white">{item.value}</div>
                <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-white/50">{item.label}</div>
              </div>
            ))}
          </div>
        )}
        <div className="mt-8 flex flex-col items-center justify-center gap-3 text-center">
          {productsError && <p role="alert" className="text-xs text-rose-100">Review submissions are unavailable: {productsError}</p>}
          <button type="button" onClick={() => setFormOpen(true)} disabled={!products.length} className="inline-flex items-center gap-2 rounded-xl bg-[#08C98B] px-5 py-3 text-sm font-bold text-[#04241C] shadow-lg transition hover:-translate-y-0.5 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60">
            <BadgeCheck className="h-4 w-4" /> Write a Review
          </button>
        </div>
      </div>
      {formOpen && <CustomerReviewForm products={products} onClose={() => setFormOpen(false)} onSubmitted={() => setRefresh((value) => value + 1)} />}
      <style>{`
        .swiper-pagination-bullet { background: rgba(255,255,255,0.4); }
        .swiper-pagination-bullet-active { background: #06C167; }
      `}</style>
    </section>
  );
}
