import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  FileText,
  ImagePlus,
  Layers,
  ListChecks,
  Package,
  Palette,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { getBackendAssetUrl } from "../../api";

const formTabs = [
  { id: "basic", label: "Basic Info", icon: FileText },
  { id: "details", label: "Features & Specs", icon: ListChecks },
  { id: "uses", label: "Uses & Colors", icon: Palette },
  { id: "images", label: "Images & Badge", icon: ImagePlus },
];

const imageTypes = ["image/jpeg", "image/png", "image/webp"];

const colorOptions = [
  { name: "White", hex: "#FFFFFF", border: "#CBD5E1" },
  { name: "Black", hex: "#0F172A", border: "#0F172A" },
  { name: "Brown", hex: "#6B4423", border: "#6B4423" },
  { name: "Grey", hex: "#64748B", border: "#64748B" },
  { name: "Silver", hex: "#CBD5E1", border: "#94A3B8" },
  { name: "Beige", hex: "#E6D5B8", border: "#CBB592" },
  { name: "Walnut", hex: "#5C3A21", border: "#5C3A21" },
  { name: "Ivory", hex: "#FFFFF0", border: "#CBD5E1" },
  { name: "Charcoal", hex: "#334155", border: "#334155" },
  { name: "Custom", hex: "linear-gradient(135deg,#08C98B,#38B6FF)", border: "#08C98B" },
];

const badgeColorOptions = [
  { label: "Green", value: "bg-green-700", color: "#15803D" },
  { label: "Blue", value: "bg-blue-700", color: "#1D4ED8" },
  { label: "Amber", value: "bg-amber-500", color: "#F59E0B" },
  { label: "Purple", value: "bg-purple-700", color: "#7E22CE" },
  { label: "Cyan", value: "bg-cyan-700", color: "#0E7490" },
  { label: "Slate", value: "bg-slate-700", color: "#334155" },
  { label: "Indigo", value: "bg-indigo-700", color: "#4338CA" },
  { label: "Emerald", value: "bg-emerald-700", color: "#047857" },
  { label: "Violet", value: "bg-violet-700", color: "#6D28D9" },
  { label: "Pink", value: "bg-pink-700", color: "#BE185D" },
  { label: "Sky", value: "bg-sky-700", color: "#0369A1" },
];

const badgeNames = [
  "Best Seller",
  "New Arrival",
  "Popular",
  "Premium",
  "Top Rated",
  "Luxury",
];

function createSlug(value) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);
}

