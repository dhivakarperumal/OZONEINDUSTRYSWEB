import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Eye,
  FileDown,
  FileUp,
  LayoutGrid,
  List,
  LoaderCircle,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import * as XLSX from "xlsx";
import api from "../../api";

const pageSizeOptions = [5, 10, 20, 50, 100];
const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

function formatCurrency(value) {
  return currencyFormatter.format(Number(value));
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(date);
}

function normalizeColumnName(value) {
  return String(value ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function getColumnValue(row, aliases) {
  const normalizedAliases = new Set(aliases.map(normalizeColumnName));
  const entry = Object.entries(row).find(([key]) =>
    normalizedAliases.has(normalizeColumnName(key)),
  );
  return entry?.[1] ?? "";
}

function ProductForm({ product, nextProductId, saving, onClose, onSave }) {
  const [productName, setProductName] = useState(product?.productName || "");
  const [squareFitPrice, setSquareFitPrice] = useState(
    product?.squareFitPrice ?? "",
  );

  const handleSubmit = (event) => {
    event.preventDefault();
    onSave({ productName: productName.trim(), squareFitPrice });
  };

  return (
    <section
      aria-labelledby="quotation-product-form-title"
      className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.05)]"
    >
      <header className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:px-7">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            <CircleDollarSign className="h-3.5 w-3.5" />
            Quotation Price List
          </p>
          <h2
            id="quotation-product-form-title"
            className="mt-0.5 truncate text-lg font-extrabold"
          >
            {product ? "Edit Quotation Product" : "Add Quotation Product"}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          aria-label="Close form"
          className="shrink-0 rounded-xl border border-white/15 bg-white/10 p-2 text-white/85 transition hover:bg-white/20 hover:text-white disabled:opacity-50"
        >
          <X className="h-4 w-4" />
        </button>
      </header>

        <form onSubmit={handleSubmit} className="space-y-5 px-5 py-6 sm:px-7">
          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-slate-600">Product ID</span>
            <input
              value={product?.productId || nextProductId}
              readOnly
              aria-label="Automatically generated product ID"
              className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 font-mono text-sm font-bold text-slate-500"
            />
            <span className="block text-[11px] text-slate-400">
              {product
                ? "Product IDs cannot be changed."
                : "The server confirms the next available ID when saved."}
            </span>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-slate-600">
              Product Name <span className="text-rose-600">*</span>
            </span>
            <input
              autoFocus
              type="text"
              value={productName}
              onChange={(event) => setProductName(event.target.value)}
              maxLength={150}
              required
              placeholder="e.g., Pleated Mosquito Mesh System"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-slate-600">
              Square Feet Price (₹) <span className="text-rose-600">*</span>
            </span>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                ₹
              </span>
              <input
                type="number"
                value={squareFitPrice}
                onChange={(event) => setSquareFitPrice(event.target.value)}
                min="0"
                max="99999999.99"
                step="0.01"
                inputMode="decimal"
                required
                placeholder="0.00"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-8 pr-4 text-sm font-semibold text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
              />
            </div>
            <span className="block text-[11px] text-slate-400">
              Enter a non-negative amount, up to two decimal places.
            </span>
          </label>

          <footer className="flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !productName.trim() || squareFitPrice === ""}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#081A59] to-[#0B3B8C] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              {product ? "Save Changes" : "Create Product"}
            </button>
          </footer>
        </form>
    </section>
  );
}

