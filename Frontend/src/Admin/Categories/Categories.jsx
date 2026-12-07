import { useCallback, useEffect, useState } from "react";
import {
  Archive,
  CheckCircle2,
  Eye,
  FolderTree,
  ImagePlus,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";
import api, { getBackendAssetUrl } from "../../api";
import CategoryForm from "./CategoryForm";
import { CategoryIcon } from "./CategoryIcon";

function CategoryDetails({ category, onClose, onEdit }) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-view-title"
        className="w-full max-w-xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-3 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
              <CategoryIcon name={category.icon} />
            </span>
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-bold text-emerald-200">{category.categoryId}</p>
              <h2 id="category-view-title" className="truncate text-lg font-extrabold">{category.name}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close category details"
            className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/20"
          >
            Close
          </button>
        </header>
        <div className="space-y-4 p-5 sm:p-6">
          {category.image && (
            <img
              src={getBackendAssetUrl(category.image)}
              alt={category.name}
              className="max-h-64 w-full rounded-2xl bg-slate-50 object-cover"
            />
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Slug</p>
              <p className="mt-1 break-all font-mono text-sm text-slate-700">{category.slug}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Path</p>
              <p className="mt-1 text-sm text-slate-700">{category.path}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Status</p>
              <p className={`mt-1 text-sm font-bold ${category.isActive ? "text-emerald-700" : "text-slate-500"}`}>
                {category.status}
              </p>
            </div>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Description</p>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
              {category.description || "No description provided."}
            </p>
          </div>
          <div className="flex justify-end border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onEdit}
              className="rounded-xl bg-[#081A59] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#102a78]"
            >
              Edit category
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function Categories() {
  const [categories, setCategories] = useState([]);
  const [allCategories, setAllCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [parentId, setParentId] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formCategory, setFormCategory] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [viewCategory, setViewCategory] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ search: search.trim(), status, parentId });
      const { data } = await api.get(`/api/admin/categories?${params.toString()}`);
      if (!Array.isArray(data?.categories) || !Array.isArray(data?.allCategories)) {
        throw new Error("The categories response was invalid.");
      }
      setCategories(data.categories);
      setAllCategories(data.allCategories);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [search, status, parentId]);

  useEffect(() => {
    const timeout = window.setTimeout(loadCategories, 200);
    return () => window.clearTimeout(timeout);
  }, [loadCategories]);

  const openCreateForm = () => {
    setFormCategory(null);
    setFormOpen(true);
  };

  const openEditForm = (category) => {
    setFormCategory(category);
    setFormOpen(true);
    setViewCategory(null);
  };

  const saveCategory = async (formData) => {
    setSaving(true);
    try {
      if (formCategory) {
        await api.put(`/api/admin/categories/${formCategory.id}`, formData);
        toast.success("Category updated.");
      } else {
        await api.post("/api/admin/categories", formData);
        toast.success("Category created.");
      }
      setFormOpen(false);
      setFormCategory(null);
      await loadCategories();
    } catch (requestError) {
      toast.error(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (category) => {
    const confirmed = window.confirm(
      `Permanently delete "${category.name}" (${category.categoryId})? This cannot be undone.`,
    );
    if (!confirmed) return;
    try {
      await api.delete(`/api/admin/categories/${category.id}`);
      toast.success("Category deleted.");
      await loadCategories();
    } catch (requestError) {
      toast.error(requestError.message);
    }
  };

  const activeCount = allCategories.filter((category) => category.isActive).length;
  const inactiveCount = allCategories.length - activeCount;
  const parentOptions = allCategories;

  return (
    <div className="space-y-6 pb-4">
      <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[#061844] via-[#082558] to-[#0A5253] p-6 text-white shadow-[0_18px_45px_rgba(8,26,89,0.16)] sm:p-7">
        <div aria-hidden="true" className="pointer-events-none absolute -right-14 -top-16 -z-10 h-56 w-56 rounded-full bg-[#38B6FF]/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 left-1/3 -z-10 h-56 w-56 rounded-full bg-[#08C98B]/20 blur-3xl" />
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-200">
              <FolderTree className="h-3.5 w-3.5" />
              Catalog Organization
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">Category Management</h1>
            <p className="mt-1.5 max-w-2xl text-sm text-blue-100/80">
              Organize categories and nested subcategories for your catalog.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={loadCategories}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center gap-2 rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] shadow-lg shadow-emerald-950/25 transition hover:-translate-y-0.5 hover:bg-[#34D399]"
            >
              <Plus className="h-4 w-4" />
              Add Category
            </button>
          </div>
        </div>
      </section>

      <section aria-label="Category summary" className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Categories", value: allCategories.length, icon: FolderTree, tone: "bg-blue-50 text-blue-700" },
          { label: "Active", value: activeCount, icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-700" },
          { label: "Inactive", value: inactiveCount, icon: Archive, tone: "bg-slate-100 text-slate-600" },
        ].map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}><Icon className="h-5 w-5" /></span>
            <div><p className="text-xs font-semibold text-slate-500">{label}</p><p className="text-xl font-extrabold text-[#081A59]">{value}</p></div>
          </div>
        ))}
      </section>

      <section aria-label="Search and filter categories" className="grid gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:grid-cols-3">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search category, slug, ID..."
            aria-label="Search categories"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-9 pr-3 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
          />
        </label>
        <label>
          <span className="sr-only">Filter by status</span>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            aria-label="Filter by status"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
          >
            <option value="All">All statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </label>
        <label>
          <span className="sr-only">Filter by parent category</span>
          <select
            value={parentId}
            onChange={(event) => setParentId(event.target.value)}
            aria-label="Filter by parent category"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
          >
            <option value="All">All parent categories</option>
            <option value="Root">Top-level only</option>
            {parentOptions.map((category) => (
              <option key={category.id} value={category.id}>{category.path}</option>
            ))}
          </select>
        </label>
      </section>

      {error ? (
        <section className="flex flex-col items-center rounded-2xl border border-rose-100 bg-white px-6 py-14 text-center shadow-sm">
          <ShieldAlert className="h-9 w-9 text-rose-500" />
          <h2 className="mt-3 font-bold text-slate-800">Could not load categories</h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">{error}</p>
          <button type="button" onClick={loadCategories} className="mt-4 rounded-lg bg-[#081A59] px-4 py-2 text-sm font-semibold text-white">
            Try again
          </button>
        </section>
      ) : loading ? (
        <div className="flex min-h-56 items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white text-sm font-medium text-slate-500">
          <LoaderCircle className="h-5 w-5 animate-spin text-emerald-600" />
          Loading categories...
        </div>
      ) : categories.length === 0 ? (
        <section className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white px-6 py-14 text-center shadow-sm">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-400"><ImagePlus className="h-7 w-7" /></span>
          <h2 className="mt-3 font-bold text-slate-800">No categories found</h2>
          <p className="mt-1 text-sm text-slate-500">Add a category or adjust the search and filters.</p>
          <button type="button" onClick={openCreateForm} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#081A59] px-4 py-2.5 text-sm font-bold text-white">
            <Plus className="h-4 w-4" /> Add category
          </button>
        </section>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-5">
            <div>
              <h2 className="font-bold text-slate-800">Category directory</h2>
              <p className="mt-0.5 text-xs text-slate-500">{categories.length} matching categor{categories.length === 1 ? "y" : "ies"}</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">S No</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Category ID</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categories.map((category, index) => (
                  <tr key={category.id} className="transition hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 text-sm font-semibold text-slate-500">{index + 1}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        {category.image ? (
                          <img src={getBackendAssetUrl(category.image)} alt="" className="h-10 w-12 rounded-lg border border-slate-100 object-cover" />
                        ) : (
                          <span className="flex h-10 w-12 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><CategoryIcon name={category.icon} className="h-5 w-5" /></span>
                        )}
                        <div className="min-w-0">
                          <p className="max-w-[210px] truncate text-sm font-bold text-slate-800">{category.name}</p>
                          <p className="max-w-[210px] truncate font-mono text-[10px] text-slate-400">{category.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#081A59]">{category.categoryId}</td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${
                        category.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                      }`}>{category.status}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        <button type="button" onClick={() => setViewCategory(category)} aria-label={`View ${category.name}`} className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"><Eye className="h-4 w-4" /></button>
                        <button type="button" onClick={() => openEditForm(category)} aria-label={`Edit ${category.name}`} className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"><Pencil className="h-4 w-4" /></button>
                        <button type="button" onClick={() => deleteCategory(category)} aria-label={`Delete ${category.name}`} className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {formOpen && (
        <CategoryForm
          key={formCategory?.id || "new-category"}
          category={formCategory}
          saving={saving}
          onClose={() => {
            setFormOpen(false);
            setFormCategory(null);
          }}
          onSave={saveCategory}
        />
      )}
      {viewCategory && (
        <CategoryDetails
          category={viewCategory}
          onClose={() => setViewCategory(null)}
          onEdit={() => openEditForm(viewCategory)}
        />
      )}
    </div>
  );
}

export default Categories;
