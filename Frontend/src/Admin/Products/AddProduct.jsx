import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { getBackendAssetUrl } from "../../api";

const formTabs = [
  { id: "basic", label: "Basic Information" },
  { id: "details", label: "Features & Specs" },
  { id: "uses", label: "Applications & Options" },
  { id: "images", label: "Images & Badge" },
];
const imageTypes = ["image/jpeg", "image/png", "image/webp"];
const colorOptions = [
  "White",
  "Black",
  "Brown",
  "Grey",
  "Silver",
  "Beige",
  "Walnut",
  "Ivory",
  "Charcoal",
  "Custom",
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
    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
      Category
      <input
        required
        maxLength={100}
        list="admin-product-categories"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Choose or enter a category"
        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium normal-case tracking-normal text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
      />
      <datalist id="admin-product-categories">
        {categories.map((category) => <option key={category} value={category} />)}
      </datalist>
    </label>
  );
}

function TextListEditor({ label, values, onChange, placeholder, maxItems = 50 }) {
  const updateValue = (index, value) => {
    onChange(values.map((item, current) => (current === index ? value : item)));
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</p>
        <button
          type="button"
          onClick={() => onChange([...values, ""])}
          disabled={values.length >= maxItems}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>
      <div className="space-y-2">
        {values.map((value, index) => (
          <div key={`${label}-${index}`} className="flex items-center gap-2">
            <input
              maxLength={250}
              value={value}
              onChange={(event) => updateValue(index, event.target.value)}
              placeholder={`${placeholder} ${index + 1}`}
              className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
            />
            <button
              type="button"
              onClick={() => onChange(values.filter((_, current) => current !== index))}
              aria-label={`Remove ${label} ${index + 1}`}
              className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        {values.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-200 px-3 py-3 text-xs text-slate-400">
            No entries. Use Add to include one.
          </p>
        )}
      </div>
    </div>
  );
}

function ImageCollection({ label, entries, onAdd, onRemove, inputId, limit = 10 }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
          {label} <span className="normal-case tracking-normal text-slate-400">({entries.length}/{limit})</span>
        </p>
        <label
          htmlFor={inputId}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50"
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
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {entries.map((entry, index) => (
          <div
            key={`${inputId}-${entry.url}-${index}`}
            className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
          >
            <img
              src={entry.type === "existing" ? getBackendAssetUrl(entry.url) : entry.url}
              alt={`${label} preview ${index + 1}`}
              className="h-full w-full object-cover"
            />
            <span className="absolute bottom-1.5 left-1.5 rounded bg-slate-950/60 px-1.5 py-0.5 text-[9px] font-bold text-white">
              {entry.type === "existing" ? "Saved" : "New"}
            </span>
            <button
              type="button"
              onClick={() => onRemove(index)}
              aria-label={`Remove ${label} image ${index + 1}`}
              className="absolute right-1.5 top-1.5 rounded-lg bg-slate-950/60 p-1.5 text-white opacity-100 transition hover:bg-rose-600 sm:opacity-0 sm:group-hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        {entries.length === 0 && (
          <div className="col-span-full flex min-h-20 items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
            No images added.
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
    setAvailableColors((current) => current.includes(value) ? current : [...current, value]);
    setCustomColor("");
  };

  const validate = ({ requireCover = false } = {}) => {
    if (!name.trim() || name.trim().length > 150) {
      setActiveTab("basic");
      return "Product name is required and must be at most 150 characters.";
    }
    if (!slug.trim() || slug.trim().length > 180 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.trim())) {
      setActiveTab("basic");
      return "Use a lowercase URL slug containing letters, numbers, and hyphens.";
    }
    if (!category.trim() || category.trim().length > 100) {
      setActiveTab("basic");
      return "Choose or enter a category up to 100 characters.";
    }
    if (!shortDescription.trim() || shortDescription.trim().length > 500) {
      setActiveTab("basic");
      return "Short description is required and must be at most 500 characters.";
    }
    if (!description.trim() || description.trim().length > 10000) {
      setActiveTab("basic");
      return "Full description is required and must be at most 10000 characters.";
    }
    const filledSpecs = specifications.filter((item) => item.key.trim() || item.value.trim());
    if (filledSpecs.some((item) => !item.key.trim() || !item.value.trim())) {
      setActiveTab("details");
      return "Complete or remove each specification row.";
    }
    const specKeys = filledSpecs.map((item) => item.key.trim().toLowerCase());
    if (new Set(specKeys).size !== specKeys.length) {
      setActiveTab("details");
      return "Specification names must be unique.";
    }
    if (requireCover && !coverFile && !product?.coverImage) {
      setActiveTab("images");
      return "A cover image is required.";
    }
    if (galleryEntries.length > 10 || additionalEntries.length > 10) {
      setActiveTab("images");
      return "Use no more than 10 gallery and 10 additional images.";
    }
    return "";
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const error = validate({ requireCover: true });
    if (error) {
      setValidationError(error);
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

  const tabIndex = formTabs.findIndex((tab) => tab.id === activeTab);

  return (
    <div className="mx-auto w-full max-w-[1100px] pb-5">
      <section
        aria-labelledby="product-form-title"
        className="flex min-h-[calc(100vh-11rem)] w-full flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm"
      >
        <header className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10">
              <Sparkles className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-200">
                Product Management
              </p>
              <h2 id="product-form-title" className="mt-1 truncate text-lg font-extrabold sm:text-xl">
                {product ? "Edit product" : "Create product"}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close product form"
            className="shrink-0 rounded-xl border border-white/15 bg-white/10 p-2 text-white/80 transition hover:bg-white/20 hover:text-white disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="hide-scrollbar flex gap-1 overflow-x-auto border-b border-slate-100 bg-slate-50/80 px-3 py-2 sm:px-5">
          {formTabs.map((tab, index) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 rounded-xl px-3 py-2 text-xs font-bold transition sm:px-4 ${
                activeTab === tab.id
                  ? "bg-[#081A59] text-white shadow-sm"
                  : "text-slate-500 hover:bg-white hover:text-[#081A59]"
              }`}
            >
              <span className="mr-1.5 opacity-70">{index + 1}.</span>
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col">
          <div className="flex-1 p-5 sm:p-7">
            {activeTab === "basic" && (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Product ID
                    <input
                      readOnly
                      value={product?.productId || "Generated automatically"}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-sm text-slate-500 outline-none"
                    />
                  </label>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Status
                    <select
                      value={status}
                      onChange={(event) => setStatus(event.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium normal-case tracking-normal text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </label>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Product name
                    <input
                      required
                      maxLength={150}
                      value={name}
                      onChange={(event) => {
                        const nextName = event.target.value;
                        setName(nextName);
                        if (!slugManuallyEdited) setSlug(createSlug(nextName));
                      }}
                      placeholder="Product name"
                      className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium normal-case tracking-normal text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                    />
                  </label>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Slug
                    <input
                      required
                      maxLength={180}
                      value={slug}
                      onChange={(event) => {
                        setSlugManuallyEdited(true);
                        setSlug(createSlug(event.target.value));
                      }}
                      placeholder="product-url-slug"
                      className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-sm normal-case tracking-normal text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                    />
                  </label>
                </div>
                <CategorySelector value={category} onChange={setCategory} categories={categories} />
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Short description
                  <textarea
                    required
                    maxLength={500}
                    rows={2}
                    value={shortDescription}
                    onChange={(event) => setShortDescription(event.target.value)}
                    placeholder="A concise product summary"
                    className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium normal-case tracking-normal text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                  />
                </label>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Full description
                  <textarea
                    required
                    maxLength={10000}
                    rows={6}
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Describe the product, its materials, and how it works..."
                    className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium normal-case tracking-normal text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                  />
                </label>
              </div>
            )}

            {activeTab === "details" && (
              <div className="grid gap-7 lg:grid-cols-2">
                <TextListEditor
                  label="Features"
                  values={features}
                  onChange={setFeatures}
                  placeholder="Feature"
                />
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Specifications
                    </p>
                    <button
                      type="button"
                      onClick={() => setSpecifications((current) => [...current, { key: "", value: "" }])}
                      disabled={specifications.length >= 50}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add row
                    </button>
                  </div>
                  <div className="space-y-2">
                    {specifications.map((item, index) => (
                      <div key={`spec-${index}`} className="flex items-center gap-2">
                        <input
                          maxLength={100}
                          value={item.key}
                          onChange={(event) => updateSpecification(index, "key", event.target.value)}
                          placeholder="Specification"
                          aria-label={`Specification name ${index + 1}`}
                          className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                        />
                        <input
                          maxLength={500}
                          value={item.value}
                          onChange={(event) => updateSpecification(index, "value", event.target.value)}
                          placeholder="Value"
                          aria-label={`Specification value ${index + 1}`}
                          className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                        />
                        <button
                          type="button"
                          onClick={() => setSpecifications((current) => current.filter((_, currentIndex) => currentIndex !== index))}
                          aria-label={`Remove specification ${index + 1}`}
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    {specifications.length === 0 && (
                      <p className="rounded-xl border border-dashed border-slate-200 px-3 py-3 text-xs text-slate-400">
                        No specifications. Use Add row to include one.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "uses" && (
              <div className="grid gap-7 lg:grid-cols-2">
                <TextListEditor
                  label="Applications"
                  values={applications}
                  onChange={setApplications}
                  placeholder="Application"
                />
                <div className="space-y-7">
                  <TextListEditor
                    label="Advantages"
                    values={advantages}
                    onChange={setAdvantages}
                    placeholder="Advantage"
                  />
                  <div className="space-y-4">
                    <div>
                      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                        Available colors
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {colorOptions.map((color) => {
                          const selected = availableColors.includes(color);
                          return (
                            <button
                              key={color}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => toggleColor(color)}
                              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                                selected
                                  ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                                  : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300"
                              }`}
                            >
                              {color}{selected ? " ✓" : ""}
                            </button>
                          );
                        })}
                        {availableColors
                          .filter((color) => !colorOptions.includes(color))
                          .map((color) => (
                            <button
                              key={color}
                              type="button"
                              aria-pressed="true"
                              onClick={() => toggleColor(color)}
                              className="rounded-full border border-emerald-600 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"
                            >
                              {color} ×
                            </button>
                          ))}
                      </div>
                      <div className="mt-2 flex gap-2">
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
                          placeholder="Add a custom color"
                          className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                        />
                        <button
                          type="button"
                          onClick={addColor}
                          className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-[#081A59] hover:bg-slate-50"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                        Sizes
                        <input
                          maxLength={255}
                          value={sizes}
                          onChange={(event) => setSizes(event.target.value)}
                          placeholder="Custom size"
                          className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium normal-case tracking-normal text-slate-700 outline-none focus:border-emerald-500"
                        />
                      </label>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                        Warranty
                        <input
                          maxLength={100}
                          value={warranty}
                          onChange={(event) => setWarranty(event.target.value)}
                          placeholder="e.g. 2 Years"
                          className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium normal-case tracking-normal text-slate-700 outline-none focus:border-emerald-500"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "images" && (
              <div className="space-y-7">
                <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Cover image <span className="text-rose-500">*</span>
                    </p>
                    <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                      {coverPreview ? (
                        <img src={coverPreview} alt="Product cover preview" className="h-full w-full object-cover" />
                      ) : (
                        <ImagePlus className="h-10 w-10 text-slate-300" />
                      )}
                      {coverFile && (
                        <span className="absolute bottom-2 left-2 rounded bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white">
                          New upload
                        </span>
                      )}
                    </div>
                    <label
                      htmlFor="product-cover-upload"
                      className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-[#081A59] transition hover:bg-slate-50"
                    >
                      <Upload className="h-4 w-4 text-emerald-600" />
                      {coverPreview ? "Replace cover image" : "Upload cover image"}
                    </label>
                    <input
                      id="product-cover-upload"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleCoverChange}
                      className="sr-only"
                    />
                    <p className="mt-1 text-center text-[11px] text-slate-400">
                      JPG, PNG, or WebP · up to 5 MB
                    </p>
                  </div>
                  <div className="space-y-6">
                    <ImageCollection
                      label="Gallery images"
                      entries={galleryEntries}
                      onAdd={(event) => handleImageCollection(event, galleryEntries, setGalleryEntries)}
                      onRemove={(index) => removeEntry(galleryEntries, setGalleryEntries, index)}
                      inputId="product-gallery-upload"
                    />
                    <ImageCollection
                      label="Additional images"
                      entries={additionalEntries}
                      onAdd={(event) =>
                        handleImageCollection(event, additionalEntries, setAdditionalEntries)
                      }
                      onRemove={(index) => removeEntry(additionalEntries, setAdditionalEntries, index)}
                      inputId="product-additional-upload"
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
                  <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Badge management
                  </p>
                  <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                      Badge name
                      <input
                        maxLength={80}
                        list="product-badge-options"
                        value={badge}
                        onChange={(event) => setBadge(event.target.value)}
                        placeholder="No badge"
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium normal-case tracking-normal text-slate-700 outline-none focus:border-emerald-500"
                      />
                      <datalist id="product-badge-options">
                        {badgeNames.map((value) => <option key={value} value={value} />)}
                      </datalist>
                    </label>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Badge color</p>
                      <div className="mt-2 flex flex-wrap gap-2">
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
                    <span className={`inline-flex w-fit rounded-full px-3 py-1.5 text-xs font-bold text-white ${badgeColor}`}>
                      {badge || "Product badge"}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {validationError && (
              <p role="alert" className="mt-5 rounded-xl border border-rose-100 bg-rose-50 px-3 py-2.5 text-sm font-medium text-rose-700">
                {validationError}
              </p>
            )}
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-7">
            <p className="text-xs font-medium text-slate-400">
              {product ? `Editing ${product.productId}` : "Product ID will be generated on save"}
            </p>
            <div className="flex gap-2">
              {tabIndex > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab(formTabs[tabIndex - 1].id)}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
              )}
              {tabIndex < formTabs.length - 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    if (activeTab === "basic") {
                      const error = validate();
                      if (error) {
                        setValidationError(error);
                        return;
                      }
                    }
                    setValidationError("");
                    setActiveTab(formTabs[tabIndex + 1].id);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#081A59] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#102a78]"
                >
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] transition hover:bg-[#34D399] disabled:cursor-wait disabled:opacity-60"
                >
                  {saving ? "Saving product..." : product ? "Save changes" : "Create product"}
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default AddProduct;