function CategorySelector({ value, onChange, categories }) {
  return (
    <div>
      <label
        htmlFor="product-category-input"
        className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
      >
        Category <span className="text-rose-500">*</span>
      </label>
      <input
        id="product-category-input"
        required
        maxLength={100}
        list="admin-product-categories"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Choose or enter a category"
        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
      />
      <datalist id="admin-product-categories">
        {categories.map((category) => (
          <option key={category} value={category} />
        ))}
      </datalist>

      {categories.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-bold text-slate-400">Quick select:</span>
          {categories.slice(0, 6).map((category) => {
            const active = value === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => onChange(category)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                  active
                    ? "bg-[#081A59] text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TextListEditor({ label, values, onChange, placeholder, maxItems = 50 }) {
  const updateValue = (index, value) => {
    onChange(values.map((item, current) => (current === index ? value : item)));
  };

  return (
    <div>
      <div className="mb-2.5 flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
          {label} <span className="font-semibold text-slate-400">({values.filter((v) => v.trim()).length})</span>
        </p>
        <button
          type="button"
          onClick={() => onChange([...values, ""])}
          disabled={values.length >= maxItems}
          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>
      <div className="space-y-2">
        {values.map((value, index) => (
          <div key={`${label}-${index}`} className="flex items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[11px] font-bold text-slate-500 tabular-nums">
              {index + 1}
            </span>
            <input
              maxLength={250}
              value={value}
              onChange={(event) => updateValue(index, event.target.value)}
              placeholder={`${placeholder} ${index + 1}`}
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
            />
            <button
              type="button"
              onClick={() => onChange(values.filter((_, current) => current !== index))}
              aria-label={`Remove ${label} ${index + 1}`}
              className="rounded-xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        {values.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-3 py-4 text-center text-xs text-slate-400">
            No entries yet. Click &ldquo;Add&rdquo; above to include one.
          </p>
        )}
      </div>
    </div>
  );
}

function ImageCollection({ label, entries, onAdd, onRemove, inputId, limit = 10 }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
          {label}{" "}
          <span className="normal-case tracking-normal text-slate-400">
            ({entries.length}/{limit})
          </span>
        </p>
        <label
          htmlFor={inputId}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
        >
          <Plus className="h-3.5 w-3.5" />
          Add images
        </label>
        <input
          id={inputId}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={onAdd}
          className="sr-only"
        />
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {entries.map((entry, index) => (
          <div
            key={`${inputId}-${entry.url}-${index}`}
            className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
          >
            <img
              src={entry.type === "existing" ? getBackendAssetUrl(entry.url) : entry.url}
              alt={`${label} preview ${index + 1}`}
              className="h-full w-full object-cover"
            />
            <span className="absolute bottom-1.5 left-1.5 rounded-md bg-slate-950/65 px-1.5 py-0.5 text-[9px] font-bold text-white backdrop-blur-xs">
              {entry.type === "existing" ? "Saved" : "New"}
            </span>
            <button
              type="button"
              onClick={() => onRemove(index)}
              aria-label={`Remove ${label} image ${index + 1}`}
              className="absolute right-1.5 top-1.5 rounded-lg bg-slate-950/65 p-1.5 text-white opacity-100 transition hover:bg-rose-600 sm:opacity-0 sm:group-hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        {entries.length === 0 && (
          <div className="col-span-full flex min-h-20 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white text-xs text-slate-400">
            No images added yet.
          </div>
        )}
      </div>
    </div>
  );
}

function AddProduct({ product, categories, saving, onClose, onSave }) {
  const [activeTab, setActiveTab] = useState("basic");
  const [name, setName] = useState(product?.name || "");
  const [slug, setSlug] = useState(product?.slug || "");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [category, setCategory] = useState(product?.category || "");
  const [shortDescription, setShortDescription] = useState(product?.shortDescription || "");
  const [description, setDescription] = useState(product?.description || "");
  const [features, setFeatures] = useState(product?.features || [""]);
  const [specifications, setSpecifications] = useState(
    Object.entries(product?.specification || {}).map(([key, value]) => ({
      key,
      value: String(value),
    })),
  );
  const [applications, setApplications] = useState(product?.applications || [""]);
  const [advantages, setAdvantages] = useState(product?.advantages || [""]);
  const [availableColors, setAvailableColors] = useState(product?.availableColors || []);
  const [customColor, setCustomColor] = useState("");
  const [sizes, setSizes] = useState(product?.sizes || "");
  const [warranty, setWarranty] = useState(product?.warranty || "");
  const [badge, setBadge] = useState(product?.badge || "");
  const [badgeColor, setBadgeColor] = useState(product?.badgeColor || "bg-green-700");
  const [status, setStatus] = useState(product?.status || "Active");
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(
    product?.coverImage ? getBackendAssetUrl(product.coverImage) : "",
  );
  const [galleryEntries, setGalleryEntries] = useState(
    (product?.gallery || []).map((url) => ({ type: "existing", url })),
  );
  const [additionalEntries, setAdditionalEntries] = useState(
    (product?.additionalImages || []).map((url) => ({ type: "existing", url })),
  );
  const [validationError, setValidationError] = useState("");
  const objectUrls = useRef(new Set());

  useEffect(() => () => {
    objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const createObjectUrl = (file) => {
    const url = URL.createObjectURL(file);
    objectUrls.current.add(url);
    return url;
  };

  const revokeEntry = (entry) => {
    if (entry.type === "new") {
      URL.revokeObjectURL(entry.url);
      objectUrls.current.delete(entry.url);
    }
  };

  const handleCoverChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!imageTypes.includes(file.type) || file.size > 5 * 1024 * 1024) {
      setValidationError("Cover image must be a JPG, PNG, or WebP file no larger than 5 MB.");
      event.target.value = "";
      return;
    }
    if (coverPreview && coverFile) {
      URL.revokeObjectURL(coverPreview);
      objectUrls.current.delete(coverPreview);
    }
    setCoverFile(file);
    setCoverPreview(createObjectUrl(file));
    setValidationError("");
    event.target.value = "";
  };

  const handleImageCollection = (event, entries, setEntries) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;
    if (entries.length + files.length > 10) {
      setValidationError("Use no more than 10 gallery images and 10 additional images.");
      return;
    }
    const invalid = files.find(
      (file) => !imageTypes.includes(file.type) || file.size > 5 * 1024 * 1024,
    );
    if (invalid) {
      setValidationError("Every product image must be JPG, PNG, or WebP and no larger than 5 MB.");
      return;
    }
    const newEntries = [];
    for (const file of files) {
      const url = URL.createObjectURL(file);
      objectUrls.current.add(url);
      newEntries.push({ type: "new", file, url });
    }
    setEntries([...entries, ...newEntries]);
    setValidationError("");
  };

  const removeEntry = (entries, setEntries, index) => {
    const entry = entries[index];
    if (entry) revokeEntry(entry);
    setEntries(entries.filter((_, current) => current !== index));
  };

  const addColor = () => {
    const value = customColor.trim();
    if (!value) return;
    if (value.length > 80) {
      setValidationError("A color name must be at most 80 characters.");
      return;
    }
    setAvailableColors((current) => (current.includes(value) ? current : [...current, value]));
    setCustomColor("");
  };

  const validate = () => {
    if (!name.trim() || name.trim().length > 150) {
      return { tab: "basic", message: "Product name is required and must be at most 150 characters." };
    }
    if (!slug.trim() || slug.trim().length > 180 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.trim())) {
      return { tab: "basic", message: "Use a lowercase URL slug containing letters, numbers, and hyphens." };
    }
    if (!category.trim() || category.trim().length > 100) {
      return { tab: "basic", message: "Choose or enter a category up to 100 characters." };
    }
    if (!shortDescription.trim() || shortDescription.trim().length > 500) {
      return { tab: "basic", message: "Short description is required and must be at most 500 characters." };
    }
    if (!description.trim() || description.trim().length > 10000) {
      return { tab: "basic", message: "Full description is required and must be at most 10000 characters." };
    }
    const filledSpecs = specifications.filter((item) => item.key.trim() || item.value.trim());
    if (filledSpecs.some((item) => !item.key.trim() || !item.value.trim())) {
      return { tab: "details", message: "Complete or remove each specification row." };
    }
    const specKeys = filledSpecs.map((item) => item.key.trim().toLowerCase());
    if (new Set(specKeys).size !== specKeys.length) {
      return { tab: "details", message: "Specification names must be unique." };
    }
    if (!coverFile && !product?.coverImage) {
      return { tab: "images", message: "A cover image is required." };
    }
    if (galleryEntries.length > 10 || additionalEntries.length > 10) {
      return { tab: "images", message: "Use no more than 10 gallery and 10 additional images." };
    }
    return null;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const error = validate();
    if (error) {
      setActiveTab(error.tab);
      setValidationError(error.message);
      return;
    }

    const specification = Object.fromEntries(
      specifications
        .filter((item) => item.key.trim() && item.value.trim())
        .map((item) => [item.key.trim(), item.value.trim()]),
    );
    const formData = new FormData();
    const values = {
      name: name.trim(),
      slug: slug.trim(),
      category: category.trim(),
      shortDescription: shortDescription.trim(),
      description: description.trim(),
      features: features.map((item) => item.trim()).filter(Boolean),
      specification,
      applications: applications.map((item) => item.trim()).filter(Boolean),
      advantages: advantages.map((item) => item.trim()).filter(Boolean),
      availableColors,
      sizes: sizes.trim(),
      warranty: warranty.trim(),
      badge: badge.trim(),
      badgeColor,
      status,
      keepGalleryImages: galleryEntries
        .filter((entry) => entry.type === "existing")
        .map((entry) => entry.url),
      keepAdditionalImages: additionalEntries
        .filter((entry) => entry.type === "existing")
        .map((entry) => entry.url),
    };
    Object.entries(values).forEach(([key, value]) => {
      formData.append(key, typeof value === "string" ? value : JSON.stringify(value));
    });
    if (coverFile) formData.append("coverImage", coverFile);
    galleryEntries
      .filter((entry) => entry.type === "new")
      .forEach((entry) => formData.append("galleryImages", entry.file));
    additionalEntries
      .filter((entry) => entry.type === "new")
      .forEach((entry) => formData.append("additionalImages", entry.file));

    setValidationError("");
    onSave(formData);
  };

  const updateSpecification = (index, field, value) => {
    setSpecifications((current) =>
      current.map((item, currentIndex) =>
        currentIndex === index ? { ...item, [field]: value } : item,
      ),
    );
  };

  const toggleColor = (color) => {
    setAvailableColors((current) =>
      current.includes(color)
        ? current.filter((value) => value !== color)
        : [...current, color],
    );
  };

  const activeTabIndex = formTabs.findIndex((tab) => tab.id === activeTab);
  const basicComplete = Boolean(
    name.trim() && slug.trim() && category.trim() && shortDescription.trim() && description.trim(),
  );
  const detailsComplete = features.some((f) => f.trim()) || specifications.length > 0;
  const usesComplete =
    applications.some((a) => a.trim()) || availableColors.length > 0 || Boolean(warranty.trim());
  const imagesComplete = Boolean(coverPreview);

  const tabDoneMap = {
    basic: basicComplete,
    details: detailsComplete,
    uses: usesComplete,
    images: imagesComplete,
  };

  const completedSteps = [basicComplete, detailsComplete, usesComplete, imagesComplete].filter(
    Boolean,
  ).length;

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
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold text-blue-100 transition hover:bg-white/20 hover:text-white disabled:opacity-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Products
            </button>

            <div className="mt-3 flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-200">
                <Sparkles className="h-3.5 w-3.5" />
                {product ? `Editing ${product.productId}` : "New Catalog Product"}
              </span>
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-sky-100">
                {completedSteps}/4 sections ready
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {product ? "Edit Product Details" : "Create New Product"}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-blue-100/80">
              Configure product specifications, features, applications, color options, and showcase images.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="admin-product-form"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] shadow-lg shadow-emerald-950/25 transition hover:-translate-y-0.5 hover:bg-[#34D399] disabled:cursor-wait disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? "Saving..." : product ? "Save Changes" : "Create Product"}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Step Tabs */}
      <nav
        aria-label="Product form sections"
        className="grid grid-cols-2 gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:grid-cols-4"
      >
        {formTabs.map((tab, index) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          const done = tabDoneMap[tab.id];
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left transition ${
                active
                  ? "bg-gradient-to-r from-[#081A59] to-[#0B3B8C] text-white shadow-md"
                  : "bg-slate-50/70 text-slate-600 hover:bg-slate-100 hover:text-[#081A59]"
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                    active
                      ? "bg-[#08C98B] text-[#04241C]"
                      : done
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-white text-slate-500 shadow-2xs"
                  }`}
                >
                  {done && !active ? <Check className="h-3.5 w-3.5" /> : index + 1}
                </span>
                <span className="truncate text-xs font-bold sm:text-sm">{tab.label}</span>
              </div>
              <Icon className={`hidden h-4 w-4 shrink-0 sm:block ${active ? "text-emerald-300" : "text-slate-400"}`} />
            </button>
          );
        })}
      </nav>

      {/* Workspace Grid: Form (8 cols) + Live Preview (4 cols) */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <form
          id="admin-product-form"
          noValidate
          onSubmit={handleSubmit}
          className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.03)] xl:col-span-8"
        >
          <div className="p-5 sm:p-7">
            {/* TAB 1: Basic Info */}
            {activeTab === "basic" && (
              <div className="space-y-5">
                <div className="border-b border-slate-100 pb-4">
                  <h2 className="text-lg font-extrabold text-[#081A59]">Basic Information</h2>
                  <p className="mt-0.5 text-xs font-medium text-slate-500">
                    Core product identity, category placement, and descriptions.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                      Product ID
                    </label>
                    <input
                      readOnly
                      value={product?.productId || "Generated automatically"}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs font-bold text-slate-500 outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="product-status-select"
                      className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
                    >
                      Status
                    </label>
                    <div className="relative">
                      <select
                        id="product-status-select"
                        value={status}
                        onChange={(event) => setStatus(event.target.value)}
                        className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-3.5 pr-9 text-sm font-semibold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="product-name-input"
                      className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
                    >
                      Product Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="product-name-input"
                      required
                      maxLength={150}
                      value={name}
                      onChange={(event) => {
                        const nextName = event.target.value;
                        setName(nextName);
                        if (!slugManuallyEdited) setSlug(createSlug(nextName));
                      }}
                      placeholder="e.g. Pleated Mosquito Mesh Door"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label
                        htmlFor="product-slug-input"
                        className="text-xs font-bold uppercase tracking-wider text-slate-500"
                      >
                        URL Slug <span className="text-rose-500">*</span>
                      </label>
                      {slugManuallyEdited && (
                        <button
                          type="button"
                          onClick={() => {
                            setSlugManuallyEdited(false);
                            setSlug(createSlug(name));
                          }}
                          className="text-[11px] font-bold text-[#059669] hover:underline"
                        >
                          Auto-generate
                        </button>
                      )}
                    </div>
                    <input
                      id="product-slug-input"
                      required
                      maxLength={180}
                      value={slug}
                      onChange={(event) => {
                        setSlugManuallyEdited(true);
                        setSlug(createSlug(event.target.value));
                      }}
                      placeholder="pleated-mosquito-mesh-door"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 font-mono text-xs font-semibold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                    />
                  </div>
                </div>

                <CategorySelector value={category} onChange={setCategory} categories={categories} />

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="product-short-desc"
                      className="text-xs font-bold uppercase tracking-wider text-slate-500"
                    >
                      Short Description <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                      {shortDescription.length}/500
                    </span>
                  </div>
                  <textarea
                    id="product-short-desc"
                    required
                    maxLength={500}
                    rows={2}
                    value={shortDescription}
                    onChange={(event) => setShortDescription(event.target.value)}
                    placeholder="A concise summary shown on product cards"
                    className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="product-full-desc"
                      className="text-xs font-bold uppercase tracking-wider text-slate-500"
                    >
                      Full Description <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                      {description.length}/10000
                    </span>
                  </div>
                  <textarea
                    id="product-full-desc"
                    required
                    maxLength={10000}
                    rows={5}
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Describe materials, engineering, fitment, and benefits..."
                    className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                  />
                </div>
              </div>
            )}

            {/* TAB 2: Features & Specifications */}
            {activeTab === "details" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-4">
                  <h2 className="text-lg font-extrabold text-[#081A59]">
                    Features &amp; Specifications
                  </h2>
                  <p className="mt-0.5 text-xs font-medium text-slate-500">
                    Highlight key product strengths and technical specifications.
                  </p>
                </div>

                <TextListEditor
                  label="Key Features"
                  values={features}
                  onChange={setFeatures}
                  placeholder="Feature"
                />

                <div className="border-t border-slate-100 pt-5">
                  <div className="mb-2.5 flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Technical Specifications ({specifications.length})
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setSpecifications((current) => [...current, { key: "", value: "" }])
                      }
                      disabled={specifications.length >= 50}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add row
                    </button>
                  </div>
                  <div className="space-y-2">
                    {specifications.map((item, index) => (
                      <div key={`spec-${index}`} className="flex items-center gap-2">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[11px] font-bold text-slate-500 tabular-nums">
                          {index + 1}
                        </span>
                        <input
                          maxLength={100}
                          value={item.key}
                          onChange={(event) => updateSpecification(index, "key", event.target.value)}
                          placeholder="e.g. MeshMaterial"
                          aria-label={`Specification name ${index + 1}`}
                          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                        />
                        <input
                          maxLength={500}
                          value={item.value}
                          onChange={(event) =>
                            updateSpecification(index, "value", event.target.value)
                          }
                          placeholder="e.g. Stainless Steel"
                          aria-label={`Specification value ${index + 1}`}
                          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setSpecifications((current) =>
                              current.filter((_, currentIndex) => currentIndex !== index),
                            )
                          }
                          aria-label={`Remove specification ${index + 1}`}
                          className="rounded-xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    {specifications.length === 0 && (
                      <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-3 py-4 text-center text-xs text-slate-400">
                        No specifications added. Click &ldquo;Add row&rdquo; to add key-value specs.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: Applications, Advantages, Colors, Sizes & Warranty */}
            {activeTab === "uses" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-4">
                  <h2 className="text-lg font-extrabold text-[#081A59]">
                    Applications, Colors &amp; Warranty
                  </h2>
                  <p className="mt-0.5 text-xs font-medium text-slate-500">
                    Specify where the product fits, its benefits, color finishes, sizes, and warranty.
                  </p>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                  <TextListEditor
                    label="Applications"
                    values={applications}
                    onChange={setApplications}
                    placeholder="Application"
                  />
                  <TextListEditor
                    label="Advantages"
                    values={advantages}
                    onChange={setAdvantages}
                    placeholder="Advantage"
                  />
                </div>

                <div className="border-t border-slate-100 pt-5">
                  <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Available Colors ({availableColors.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {colorOptions.map((color) => {
                      const selected = availableColors.includes(color.name);
                      return (
                        <button
                          key={color.name}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => toggleColor(color.name)}
                          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                            selected
                              ? "border-[#081A59] bg-[#081A59] text-white shadow-xs"
                              : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                          }`}
                        >
                          <span
                            className="h-3.5 w-3.5 rounded-full border"
                            style={{ background: color.hex, borderColor: color.border }}
                          />
                          <span>{color.name}</span>
                          {selected && <Check className="h-3 w-3 text-[#08C98B]" />}
                        </button>
                      );
                    })}
                    {availableColors
                      .filter((color) => !colorOptions.some((opt) => opt.name === color))
                      .map((color) => (
                        <button
                          key={color}
                          type="button"
                          aria-pressed="true"
                          onClick={() => toggleColor(color)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800"
                        >
                          <span>{color}</span>
                          <X className="h-3 w-3" />
                        </button>
                      ))}
                  </div>

                  <div className="mt-3 flex max-w-sm gap-2">
                    <input
                      maxLength={80}
                      value={customColor}
                      onChange={(event) => setCustomColor(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          addColor();
                        }
                      }}
                      placeholder="Add a custom color..."
                      className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                    />
                    <button
                      type="button"
                      onClick={addColor}
                      className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#081A59] transition hover:bg-slate-50"
                    >
                      Add
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="product-sizes-input"
                      className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
                    >
                      Sizes
                    </label>
                    <input
                      id="product-sizes-input"
                      maxLength={255}
                      value={sizes}
                      onChange={(event) => setSizes(event.target.value)}
                      placeholder="e.g. Custom Size"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="product-warranty-input"
                      className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
                    >
                      Warranty
                    </label>
                    <input
                      id="product-warranty-input"
                      maxLength={100}
                      value={warranty}
                      onChange={(event) => setWarranty(event.target.value)}
                      placeholder="e.g. 2 Years"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: Images & Badge */}
            {activeTab === "images" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-4">
                  <h2 className="text-lg font-extrabold text-[#081A59]">Images &amp; Badge</h2>
                  <p className="mt-0.5 text-xs font-medium text-slate-500">
                    Upload the main cover image, gallery photos, and configure an optional highlight badge.
                  </p>
                </div>

                <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Cover Image <span className="text-rose-500">*</span>
                    </p>
                    <label
                      htmlFor="product-cover-upload"
                      className="group relative flex aspect-[4/3] cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 transition hover:border-[#08C98B] hover:bg-emerald-50/30"
                    >
                      {coverPreview ? (
                        <img
                          src={coverPreview}
                          alt="Product cover preview"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-1.5 text-slate-400">
                          <ImagePlus className="h-9 w-9" />
                          <span className="text-xs font-semibold">Click to upload cover</span>
                        </div>
                      )}
                      {coverFile && (
                        <span className="absolute bottom-2 left-2 rounded-md bg-[#08C98B] px-2 py-0.5 text-[10px] font-bold text-[#04241C]">
                          New Upload
                        </span>
                      )}
                    </label>
                    <label
                      htmlFor="product-cover-upload"
                      className="mt-2.5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-[#081A59] shadow-2xs transition hover:border-[#08C98B] hover:bg-emerald-50/40"
                    >
                      <Upload className="h-4 w-4 text-[#059669]" />
                      {coverPreview ? "Replace Cover Image" : "Upload Cover Image"}
                    </label>
                    <input
                      id="product-cover-upload"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleCoverChange}
                      className="sr-only"
                    />
                    <p className="mt-1.5 text-center text-[11px] text-slate-400">
                      JPG, PNG, or WebP · Max 5 MB
                    </p>
                  </div>

                  <div className="space-y-4">
                    <ImageCollection
                      label="Gallery Images"
                      entries={galleryEntries}
                      onAdd={(event) => handleImageCollection(event, galleryEntries, setGalleryEntries)}
                      onRemove={(index) => removeEntry(galleryEntries, setGalleryEntries, index)}
                      inputId="product-gallery-upload"
                    />
                    <ImageCollection
                      label="Additional Images"
                      entries={additionalEntries}
                      onAdd={(event) =>
                        handleImageCollection(event, additionalEntries, setAdditionalEntries)
                      }
                      onRemove={(index) => removeEntry(additionalEntries, setAdditionalEntries, index)}
                      inputId="product-additional-upload"
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                      <Tag className="h-3.5 w-3.5 text-[#08C98B]" />
                      Badge Management
                    </p>
                    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold text-white ${badgeColor}`}>
                      {badge || "Badge Preview"}
                    </span>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="product-badge-input"
                        className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
                      >
                        Badge Name
                      </label>
                      <input
                        id="product-badge-input"
                        maxLength={80}
                        list="product-badge-options"
                        value={badge}
                        onChange={(event) => setBadge(event.target.value)}
                        placeholder="e.g. Best Seller (optional)"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-[#08C98B]"
                      />
                      <datalist id="product-badge-options">
                        {badgeNames.map((value) => (
                          <option key={value} value={value} />
                        ))}
                      </datalist>
                    </div>

                    <div>
                      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                        Badge Color
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {badgeColorOptions.map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            title={option.label}
                            aria-label={`${option.label} badge color`}
                            aria-pressed={badgeColor === option.value}
                            onClick={() => setBadgeColor(option.value)}
                            className={`h-7 w-7 rounded-full ring-offset-2 transition ${
                              badgeColor === option.value ? "ring-2 ring-[#081A59]" : "hover:scale-110"
                            }`}
                            style={{ backgroundColor: option.color }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {validationError && (
              <p
                role="alert"
                className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700"
              >
                {validationError}
              </p>
            )}
          </div>

          {/* Step Navigation & Save Footer */}
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/80 px-5 py-4 sm:px-7">
            <div className="flex items-center gap-2">
              {activeTabIndex > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab(formTabs[activeTabIndex - 1].id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Previous
                </button>
              )}
              {activeTabIndex < formTabs.length - 1 && (
                <button
                  type="button"
                  onClick={() => setActiveTab(formTabs[activeTabIndex + 1].id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#081A59] transition hover:border-[#081A59]"
                >
                  Next: {formTabs[activeTabIndex + 1].label}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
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
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#081A59] to-[#0B3B8C] px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-wait disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {saving ? "Saving product..." : product ? "Save Changes" : "Create Product"}
              </button>
            </div>
          </footer>
        </form>

        {/* Right Sticky Live Preview Sidebar */}
        <aside className="space-y-4 xl:sticky xl:top-24 xl:col-span-4">
          <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-[#08C98B]" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#081A59]">
                  Live Card Preview
                </h3>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  status === "Active"
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                    : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                }`}
              >
                {status}
              </span>
            </div>

            <div className="p-5">
              <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-slate-100 to-slate-50">
                {coverPreview ? (
                  <img
                    src={coverPreview}
                    alt="Live product cover preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1.5 text-slate-300">
                    <ImagePlus className="h-10 w-10" />
                    <span className="text-xs font-semibold text-slate-400">No cover uploaded</span>
                  </div>
                )}

                {badge && (
                  <span
                    className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold text-white shadow ${badgeColor}`}
                  >
                    {badge}
                  </span>
                )}
              </div>

              <div className="mt-4">
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[10px] font-bold text-[#081A59] ring-1 ring-sky-200/80">
                  <Layers className="h-3 w-3 text-[#38B6FF]" />
                  {category || "Uncategorized"}
                </span>

                <h4 className="mt-2 truncate text-base font-extrabold text-[#081A59]">
                  {name || "Product Name"}
                </h4>
                <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
                  /{slug || "product-slug"}
                </p>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500">
                  {shortDescription || "Your concise product summary will appear here."}
                </p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3.5 text-xs">
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <span className="block text-[10px] font-bold uppercase text-slate-400">Sizes</span>
                  <span className="mt-0.5 block truncate font-bold text-slate-700">
                    {sizes || "Custom"}
                  </span>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-slate-400">
                    <ShieldCheck className="h-3 w-3 text-[#08C98B]" />
                    Warranty
                  </span>
                  <span className="mt-0.5 block truncate font-bold text-slate-700">
                    {warranty || "—"}
                  </span>
                </div>
              </div>

              {availableColors.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {availableColors.slice(0, 4).map((color) => (
                    <span
                      key={color}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
                    >
                      {color}
                    </span>
                  ))}
                  {availableColors.length > 4 && (
                    <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      +{availableColors.length - 4}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Completion Checklist */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#081A59]">
                <Award className="h-4 w-4 text-[#08C98B]" />
                Completion Checklist
              </span>
              <span className="text-xs font-bold text-[#059669] tabular-nums">
                {completedSteps}/4
              </span>
            </div>

            <div className="space-y-2">
              {formTabs.map((tab) => {
                const done = tabDoneMap[tab.id];
                return (
                  <button
                    key={`check-${tab.id}`}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className="flex w-full items-center justify-between rounded-xl bg-slate-50/80 px-3 py-2 text-left text-xs font-semibold transition hover:bg-slate-100"
                  >
                    <span className={done ? "text-[#081A59]" : "text-slate-500"}>
                      {tab.label}
                    </span>
                    <CheckCircle2
                      className={`h-4 w-4 ${done ? "text-[#08C98B]" : "text-slate-300"}`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default AddProduct;
