import { useEffect, useRef, useState } from "react";
import { ChevronDown, ImagePlus, Sparkles, Star, X } from "lucide-react";
import { getBackendAssetUrl } from "../../api";

const imageTypes = ["image/jpeg", "image/png", "image/webp"];

function ReviewForm({ review, products, saving, onClose, onSave }) {
  const [customerName, setCustomerName] = useState(review?.customerName || "");
  const [customerEmail, setCustomerEmail] = useState(review?.customerEmail || "");
  const [customerPhone, setCustomerPhone] = useState(review?.customerPhone || "");
  const [location, setLocation] = useState(review?.location || "");
  const [productId, setProductId] = useState(review?.productId || "");
  const [rating, setRating] = useState(review?.rating || 5);
  const [title, setTitle] = useState(review?.title || "");
  const [description, setDescription] = useState(review?.description || "");
  const [status, setStatus] = useState(review?.status || "Pending");
  const [isFeatured, setIsFeatured] = useState(Boolean(review?.isFeatured));
  const [adminReply, setAdminReply] = useState(review?.adminReply || "");
  const [images, setImages] = useState(
    (review?.images || []).map((url) => ({ kind: "existing", url })),
  );
  const [validationError, setValidationError] = useState("");
  const objectUrls = useRef(new Set());

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const urlsToRevoke = objectUrls.current;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      urlsToRevoke.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const handleImageChange = (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;
    if (images.length + files.length > 5) {
      setValidationError("A review can include up to 5 images.");
      return;
    }
    if (files.some((file) => !imageTypes.includes(file.type) || file.size > 5 * 1024 * 1024)) {
      setValidationError("Each image must be JPG, PNG, or WebP and no larger than 5 MB.");
      return;
    }

    const newImages = files.map((file) => {
      const url = URL.createObjectURL(file);
      objectUrls.current.add(url);
      return { kind: "new", file, url };
    });
    setImages((current) => [...current, ...newImages]);
    setValidationError("");
  };

  const removeImage = (index) => {
    const image = images[index];
    if (image?.kind === "new") {
      URL.revokeObjectURL(image.url);
      objectUrls.current.delete(image.url);
    }
    setImages((current) => current.filter((_, currentIndex) => currentIndex !== index));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!productId) {
      setValidationError("Select a product.");
      return;
    }

    const formData = new FormData();
    const values = {
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim(),
      customerPhone: customerPhone.trim(),
      location: location.trim(),
      productId,
      rating: String(rating),
      title: title.trim(),
      description: description.trim(),
      status,
      isFeatured: String(isFeatured),
      adminReply: adminReply.trim(),
      keepImages: JSON.stringify(
        images.filter((image) => image.kind === "existing").map((image) => image.url),
      ),
    };
    Object.entries(values).forEach(([key, value]) => formData.append(key, value));
    images
      .filter((image) => image.kind === "new")
      .forEach((image) => formData.append("images", image.file));

    setValidationError("");
    onSave(formData);
  };

  const productOptions = products.filter(
    (product) => product.isActive || product.productId === productId,
  );

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-form-title"
        className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:px-7">
          <div>
            <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-300">
              <Sparkles className="h-3 w-3" />
              Reviews &amp; Ratings
            </p>
            <h2 id="review-form-title" className="mt-1 text-lg font-extrabold sm:text-xl">
              {review ? "Edit Review" : "Add Review"}
            </h2>
            <p className="mt-0.5 font-mono text-[11px] text-blue-100/75">
              {review?.reviewId || "ID generated automatically"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close review form"
            className="rounded-xl border border-white/15 bg-white/10 p-2 text-white/85 transition hover:bg-white/20 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="space-y-5 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Customer Name <span className="text-rose-500">*</span>
                </span>
                <input
                  required
                  maxLength={150}
                  placeholder="Enter customer name"
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#08C98B] focus:bg-white"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Customer Email <span className="text-rose-500">*</span>
                </span>
                <input
                  required
                  type="email"
                  maxLength={254}
                  placeholder="customer@example.com"
                  value={customerEmail}
                  onChange={(event) => setCustomerEmail(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#08C98B] focus:bg-white"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Customer Phone
                </span>
                <input
                  type="tel"
                  maxLength={32}
                  placeholder="+91 98765 43210"
                  value={customerPhone}
                  onChange={(event) => setCustomerPhone(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#08C98B] focus:bg-white"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Location
                </span>
                <input
                  maxLength={150}
                  placeholder="City, State"
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#08C98B] focus:bg-white"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Product <span className="text-rose-500">*</span>
                </span>
                <div className="relative">
                  <select
                    required
                    value={productId}
                    onChange={(event) => setProductId(event.target.value)}
                    className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pl-3.5 pr-9 text-sm font-medium outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                  >
                    <option value="">Select a product</option>
                    {productOptions.map((product) => (
                      <option key={product.productId} value={product.productId}>
                        {product.name}{product.isActive ? "" : " (Inactive)"}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                </div>
              </label>
              <div>
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Rating <span className="text-rose-500">*</span>
                </span>
                <div className="flex h-[42px] items-center gap-1" role="radiogroup" aria-label="Rating">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={rating === value}
                      aria-label={`${value} star${value === 1 ? "" : "s"}`}
                      onClick={() => setRating(value)}
                      className="rounded-md p-1 transition hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#08C98B]"
                    >
                      <Star className={`h-6 w-6 ${value <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />
                    </button>
                  ))}
                  <span className="ml-1 text-xs font-bold text-slate-500">{rating}/5</span>
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Review Title <span className="text-rose-500">*</span>
                </span>
                <input
                  required
                  maxLength={150}
                  placeholder="Summarize the customer's experience"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#08C98B] focus:bg-white"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Review Status
                </span>
                <div className="relative">
                  <select
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                    className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pl-3.5 pr-9 text-sm font-medium outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                </div>
              </label>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Review Description <span className="text-rose-500">*</span>
              </span>
              <textarea
                required
                maxLength={5000}
                rows={4}
                placeholder="Write the customer's feedback here..."
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#08C98B] focus:bg-white"
              />
            </label>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Review Images ({images.length}/5)
                </span>
                <label className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#081A59] hover:border-[#08C98B]">
                  <span className="inline-flex items-center gap-1.5">
                    <ImagePlus className="h-3.5 w-3.5" />
                    Add Images
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handleImageChange}
                    className="sr-only"
                  />
                </label>
              </div>
              {images.length > 0 && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {images.map((image, index) => (
                    <div key={`${image.kind}-${image.url}`} className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200">
                      <img
                        src={image.kind === "existing" ? getBackendAssetUrl(image.url) : image.url}
                        alt={`Review upload ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        aria-label={`Remove review image ${index + 1}`}
                        className="absolute right-1 top-1 rounded-lg bg-slate-950/70 p-1.5 text-white hover:bg-rose-600"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <p className="mt-1.5 text-[11px] text-slate-400">JPG, PNG, or WebP · 5 MB max per image</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(event) => setIsFeatured(event.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-amber-500"
                />
                <span>
                  <span className="block text-xs font-bold text-amber-900">Featured Review</span>
                  <span className="mt-0.5 block text-[11px] text-amber-800/70">Highlight this review on the website.</span>
                </span>
              </label>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-xs font-bold text-slate-700">Verified Purchase</p>
                <p className={`mt-1 text-xs font-bold ${review?.isVerifiedPurchase ? "text-emerald-700" : "text-slate-500"}`}>
                  {review?.isVerifiedPurchase ? "Verified by backend" : "Unverified"}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  This status cannot be set manually.
                </p>
              </div>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Admin Reply
              </span>
              <textarea
                maxLength={3000}
                rows={3}
                value={adminReply}
                onChange={(event) => setAdminReply(event.target.value)}
                placeholder="Reply to the customer (optional)"
                className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#08C98B] focus:bg-white"
              />
            </label>

            {validationError && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                {validationError}
              </p>
            )}
          </div>

          <footer className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50/80 px-5 py-4 sm:px-7">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !products.length}
              className="rounded-xl bg-gradient-to-r from-[#081A59] to-[#0B3B8C] px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-wait disabled:opacity-60"
            >
              {saving ? "Saving..." : review ? "Save Changes" : "Add Review"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default ReviewForm;