function ProductDetails({ product, loading, onClose, onEdit }) {
  return createPortal((
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="quotation-product-details-title"
        className="flex w-full flex-col overflow-hidden rounded-t-3xl border border-slate-200/80 bg-white shadow-2xl sm:max-w-lg sm:rounded-3xl"
      >
        <header className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:px-7">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-300">
              <Tag className="h-3.5 w-3.5" />
              {product?.productId || "Product Details"}
            </p>
            <h2
              id="quotation-product-details-title"
              className="mt-0.5 truncate text-lg font-extrabold"
            >
              {product?.productName || "Quotation Product"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="shrink-0 rounded-xl border border-white/15 bg-white/10 p-2 text-white/85 transition hover:bg-white/20 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {loading ? (
          <div className="flex min-h-48 items-center justify-center gap-3 text-sm font-semibold text-slate-500">
            <LoaderCircle className="h-5 w-5 animate-spin text-[#08C98B]" />
            Loading product details...
          </div>
        ) : product ? (
          <>
            <dl className="grid gap-3 p-5 sm:grid-cols-2 sm:p-6">
              {[
                ["Product ID", product.productId],
                ["Record ID", `#${product.id}`],
                ["Product Name", product.productName],
                ["Square Feet Price", formatCurrency(product.squareFitPrice)],
                ["Last Updated", formatDate(product.updatedAt)],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5"
                >
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {label}
                  </dt>
                  <dd className="mt-1 break-words text-sm font-extrabold text-[#081A59]">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
            <footer className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/80 px-5 py-3.5 sm:px-6">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => onEdit(product)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#081A59] to-[#0B3B8C] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:shadow-md"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Product
              </button>
            </footer>
          </>
        ) : null}
      </section>
    </div>
  ), document.body);
}

export default function QuotationProducts() {
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 10,
    total: 0,
    totalPages: 0,
  });
  const [nextProductId, setNextProductId] = useState("PR001");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [viewMode, setViewMode] = useState("table");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [formProduct, setFormProduct] = useState(undefined);
  const [saving, setSaving] = useState(false);
  const [viewingProduct, setViewingProduct] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const requestId = useRef(0);
  const detailsRequestId = useRef(0);
  const importFileRef = useRef(null);
  const productFormRef = useRef(null);

  const loadProducts = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        search: search.trim(),
        sort,
        page: String(page),
        pageSize: String(pageSize),
      });
      const { data } = await api.get(
        `/api/quotationproducts?${params.toString()}`,
      );
      if (!Array.isArray(data?.products) || !data?.pagination) {
        throw new Error("The quotation products response was invalid.");
      }
      if (currentRequestId === requestId.current) {
        setProducts(data.products);
        setPagination(data.pagination);
        setNextProductId(data.nextProductId || "PR001");
      }
    } catch (requestError) {
      if (currentRequestId === requestId.current) {
        setError(requestError.message || "Could not load quotation products.");
      }
    } finally {
      if (currentRequestId === requestId.current) setLoading(false);
    }
  }, [page, pageSize, search, sort]);

  useEffect(() => {
    const timeout = window.setTimeout(loadProducts, 200);
    return () => {
      window.clearTimeout(timeout);
      requestId.current += 1;
    };
  }, [loadProducts]);

  useEffect(() => {
    if (formProduct !== undefined) {
      productFormRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [formProduct]);

  const handleSearch = (value) => {
    setSearch(value);
    setPage(1);
  };

  const hasFilters = Boolean(search.trim() || sort !== "newest" || pageSize !== 10);

  const resetFilters = () => {
    setSearch("");
    setSort("newest");
    setPageSize(10);
    setPage(1);
  };

  const averagePrice = useMemo(() => {
    if (!products.length) return 0;
    const total = products.reduce(
      (sum, item) => sum + (Number(item.squareFitPrice) || 0),
      0,
    );
    return total / products.length;
  }, [products]);

  const saveProduct = async (fields) => {
    setSaving(true);
    try {
      if (formProduct) {
        await api.put(`/api/quotationproducts/${formProduct.id}`, fields);
        toast.success("Quotation product updated.");
      } else {
        const { data } = await api.post("/api/quotationproducts", fields);
        toast.success(`Quotation product ${data.product.productId} created.`);
      }
      setFormProduct(undefined);
      await loadProducts();
    } catch (requestError) {
      toast.error(requestError.message || "Could not save quotation product.");
    } finally {
      setSaving(false);
    }
  };

  const importProducts = async (file) => {
    setImporting(true);
    try {
      const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) throw new Error("The selected file has no worksheet.");

      const rows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheetName], {
        defval: "",
      });
      if (!rows.length) throw new Error("The selected file contains no products.");

      const validRows = [];
      const rowErrors = [];
      rows.forEach((row, index) => {
        const productName = String(
          getColumnValue(row, ["Product Name", "Name"]),
        ).trim();
        const rawPrice = getColumnValue(row, [
          "Square Feet Price",
          "Sq.ft Price",
          "Price per Sq Ft",
          "squareFitPrice",
        ]);
        const priceText = String(rawPrice).trim();
        const squareFitPrice = Number(priceText);
        const rowNumber = index + 2;

        if (!productName || productName.length > 150) {
          rowErrors.push(`Row ${rowNumber}: product name is required (max 150 characters).`);
        } else if (!/^\d+(?:\.\d{1,2})?$/.test(priceText) ||
          !Number.isFinite(squareFitPrice) ||
          squareFitPrice > 99999999.99) {
          rowErrors.push(`Row ${rowNumber}: enter a price from 0 to 99,999,999.99 with up to 2 decimals.`);
        } else {
          validRows.push({ rowNumber, productName, squareFitPrice });
        }
      });

      let importedCount = 0;
      for (const row of validRows) {
        try {
          await api.post("/api/quotationproducts", {
            productName: row.productName,
            squareFitPrice: String(row.squareFitPrice),
          });
          importedCount += 1;
        } catch (requestError) {
          rowErrors.push(
            `Row ${row.rowNumber}: ${requestError.message || "could not be imported."}`,
          );
        }
      }

      if (importedCount > 0) {
        toast.success(`${importedCount} quotation product${importedCount === 1 ? "" : "s"} imported.`);
        await loadProducts();
      }
      if (rowErrors.length > 0) {
        const errorSummary = rowErrors.slice(0, 3).join(" ");
        const remainingCount = rowErrors.length - 3;
        toast.error(
          `${rowErrors.length} row${rowErrors.length === 1 ? "" : "s"} could not be imported. ${errorSummary}${remainingCount > 0 ? ` And ${remainingCount} more.` : ""}`,
          { duration: 8000 },
        );
      } else if (importedCount === 0) {
        toast.error("No quotation products were imported.");
      }
    } catch (importError) {
      toast.error(importError.message || "Could not read the selected import file.");
    } finally {
      setImporting(false);
      if (importFileRef.current) importFileRef.current.value = "";
    }
  };

  const exportProducts = async (format) => {
    setExporting(true);
    try {
      const allProducts = [];
      let totalPages = 1;
      for (let currentPage = 1; currentPage <= totalPages; currentPage += 1) {
        const params = new URLSearchParams({
          search: search.trim(),
          sort,
          page: String(currentPage),
          pageSize: "100",
        });
        const { data } = await api.get(
          `/api/quotationproducts?${params.toString()}`,
        );
        if (!Array.isArray(data?.products) || !data?.pagination) {
          throw new Error("The quotation products response was invalid.");
        }
        allProducts.push(...data.products);
        totalPages = data.pagination.totalPages;
      }
      if (allProducts.length === 0) {
        toast.error("There are no quotation products to export.");
        return;
      }

      const exportRows = allProducts.map((product) => ({
        "Product ID": product.productId,
        "Product Name": product.productName,
        "Square Feet Price (₹)": Number(product.squareFitPrice),
      }));
      const worksheet = XLSX.utils.json_to_sheet(exportRows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Quotation Products");
      const fileDate = new Date().toISOString().slice(0, 10);
      XLSX.writeFile(
        workbook,
        `quotation-products-${fileDate}.${format}`,
        format === "csv" ? { bookType: "csv" } : undefined,
      );
      toast.success(`${allProducts.length} quotation products exported.`);
    } catch (exportError) {
      toast.error(exportError.message || "Could not export quotation products.");
    } finally {
      setExporting(false);
    }
  };

  const handleImportFileChange = (event) => {
    const file = event.target.files?.[0];
    if (file) importProducts(file);
  };

  const openProductDetails = async (product) => {
    const currentDetailsRequestId = ++detailsRequestId.current;
    setViewingProduct(product);
    setLoadingDetails(true);
    try {
      const { data } = await api.get(`/api/quotationproducts/${product.id}`);
      if (currentDetailsRequestId === detailsRequestId.current) {
        setViewingProduct(data.product);
      }
    } catch (requestError) {
      if (currentDetailsRequestId === detailsRequestId.current) {
        setViewingProduct(null);
        toast.error(requestError.message || "Could not load product details.");
      }
    } finally {
      if (currentDetailsRequestId === detailsRequestId.current) {
        setLoadingDetails(false);
      }
    }
  };

  const deleteProduct = async (product) => {
    if (
      !window.confirm(
        `Delete "${product.productName}" (${product.productId})? This cannot be undone.`,
      )
    ) {
      return;
    }
    try {
      await api.delete(`/api/quotationproducts/${product.id}`);
      toast.success("Quotation product deleted.");
      if (products.length === 1 && page > 1) setPage((current) => current - 1);
      else await loadProducts();
    } catch (requestError) {
      toast.error(requestError.message || "Could not delete quotation product.");
    }
  };

  const firstItem =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pageSize + 1;
  const lastItem = Math.min(pagination.page * pageSize, pagination.total);

  const summaryCards = [
    {
      label: "Total Products",
      value: pagination.total.toLocaleString("en-IN"),
      subtitle: `${products.length} displayed on page ${pagination.page}`,
      badge: "Price List",
      icon: Package,
      cardBg: "from-[#081A59] via-[#102E7A] to-[#1D4ED8] border-[#38B6FF]/30 shadow-blue-950/20",
      glowClass: "bg-[#38B6FF]/35",
      dotClass: "bg-[#38B6FF]",
    },
    {
      label: "Next Product ID",
      value: nextProductId,
      subtitle: "Auto-assigned on new product",
      badge: "Auto ID",
      icon: Tag,
      cardBg: "from-[#064E3B] via-[#047857] to-[#08C98B] border-emerald-300/30 shadow-emerald-950/20",
      glowClass: "bg-emerald-200/30",
      dotClass: "bg-[#6EE7B7]",
    },
    {
      label: "Avg Sq.ft Rate",
      value: formatCurrency(averagePrice),
      subtitle: "Mean rate on current page",
      badge: "Pricing",
      icon: CircleDollarSign,
      cardBg: "from-[#78350F] via-[#B45309] to-[#F59E0B] border-amber-300/30 shadow-amber-950/20",
      glowClass: "bg-amber-200/30",
      dotClass: "bg-amber-200",
    },
  ];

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
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" />
              Quotation Pricing
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Quotation Price List
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-blue-100/80">
              Manage per sq.ft pricing items used across customer quotations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={loadProducts}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setFormProduct(null)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] shadow-lg shadow-emerald-950/25 transition hover:-translate-y-0.5 hover:bg-[#34D399]"
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} />
              <span>Add Product</span>
            </button>
          </div>
        </div>
      </section>

      {/* Rich Gradient Summary Cards */}
      <section aria-label="Quotation product summary" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.label}
              className={`group relative isolate flex flex-col justify-between overflow-hidden rounded-2xl border bg-gradient-to-br ${card.cardBg} p-5 text-white shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl`}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -right-8 -top-8 -z-10 h-28 w-28 rounded-full blur-2xl ${card.glowClass}`}
              />
              <Icon
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-3 right-3 -z-10 h-20 w-20 text-white/[0.08] transition-transform duration-300 group-hover:scale-110"
              />

              <div className="flex items-center justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/25 bg-white/15 text-white shadow-inner backdrop-blur-md">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white">
                  <span className={`h-1.5 w-1.5 rounded-full ${card.dotClass}`} />
                  {card.badge}
                </span>
              </div>

              <div className="mt-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/75">
                  {card.label}
                </p>
                <p className="mt-1 truncate text-2xl font-black tracking-tight text-white tabular-nums sm:text-3xl">
                  {card.value}
                </p>
                <p className="mt-1 truncate text-xs font-medium text-white/75">{card.subtitle}</p>
              </div>
            </article>
          );
        })}
      </section>

      {/* Standalone Filter & Search Bar */}
      <section
        aria-label="Search and sort quotation products"
        className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center sm:justify-between"
      >
        {/* Left: Search */}
        <label className="relative block w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(event) => handleSearch(event.target.value)}
            placeholder="Search product ID or name..."
            aria-label="Search by product ID or product name"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-8 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
          />
          {search && (
            <button
              type="button"
              onClick={() => handleSearch("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </label>

        {/* Right: Reset, Sort Select, Rows Select & View Switch */}
        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <input
            ref={importFileRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleImportFileChange}
            className="hidden"
            aria-label="Import quotation products"
          />
          <button
            type="button"
            onClick={() => importFileRef.current?.click()}
            disabled={importing || exporting}
            title="Import CSV or Excel with Product Name and Square Feet Price columns"
            aria-label="Import CSV or Excel with Product Name and Square Feet Price columns"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {importing ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <FileUp className="h-4 w-4 text-emerald-600" />
            )}
            {importing ? "Importing..." : "Import"}
          </button>
          <button
            type="button"
            onClick={() => exportProducts("xlsx")}
            disabled={importing || exporting}
            title="Export all matching products to Excel"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {exporting ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <FileDown className="h-4 w-4 text-sky-600" />
            )}
            Excel
          </button>
          <button
            type="button"
            onClick={() => exportProducts("csv")}
            disabled={importing || exporting}
            title="Export all matching products to CSV"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileDown className="h-4 w-4 text-sky-600" />
            CSV
          </button>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-3.5 w-3.5" />
              Reset
            </button>
          )}

          <label className="relative block">
            <span className="sr-only">Sort order</span>
            <select
              value={sort}
              onChange={(event) => {
                setSort(event.target.value);
                setPage(1);
              }}
              aria-label="Sort order"
              className="appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-3 pr-8 text-xs font-bold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </label>

          <label className="relative block">
            <span className="sr-only">Rows per page</span>
            <select
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setPage(1);
              }}
              aria-label="Rows per page"
              className="appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-3 pr-8 text-xs font-bold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
            >
              {pageSizeOptions.map((option) => (
                <option key={option} value={option}>
                  {option} rows
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </label>

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-label="Table view"
              title="Table view"
              className={`rounded-lg p-1.5 transition ${
                viewMode === "table"
                  ? "bg-white text-[#081A59] shadow-xs"
                  : "text-slate-400 hover:text-slate-700"
              }`}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Card view"
              title="Card view"
              className={`rounded-lg p-1.5 transition ${
                viewMode === "grid"
                  ? "bg-white text-[#081A59] shadow-xs"
                  : "text-slate-400 hover:text-slate-700"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {formProduct !== undefined && (
        <div ref={productFormRef} className="scroll-mt-24">
          <ProductForm
            key={formProduct?.id ?? "new"}
            product={formProduct}
            nextProductId={nextProductId}
            saving={saving}
            onClose={() => {
              if (!saving) setFormProduct(undefined);
            }}
            onSave={saveProduct}
          />
        </div>
      )}

      {error ? (
        <section
          role="alert"
          className="flex flex-col items-center rounded-2xl border border-rose-100 bg-white px-6 py-16 text-center shadow-sm"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-800">
            Could not load quotation products
          </h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">{error}</p>
          <button
            type="button"
            onClick={loadProducts}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#081A59] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#102E7A]"
          >
            <RefreshCw className="h-4 w-4" />
            Try Again
          </button>
        </section>
      ) : loading && products.length === 0 ? (
        <div
          role="status"
          className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-white text-sm font-semibold text-slate-500"
        >
          <LoaderCircle className="h-7 w-7 animate-spin text-[#08C98B]" />
          <span>Loading quotation products...</span>
        </div>
      ) : products.length === 0 ? (
        <section className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center shadow-sm">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <CircleDollarSign className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-base font-bold text-[#081A59]">
            {search ? "No matching products" : "No quotation products yet"}
          </h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            {search
              ? "Try searching with another product ID or name."
              : "Add a product to start building your quotation price list."}
          </p>
          {search ? (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
            >
              Reset filters
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setFormProduct(null)}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] shadow-sm transition hover:bg-[#34D399]"
            >
              <Plus className="h-4 w-4" />
              Add First Product
            </button>
          )}
        </section>
      ) : (
        <>
          {viewMode === "grid" ? (
            <section
              aria-label="Quotation product cards"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
            >
              {products.map((product, index) => {
                const serialNumber = (pagination.page - 1) * pageSize + index + 1;
                return (
                  <article
                    key={product.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="inline-block rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-bold text-[#081A59]">
                            S No. {serialNumber} · {product.productId}
                          </span>
                          <h2 className="mt-2 truncate text-base font-extrabold text-[#081A59]">
                            {product.productName}
                          </h2>
                        </div>
                        <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-extrabold text-[#059669] ring-1 ring-emerald-200/80 tabular-nums">
                          {formatCurrency(product.squareFitPrice)}
                        </span>
                      </div>

                      <p className="mt-3 font-mono text-[11px] font-bold text-slate-400">
                        Record #{product.id}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-end gap-1.5 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => openProductDetails(product)}
                        aria-label={`View ${product.productName}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-sky-300 hover:bg-sky-50"
                      >
                        <Eye className="h-3.5 w-3.5 text-[#38B6FF]" />
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormProduct(product)}
                        aria-label={`Edit ${product.productName}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-emerald-300 hover:bg-emerald-50"
                      >
                        <Pencil className="h-3.5 w-3.5 text-[#059669]" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteProduct(product)}
                        aria-label={`Delete ${product.productName}`}
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>
          ) : (
            <section className="max-h-[65vh] overflow-auto rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
              <table className="w-full min-w-[820px] border-collapse text-left">
                  <thead className="sticky top-0 z-10">
                    <tr className="border-b-2 border-[#08C98B]/40 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] text-[11px] font-bold uppercase tracking-wider text-sky-100">
                      <th scope="col" className="w-16 px-4 py-4 text-center text-white">
                        S No
                      </th>
                      <th scope="col" className="px-4 py-4 text-white">
                        Product ID
                      </th>
                      <th scope="col" className="px-4 py-4 text-white">
                        Product Name
                      </th>
                      <th scope="col" className="px-4 py-4 text-right">
                        Sq.ft Price (₹)
                      </th>
                      <th scope="col" className="px-5 py-4 text-right text-white">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {products.map((product, index) => {
                      const serialNumber = (pagination.page - 1) * pageSize + index + 1;
                      return (
                        <tr
                          key={product.id}
                          className="text-sm text-slate-700 transition hover:bg-slate-50/80"
                        >
                          <td className="whitespace-nowrap px-4 py-4 text-center text-xs font-bold tabular-nums text-slate-500">
                            {serialNumber}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4">
                            <span className="inline-block rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-[#081A59]">
                              {product.productId}
                            </span>
                          </td>
                          <td className="max-w-[280px] px-4 py-4">
                            <span className="block truncate font-bold text-[#081A59]">
                              {product.productName}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-right">
                            <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-extrabold text-[#059669] ring-1 ring-emerald-200/80 tabular-nums">
                              {formatCurrency(product.squareFitPrice)}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openProductDetails(product)}
                                aria-label={`View ${product.productName}`}
                                title="View product"
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-sky-300 hover:bg-sky-50"
                              >
                                <Eye className="h-3.5 w-3.5 text-[#38B6FF]" />
                                View
                              </button>
                              <button
                                type="button"
                                onClick={() => setFormProduct(product)}
                                aria-label={`Edit ${product.productName}`}
                                title="Edit product"
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-emerald-300 hover:bg-emerald-50"
                              >
                                <Pencil className="h-3.5 w-3.5 text-[#059669]" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteProduct(product)}
                                aria-label={`Delete ${product.productName}`}
                                title="Delete product"
                                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
              </table>
            </section>
          )}

          {/* Pagination Footer */}
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-3 text-xs text-slate-500 shadow-[0_2px_10px_rgba(15,23,42,0.02)] sm:flex-row sm:items-center sm:justify-between">
            <p className="font-medium text-slate-500">
              Showing{" "}
              <strong className="font-bold text-[#081A59]">{firstItem}–{lastItem}</strong>{" "}
              of{" "}
              <strong className="font-bold text-[#081A59]">{pagination.total}</strong>{" "}
              products
            </p>
            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1 || loading}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-white hover:text-[#081A59] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <span className="min-w-24 text-center text-xs font-bold tabular-nums text-[#081A59]">
                Page {pagination.page} of {Math.max(pagination.totalPages, 1)}
              </span>
              <button
                type="button"
                onClick={() =>
                  setPage((current) =>
                    Math.min(pagination.totalPages, current + 1),
                  )
                }
                disabled={page >= pagination.totalPages || loading}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-white hover:text-[#081A59] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </>
      )}

      {viewingProduct && (
        <ProductDetails
          product={viewingProduct}
          loading={loadingDetails}
          onClose={() => {
            detailsRequestId.current += 1;
            setViewingProduct(null);
            setLoadingDetails(false);
          }}
          onEdit={(product) => {
            setViewingProduct(null);
            setFormProduct(product);
          }}
        />
      )}
    </div>
  );
}
