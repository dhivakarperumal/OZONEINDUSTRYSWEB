import { useEffect, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { getBackendAssetUrl } from "../../api";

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

function CategoryForm({ category, saving, onClose, onSave }) {
  const [name, setName] = useState(category?.name || "");
  const [slug, setSlug] = useState(category?.slug || "");
  const [description, setDescription] = useState(category?.description || "");
  const icon = category?.icon || "Package";
  const parentId = category?.parentId ? String(category.parentId) : "";
  const [status, setStatus] = useState(category?.status || "Active");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(
    category?.image ? getBackendAssetUrl(category.image) : "",
  );
  const [removeImage, setRemoveImage] = useState(false);
  const [validationError, setValidationError] = useState("");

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
    if (!name.trim() || name.trim().length > 150) {
      setValidationError("Category name is required and must be at most 150 characters.");
      return;
    }
    if (!slug.trim() || slug.trim().length > 180 || !slugPattern.test(slug.trim())) {
      setValidationError("Use a lowercase slug with letters, numbers, and single hyphens.");
      return;
    }

    const formData = new FormData();
    const fields = {
      name: name.trim(),
      slug: slug.trim(),
      description: description.trim(),
      icon,
      parentId,
      status,
      removeImage: String(removeImage),
    };
    Object.entries(fields).forEach(([key, value]) => formData.append(key, value));
    if (imageFile) formData.append("image", imageFile);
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
        className="flex max-h-[95vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:px-7">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-200">
              Category Management
            </p>
            <h2 id="category-form-title" className="mt-1 text-lg font-extrabold sm:text-xl">
              {category ? "Edit category" : "Create category"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close category form"
            className="rounded-xl border border-white/15 bg-white/10 p-2 text-white/80 transition hover:bg-white/20 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="min-h-0 flex-1 overflow-y-auto">
          <div className="space-y-5 p-5 sm:p-7">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Category ID
                <input
                  readOnly
                  value={category?.categoryId || "Generated automatically"}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-sm text-slate-500 outline-none"
                />
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Category name
                <input
                  required
                  maxLength={150}
                  value={name}
                  onChange={(event) => {
                    const nextName = event.target.value;
                    setName(nextName);
                    setSlug(createSlug(nextName));
                  }}
                  placeholder="Category name"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium normal-case tracking-normal text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                />
              </label>
            </div>

            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Description
              <textarea
                maxLength={5000}
                rows={4}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe this category"
                className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium normal-case tracking-normal text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
              />
            </label>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Category image</p>
              <div className="mt-1.5 grid gap-3 sm:grid-cols-[180px_1fr]">
                <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                  {imagePreview ? (
                    <img src={imagePreview} alt="Category preview" className="h-full w-full object-cover" />
                  ) : (
                    <ImagePlus className="h-8 w-8 text-slate-300" />
                  )}
                </div>
                <div className="flex flex-col items-start justify-center gap-2">
                  <label className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                    {imagePreview ? "Replace image" : "Upload image"}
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
                      className="text-sm font-semibold text-rose-600 hover:text-rose-700"
                    >
                      Remove image
                    </button>
                  )}
                  <p className="text-xs text-slate-400">JPG, PNG, or WebP · 5 MB max · Optional</p>
                </div>
              </div>
            </div>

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

            {validationError && (
              <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-3 py-2.5 text-sm font-medium text-rose-700">
                {validationError}
              </p>
            )}
          </div>

          <footer className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-7">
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
              className="rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] transition hover:bg-[#34D399] disabled:cursor-wait disabled:opacity-60"
            >
              {saving ? "Saving..." : category ? "Save changes" : "Create category"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default CategoryForm;
