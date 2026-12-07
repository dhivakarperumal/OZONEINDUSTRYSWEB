import { useEffect, useMemo, useState } from "react";
import { ChevronDown, FolderTree, ImagePlus, Sparkles, Upload, X } from "lucide-react";
import { getBackendAssetUrl } from "../../api";
import { CategoryIcon } from "./CategoryIcon";
import { categoryIconOptions } from "./categoryIconOptions";

const imageTypes = ["image/jpeg", "image/png", "image/webp"];
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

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

function getDescendantIds(categories, rootId) {
  const blocked = new Set([rootId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const item of categories) {
      if (item.parentId !== null && blocked.has(item.parentId) && !blocked.has(item.id)) {
        blocked.add(item.id);
        changed = true;
      }
    }
  }
  return blocked;
}

function CategoryForm({ category, allCategories = [], saving, onClose, onSave }) {
  const [name, setName] = useState(category?.name || "");
  const [slug, setSlug] = useState(category?.slug || "");
  const [slugEdited, setSlugEdited] = useState(Boolean(category?.slug));
  const [description, setDescription] = useState(category?.description || "");
  const [icon, setIcon] = useState(category?.icon || "Package");
  const [parentId, setParentId] = useState(category?.parentId ? String(category.parentId) : "");
  const [status, setStatus] = useState(category?.status || "Active");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(
    category?.image ? getBackendAssetUrl(category.image) : "",
  );
  const [removeImage, setRemoveImage] = useState(false);
  const [validationError, setValidationError] = useState("");

  const currentCategoryId = category?.id ?? null;
  const availableParents = useMemo(() => {
    if (!currentCategoryId) return allCategories;
    const blockedIds = getDescendantIds(allCategories, currentCategoryId);
    return allCategories.filter((item) => !blockedIds.has(item.id));
  }, [allCategories, currentCategoryId]);

  useEffect(() => {
    if (!imagePreview.startsWith("blob:")) return undefined;
    return () => URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!imageTypes.includes(file.type) || file.size > 5 * 1024 * 1024) {
      setValidationError("Use a JPG, PNG, or WebP image no larger than 5 MB.");
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setRemoveImage(false);
    setValidationError("");
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedSlug = slug.trim();

    if (!trimmedName || trimmedName.length > 150) {
      setValidationError("Category name is required and must be at most 150 characters.");
      return;
    }
    if (!trimmedSlug || trimmedSlug.length > 180 || !slugPattern.test(trimmedSlug)) {
      setValidationError("Use a lowercase slug with letters, numbers, and single hyphens.");
      return;
    }

    const formData = new FormData();
    const fields = {
      name: trimmedName,
      slug: trimmedSlug,
      description: description.trim(),
      icon,
      parentId,
      status,
      removeImage: String(removeImage),
    };
    Object.entries(fields).forEach(([key, value]) => formData.append(key, value));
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
        aria-labelledby="category-form-title"
        className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:px-7 sm:py-5">
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 backdrop-blur-md">
              <CategoryIcon name={icon} className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-300">
                <Sparkles className="h-3 w-3" />
                Category Management
              </p>
              <h2 id="category-form-title" className="mt-0.5 truncate text-lg font-extrabold sm:text-xl">
                {category ? "Edit Category" : "Create Category"}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close category form"
            className="shrink-0 rounded-xl border border-white/15 bg-white/10 p-2 text-white/80 transition hover:bg-white/20 hover:text-white disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="space-y-5 overflow-y-auto px-5 py-5 sm:px-7">
            {/* Category ID & Status */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Category ID
                </label>
                <input
                  readOnly
                  value={category?.categoryId || "Generated automatically"}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs font-bold text-slate-500 outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="category-status-select"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
                >
                  Status
                </label>
                <div className="relative">
                  <select
                    id="category-status-select"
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

            {/* Name & Slug */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="category-name-input"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
                >
                  Category Name
                </label>
                <input
                  id="category-name-input"
                  required
                  maxLength={150}
                  value={name}
                  onChange={(event) => {
                    const nextName = event.target.value;
                    setName(nextName);
                    if (!slugEdited) {
                      setSlug(createSlug(nextName));
                    }
                  }}
                  placeholder="e.g. Mosquito Nets"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="category-slug-input"
                    className="text-xs font-bold uppercase tracking-wider text-slate-500"
                  >
                    URL Slug
                  </label>
                  {slugEdited && (
                    <button
                      type="button"
                      onClick={() => {
                        setSlugEdited(false);
                        setSlug(createSlug(name));
                      }}
                      className="text-[11px] font-bold text-[#059669] hover:underline"
                    >
                      Auto-generate
                    </button>
                  )}
                </div>
                <input
                  id="category-slug-input"
                  required
                  maxLength={180}
                  value={slug}
                  onChange={(event) => {
                    setSlugEdited(true);
                    setSlug(event.target.value.toLowerCase());
                  }}
                  placeholder="e.g. mosquito-nets"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 font-mono text-xs font-semibold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                />
              </div>
            </div>

            {/* Parent Category */}
            <div>
              <label
                htmlFor="category-parent-select"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
              >
                Parent Category (Optional)
              </label>
              <div className="relative">
                <FolderTree className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <select
                  id="category-parent-select"
                  value={parentId}
                  onChange={(event) => setParentId(event.target.value)}
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-9 text-sm font-medium text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                >
                  <option value="">None (Top-level category)</option>
                  {availableParents.map((item) => (
                    <option key={item.id} value={String(item.id)}>
                      {item.path || item.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            {/* Visual Icon Picker */}
            <div>
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Choose Category Icon
              </span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {categoryIconOptions.map(({ name: iconName, label, component: IconComponent }) => {
                  const isSelected = icon === iconName;
                  return (
                    <button
                      key={iconName}
                      type="button"
                      onClick={() => setIcon(iconName)}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                        isSelected
                          ? "border-[#081A59] bg-[#081A59] text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <IconComponent
                        className={`h-4 w-4 shrink-0 ${
                          isSelected ? "text-[#08C98B]" : "text-slate-400"
                        }`}
                      />
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Description */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="category-description-input"
                  className="text-xs font-bold uppercase tracking-wider text-slate-500"
                >
                  Description
                </label>
                <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                  {description.length}/5000
                </span>
              </div>
              <textarea
                id="category-description-input"
                maxLength={5000}
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe this category..."
                className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
              />
            </div>

            {/* Image Upload */}
            <div>
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Category Image (Optional)
              </span>
              <div className="grid overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 sm:grid-cols-[190px_1fr]">
                <div className="flex h-36 items-center justify-center overflow-hidden bg-slate-100 sm:h-32">
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt="Category preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ImagePlus className="h-8 w-8 text-slate-300" />
                  )}
                </div>
                <div className="flex flex-col justify-center gap-2 p-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#081A59] shadow-xs transition hover:border-[#08C98B] hover:bg-emerald-50/40">
                      <Upload className="h-3.5 w-3.5 text-[#059669]" />
                      <span>{imagePreview ? "Replace Image" : "Upload Image"}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleImageChange}
                        className="sr-only"
                      />
                    </label>
                    {imagePreview && (
                      <button
                        type="button"
                        onClick={() => {
                          setImageFile(null);
                          setImagePreview("");
                          setRemoveImage(Boolean(category?.image));
                        }}
                        className="rounded-xl px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] font-medium text-slate-400">
                    JPG, PNG, or WebP · Max 5 MB
                  </p>
                </div>
              </div>
            </div>

            {validationError && (
              <p
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
              >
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
              {saving ? "Saving..." : category ? "Save Changes" : "Create Category"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default CategoryForm;
