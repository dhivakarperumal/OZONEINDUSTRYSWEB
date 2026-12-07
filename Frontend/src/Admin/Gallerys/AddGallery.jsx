import { useEffect, useRef, useState } from "react";
import { ImagePlus, Sparkles, Star, Upload, X } from "lucide-react";
import { getBackendAssetUrl } from "../../api";

const categories = [
  "Mosquito Nets",
  "Mosquito Doors",
  "Window Blinds",
  "UPVC Systems",
];

const spanOptions = [
  { value: "default", label: "Standard" },
  { value: "wide", label: "Wide (2×1)" },
  { value: "tall", label: "Tall (1×2)" },
  { value: "large", label: "Large (2×2)" },
];

function AddGallery({ gallery, saving, onClose, onSave }) {
  const [title, setTitle] = useState(gallery?.title || "");
  const [category, setCategory] = useState(gallery?.category || categories[0]);
  const [featured, setFeatured] = useState(Boolean(gallery?.featured));
  const [span, setSpan] = useState(gallery?.span || "default");
  const [status, setStatus] = useState(gallery?.status || "Active");
  const [imageFile, setImageFile] = useState(null);
  const previewObjectUrl = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(
    gallery?.image ? getBackendAssetUrl(gallery.image) : "",
  );
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    return () => {
      if (previewObjectUrl.current) {
        URL.revokeObjectURL(previewObjectUrl.current);
      }
    };
  }, []);

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setValidationError("Choose a JPG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setValidationError("Image must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }
    if (previewObjectUrl.current) {
      URL.revokeObjectURL(previewObjectUrl.current);
    }
    previewObjectUrl.current = URL.createObjectURL(file);
    setPreviewUrl(previewObjectUrl.current);
    setValidationError("");
    setImageFile(file);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const cleanTitle = title.trim();
    const cleanCategory = category.trim();

    if (!cleanTitle || cleanTitle.length > 150) {
      setValidationError("Title is required and must be at most 150 characters.");
      return;
    }
    if (!cleanCategory || cleanCategory.length > 100) {
      setValidationError("Category is required and must be at most 100 characters.");
      return;
    }
    if (!gallery && !imageFile) {
      setValidationError("Choose an image for this gallery entry.");
      return;
    }

    const formData = new FormData();
    formData.append("title", cleanTitle);
    formData.append("category", cleanCategory);
    formData.append("featured", featured ? "Yes" : "No");
    formData.append("span", span);
    formData.append("status", status);
    if (imageFile) formData.append("image", imageFile);
    setValidationError("");
    onSave(formData);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="gallery-form-title"
        className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:px-7 sm:py-5">
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 backdrop-blur-md">
              <ImagePlus className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-300">
                <Sparkles className="h-3 w-3" />
                Gallery Management
              </p>
              <h2 id="gallery-form-title" className="mt-0.5 truncate text-lg font-extrabold sm:text-xl">
                {gallery ? "Edit Gallery Image" : "Add Gallery Image"}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close gallery form"
            className="shrink-0 rounded-xl border border-white/15 bg-white/10 p-2 text-white/80 transition hover:bg-white/20 hover:text-white disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="space-y-5 overflow-y-auto px-5 py-5 sm:px-7">
            {/* Gallery ID + Segmented Status Toggle */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Gallery ID
                </label>
                <input
                  type="text"
                  readOnly
                  value={gallery?.galleryId || "Generated automatically"}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs font-bold text-slate-500 outline-none"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Status
                </span>
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1">
                  {["Active", "Inactive"].map((option) => {
                    const selected = status === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setStatus(option)}
                        className={`rounded-lg py-1.5 text-xs font-bold transition ${
                          selected
                            ? option === "Active"
                              ? "bg-[#08C98B] text-[#04241C] shadow-xs"
                              : "bg-slate-700 text-white shadow-xs"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Image Upload Dropzone */}
            <div>
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Project Photo
              </span>
              <label className="grid cursor-pointer grid-cols-1 overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 transition hover:border-[#08C98B] hover:bg-emerald-50/40 sm:grid-cols-[190px_1fr]">
                <span className="relative flex h-36 items-center justify-center overflow-hidden bg-slate-100 sm:h-32">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Selected gallery preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ImagePlus className="h-9 w-9 text-slate-300" />
                  )}
                  {imageFile && (
                    <span className="absolute bottom-2 right-2 rounded-md bg-[#08C98B] px-2 py-0.5 text-[10px] font-bold text-[#04241C]">
                      New Upload
                    </span>
                  )}
                </span>
                <span className="flex flex-col justify-center gap-1 p-4 text-center sm:text-left">
                  <span className="inline-flex items-center justify-center gap-2 text-sm font-bold text-[#081A59] sm:justify-start">
                    <Upload className="h-4 w-4 text-[#059669]" />
                    {imageFile ? "Choose a different image" : gallery ? "Replace image" : "Click to upload image"}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    Supports JPG, PNG, or WebP · Max 5 MB
                  </span>
                  <span className="truncate text-[11px] text-slate-400">
                    {imageFile?.name || "Live preview shown on the left"}
                  </span>
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  className="sr-only"
                />
              </label>
            </div>

            {/* Title & Category */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="gallery-title-input"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
                >
                  Title
                </label>
                <input
                  id="gallery-title-input"
                  required
                  maxLength={150}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. Pleated Mosquito Mesh Door"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                />
              </div>

              <div>
                <label
                  htmlFor="gallery-category-input"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
                >
                  Category
                </label>
                <input
                  id="gallery-category-input"
                  required
                  maxLength={100}
                  list="gallery-category-options"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  placeholder="Choose or enter category"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                />
                <datalist id="gallery-category-options">
                  {categories.map((option) => (
                    <option key={option} value={option} />
                  ))}
                </datalist>
              </div>
            </div>

            {/* Quick Category Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-bold text-slate-400">Quick select:</span>
              {categories.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setCategory(option)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                    category === option
                      ? "bg-[#081A59] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>

            {/* Span Pill Picker & Featured Toggle */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Grid Span
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {spanOptions.map((option) => {
                    const selected = span === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setSpan(option.value)}
                        className={`rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                          selected
                            ? "border-[#081A59] bg-[#081A59] text-white shadow-xs"
                            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Spotlight Status
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={featured}
                  onClick={() => setFeatured((current) => !current)}
                  className={`flex h-[82px] w-full items-center justify-between rounded-2xl border px-4 transition ${
                    featured
                      ? "border-amber-300 bg-amber-50 text-amber-900"
                      : "border-slate-200 bg-slate-50/70 text-slate-600 hover:bg-slate-100/70"
                  }`}
                >
                  <div className="text-left">
                    <p className="inline-flex items-center gap-1.5 text-xs font-extrabold">
                      <Star className={`h-3.5 w-3.5 ${featured ? "fill-amber-500 text-amber-500" : "text-slate-400"}`} />
                      {featured ? "Featured Highlight" : "Standard Listing"}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium opacity-75">
                      {featured ? "Shown with star badge" : "Toggle to spotlight"}
                    </p>
                  </div>
                  <span className={`relative h-5 w-9 shrink-0 rounded-full transition ${featured ? "bg-amber-500" : "bg-slate-300"}`}>
                    <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${featured ? "left-[18px]" : "left-0.5"}`} />
                  </span>
                </button>
              </div>
            </div>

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
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-gradient-to-r from-[#081A59] to-[#0B3B8C] px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-wait disabled:opacity-60"
            >
              {saving ? "Saving..." : gallery ? "Save Changes" : "Add Image"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default AddGallery;
