import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import {
  Archive,
  BarChart3,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  LoaderCircle,
  Mail,
  MessageCircle,
  Package,
  RefreshCw,
  Search,
  Share2,
  ShieldAlert,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import api from "../api";
import {
  formatCompactCurrency,
  formatCurrency,
  getMonthlyQuotationData,
  getQuotationAmount,
} from "./Quotation/QuotationChartUtils.js";

const emptyReport = {
  products: [],
  categories: [],
  gallery: [],
  services: [],
  customers: [],
  quotations: [],
  reviews: {
    totalReviews: 0,
    averageRating: 0,
    pendingReviews: 0,
    approvedReviews: 0,
    rejectedReviews: 0,
  },
};

function formatPdfCurrency(value) {
  return `INR ${new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Number(value) || 0)}`;
}

function escapeCsvCell(value) {
  const stringValue = String(value ?? "");
  if (/[",\r\n]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(date);
}

function getTopCustomers(quotations) {
  const customerTotals = new Map();
  for (const quotation of quotations) {
    const name = quotation.customerName?.trim() || "Unnamed customer";
    const enteredMobile = quotation.customerMobile?.trim() || "";
    const normalizedMobile =
      /^0\d{10}$/.test(enteredMobile) ? enteredMobile.slice(1) : enteredMobile;
    const key = /^\d{10}$/.test(normalizedMobile)
      ? `mobile:${normalizedMobile}`
      : `name:${name.toLocaleLowerCase()}`;
    const customer = customerTotals.get(key) || {
      label: name,
      amount: 0,
      quotationCount: 0,
    };
    customer.amount += getQuotationAmount(quotation);
    customer.quotationCount += 1;
    customerTotals.set(key, customer);
  }

  return [...customerTotals.entries()]
    .sort(([, left], [, right]) => right.amount - left.amount)
    .slice(0, 5)
    .map(([key, customer]) => ({
      ...customer,
      key,
      detail: `${customer.quotationCount} quotation${customer.quotationCount === 1 ? "" : "s"}`,
    }));
}

function getTopQuotedItems(quotations) {
  const itemTotals = new Map();
  for (const quotation of quotations) {
    for (const item of Array.isArray(quotation.items) ? quotation.items : []) {
      const label = item.systemType?.trim() || "Other";
      const total = itemTotals.get(label) || { label, amount: 0, quantity: 0 };
      const amount = Number(item.amount);
      const quantity = Number(item.quantity);
      total.amount += Number.isFinite(amount) && amount > 0 ? amount : 0;
      total.quantity += Number.isFinite(quantity) && quantity > 0 ? quantity : 0;
      itemTotals.set(label, total);
    }
  }

  return [...itemTotals.values()]
    .sort((left, right) => right.amount - left.amount)
    .slice(0, 5)
    .map((item) => ({
      ...item,
      key: item.label,
      detail: `${item.quantity.toLocaleString("en-IN")} units quoted`,
    }));
}

function StatusBadge({ value }) {
  const normalized = String(value || "").trim();
  const isPositive = normalized === "Active" || normalized === "Completed";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
        isPositive
          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
          : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isPositive ? "bg-emerald-500" : "bg-slate-400"
        }`}
      />
      {normalized || "Unknown"}
    </span>
  );
}

function ReportTable({ title, subtitle, columns, rows, emptyMessage, emptyIcon: EmptyIcon = FileText }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <h2 className="text-base font-extrabold tracking-tight text-[#081A59] sm:text-lg">
            {title}
          </h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600 tabular-nums">
            {rows.length}
          </span>
        </div>
        <p className="text-xs font-medium text-slate-500">{subtitle}</p>
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <EmptyIcon className="h-7 w-7" />
          </span>
          <h3 className="mt-4 text-base font-bold text-[#081A59]">No records found</h3>
          <p className="mt-1 max-w-sm text-sm text-slate-500">{emptyMessage}</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table aria-label={title} className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b-2 border-[#08C98B]/40 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] text-[11px] font-bold uppercase tracking-wider text-sky-100">
                <th scope="col" className="w-16 px-4 py-4 text-center text-white">
                  S No
                </th>
                {columns.map((column) => (
                  <th
                    key={column.key}
                    scope="col"
                    className={`whitespace-nowrap px-4 py-4 ${
                      column.align === "right" ? "text-right" : ""
                    }`}
                  >
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row, index) => (
                <tr key={row.id} className="text-sm text-slate-700 transition hover:bg-slate-50/80">
                  <td className="whitespace-nowrap px-4 py-4 text-center text-xs font-bold text-slate-500 tabular-nums">
                    {index + 1}
                  </td>
                  {columns.map((column) => {
                    const value = row[column.key];
                    if (column.type === "code") {
                      return (
                        <td key={column.key} className="whitespace-nowrap px-4 py-4">
                          <span className="inline-block rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-[#081A59]">
                            {value || "—"}
                          </span>
                        </td>
                      );
                    }
                    if (column.type === "primary") {
                      return (
                        <td key={column.key} className="whitespace-nowrap px-4 py-4 font-bold text-[#081A59]">
                          {value || "—"}
                        </td>
                      );
                    }
                    if (column.type === "status") {
                      return (
                        <td key={column.key} className="whitespace-nowrap px-4 py-4">
                          <StatusBadge value={value} />
                        </td>
                      );
                    }
                    if (column.type === "amount") {
                      return (
                        <td key={column.key} className="whitespace-nowrap px-4 py-4 text-right font-extrabold text-[#081A59] tabular-nums">
                          {value || "—"}
                        </td>
                      );
                    }
                    if (column.type === "pill") {
                      return (
                        <td key={column.key} className="whitespace-nowrap px-4 py-4 text-xs">
                          {value && value !== "—" ? (
                            <span className="inline-flex rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 ring-1 ring-sky-200/80">
                              {value}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      );
                    }
                    return (
                      <td
                        key={column.key}
                        className={`whitespace-nowrap px-4 py-4 text-xs font-medium text-slate-600 ${
                          column.align === "right" ? "text-right" : ""
                        }`}
                      >
                        {value ?? "—"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function GradientSummaryCard({ card }) {
  const Icon = card.icon;
  return (
    <button
      type="button"
      onClick={card.onClick}
      className={`group relative isolate flex flex-col justify-between overflow-hidden rounded-2xl border bg-gradient-to-br ${card.cardBg} p-5 text-left text-white shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
        card.selected ? "ring-2 ring-white/70 ring-offset-2 ring-offset-[#F4F7FB]" : ""
      }`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -right-8 -top-8 -z-10 h-28 w-28 rounded-full blur-2xl ${card.glowClass}`}
      />
      <Icon
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-3 right-3 -z-10 h-20 w-20 text-white/[0.08] transition-transform duration-300 group-hover:scale-110"
      />

      <div className="flex w-full items-center justify-between gap-3">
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
        <p className="mt-1 text-3xl font-black tracking-tight text-white tabular-nums">
          {card.value}
        </p>
        <p className="mt-1 truncate text-xs font-medium text-white/75">{card.note}</p>
      </div>
    </button>
  );
}

function ShareReportModal({
  summaryText,
  periodLabel,
  onClose,
  onDownloadPdf,
  onDownloadExcel,
  onDownloadCsv,
}) {
  const [copied, setCopied] = useState(false);
  const canWebShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      toast.success("Report summary copied to clipboard.");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy automatically. Select and copy the summary text.");
    }
  };

  const handleNativeShare = async () => {
    if (!canWebShare) return;
    try {
      await navigator.share({
        title: `Ozone Enterprises Report (${periodLabel})`,
        text: summaryText,
        url: window.location.href,
      });
    } catch (shareError) {
      if (shareError?.name !== "AbortError") {
        toast.error("Could not open device share sheet.");
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-report-title"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:px-7">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              <Share2 className="h-3.5 w-3.5" />
              Share &amp; Export Report
            </p>
            <h2 id="share-report-title" className="mt-0.5 truncate text-lg font-extrabold">
              Ozone Enterprises · {periodLabel}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="shrink-0 rounded-xl border border-white/15 bg-white/10 p-2 text-white/85 transition hover:bg-white/20 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-4 overflow-y-auto p-5 sm:p-6">
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#081A59]">
                Shareable Executive Summary
              </span>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-[#081A59] transition hover:border-[#08C98B] hover:bg-emerald-50"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#059669]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#081A59]" />
                    Copy Text
                  </>
                )}
              </button>
            </div>
            <pre className="max-h-60 overflow-y-auto whitespace-pre-wrap rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 font-sans text-xs leading-relaxed text-slate-700">
              {summaryText}
            </pre>
          </div>

          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Download File to Attach
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={onDownloadPdf}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-[#081A59] transition hover:border-rose-300 hover:bg-rose-50"
              >
                <FileText className="h-4 w-4 text-rose-600" />
                PDF
              </button>
              <button
                type="button"
                onClick={onDownloadExcel}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-[#081A59] transition hover:border-emerald-300 hover:bg-emerald-50"
              >
                <FileSpreadsheet className="h-4 w-4 text-[#059669]" />
                Excel
              </button>
              <button
                type="button"
                onClick={onDownloadCsv}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-[#081A59] transition hover:border-sky-300 hover:bg-sky-50"
              >
                <Download className="h-4 w-4 text-[#0284C7]" />
                CSV
              </button>
            </div>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/80 px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100"
          >
            Close
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(summaryText)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp
            </a>
            <a
              href={`mailto:?subject=${encodeURIComponent(`Ozone Enterprises Business Report (${periodLabel})`)}&body=${encodeURIComponent(summaryText)}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#081A59] transition hover:border-sky-300 hover:bg-sky-50"
            >
              <Mail className="h-3.5 w-3.5 text-[#38B6FF]" />
              Email
            </a>
            {canWebShare && (
              <button
                type="button"
                onClick={() => void handleNativeShare()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#081A59] to-[#0B3B8C] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:shadow-md"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share Now
              </button>
            )}
          </div>
        </footer>
      </section>
    </div>
  );
}

export default function AdminReports() {
  const [report, setReport] = useState(emptyReport);
  const [periodFilter, setPeriodFilter] = useState("All");
  const [activeTab, setActiveTab] = useState("customers");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [
        productResponse,
        categoryResponse,
        galleryResponse,
        serviceResponse,
        reviewResponse,
        customerResponse,
        quotationResponse,
      ] = await Promise.all([
        api.get("/api/admin/products?status=All"),
        api.get("/api/admin/categories?status=All"),
        api.get("/api/admin/gallery?status=All"),
        api.get("/api/admin/services?status=All"),
        api.get("/api/admin/reviews?active=All"),
        api.get("/api/admin/customers"),
        api.get("/api/admin/saved-quotations"),
      ]);

      const products = productResponse.data?.products;
      const categories = categoryResponse.data?.categories;
      const gallery = galleryResponse.data?.gallery;
      const services = serviceResponse.data?.services;
      const reviews = reviewResponse.data?.stats;
      const customers = customerResponse.data?.customers;
      const quotations = quotationResponse.data?.quotations;

      if (
        !Array.isArray(products) ||
        !Array.isArray(categories) ||
        !Array.isArray(gallery) ||
        !Array.isArray(services) ||
        !Array.isArray(customers) ||
        !Array.isArray(quotations) ||
        !reviews
      ) {
        throw new Error("The report data response was invalid.");
      }

      setReport({ products, categories, gallery, services, customers, quotations, reviews });
      setUpdatedAt(new Date());
    } catch (requestError) {
      setError(requestError.message || "Could not load reports.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadReports);
  }, [loadReports]);

  const currentMonthPrefix = useMemo(() => new Date().toISOString().slice(0, 7), []);

  const completedQuotations = useMemo(
    () => report.quotations.filter((quotation) => quotation.status === "Completed"),
    [report.quotations],
  );

  const scopedQuotations = useMemo(() => {
    if (periodFilter === "ThisMonth") {
      return completedQuotations.filter(
        (quotation) =>
          typeof quotation.issueDate === "string" &&
          quotation.issueDate.startsWith(currentMonthPrefix),
      );
    }
    if (periodFilter === "Last6Months") {
      const cutoffDate = new Date();
      cutoffDate.setMonth(cutoffDate.getMonth() - 5);
      cutoffDate.setDate(1);
      const cutoffKey = cutoffDate.toISOString().slice(0, 7);
      return completedQuotations.filter(
        (quotation) =>
          typeof quotation.issueDate === "string" &&
          quotation.issueDate.slice(0, 7) >= cutoffKey,
      );
    }
    return completedQuotations;
  }, [completedQuotations, currentMonthPrefix, periodFilter]);

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return report.customers.filter((customer) => {
      const status = customer.status || "Unknown";
      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "Active" && status === "Active") ||
        (statusFilter === "Inactive" && status !== "Active");
      const matchesQuery =
        !query ||
        [
          customer.customerId,
          customer.customerName,
          customer.mobileNumber,
          customer.email,
          customer.city,
          customer.district,
        ].some((value) => String(value || "").toLowerCase().includes(query));
      return matchesStatus && matchesQuery;
    });
  }, [report.customers, search, statusFilter]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return report.products.filter((product) => {
      const status = product.status || (product.isActive ? "Active" : "Inactive");
      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "Active" && status === "Active") ||
        (statusFilter === "Inactive" && status !== "Active");
      const matchesQuery =
        !query ||
        [product.productId, product.name, product.category, product.badge].some(
          (value) => String(value || "").toLowerCase().includes(query),
        );
      return matchesStatus && matchesQuery;
    });
  }, [report.products, search, statusFilter]);

  const filteredQuotations = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return scopedQuotations;
    return scopedQuotations.filter((quotation) =>
      [
        quotation.quoteNumber,
        quotation.customerName,
        quotation.customerMobile,
        quotation.customerEmail,
      ].some((value) => String(value || "").toLowerCase().includes(query)),
    );
  }, [scopedQuotations, search]);

  const activeProducts = report.products.filter((item) => item.isActive).length;
  const inactiveProducts = report.products.length - activeProducts;
  const activeGallery = report.gallery.filter((item) => item.status === "Active").length;
  const featuredGallery = report.gallery.filter((item) => item.featured).length;
  const activeServices = report.services.filter((item) => item.status === "Active").length;
  const inactiveServices = report.services.length - activeServices;
  const activeCustomers = report.customers.filter((item) => item.status === "Active").length;
  const inactiveCustomers = report.customers.length - activeCustomers;
  const totalQuotationAmount = scopedQuotations.reduce(
    (sum, quotation) => sum + getQuotationAmount(quotation),
    0,
  );
  const averageQuotationAmount =
    scopedQuotations.length > 0 ? totalQuotationAmount / scopedQuotations.length : 0;
  const monthlyQuotationData = useMemo(
    () => getMonthlyQuotationData(completedQuotations),
    [completedQuotations],
  );
  const topCustomers = useMemo(
    () => getTopCustomers(scopedQuotations),
    [scopedQuotations],
  );
  const topQuotedItems = useMemo(
    () => getTopQuotedItems(scopedQuotations),
    [scopedQuotations],
  );

  const periodLabel =
    periodFilter === "ThisMonth"
      ? "This Month"
      : periodFilter === "Last6Months"
        ? "Last 6 Months"
        : "All Time";

  const handleTabSwitch = (nextTab) => {
    setActiveTab(nextTab);
    setSearch("");
    setStatusFilter("All");
  };

  const hasFilters = Boolean(
    search.trim() ||
      (activeTab === "quotations" ? periodFilter !== "All" : statusFilter !== "All"),
  );

  const resetFilters = () => {
    setSearch("");
    if (activeTab === "quotations") {
      setPeriodFilter("All");
    } else {
      setStatusFilter("All");
    }
  };

  const reportTabs = [
    { id: "customers", label: "Customers", count: report.customers.length, icon: Users },
    { id: "products", label: "Products", count: report.products.length, icon: Package },
    { id: "quotations", label: "Quotations", count: scopedQuotations.length, icon: FileText },
  ];

  const summaryCards = {
    customers: [
      {
        label: "Total Customers",
        value: report.customers.length.toLocaleString("en-IN"),
        note: `${filteredCustomers.length} matching current view`,
        badge: "Directory",
        icon: Users,
        cardBg: "from-[#081A59] via-[#102E7A] to-[#1D4ED8] border-[#38B6FF]/30 shadow-blue-950/20",
        glowClass: "bg-[#38B6FF]/35",
        dotClass: "bg-[#38B6FF]",
        onClick: () => setStatusFilter("All"),
        selected: statusFilter === "All",
      },
      {
        label: "Active Customers",
        value: activeCustomers.toLocaleString("en-IN"),
        note: "Verified & active accounts",
        badge: "Active",
        icon: CheckCircle2,
        cardBg: "from-[#064E3B] via-[#047857] to-[#08C98B] border-emerald-300/30 shadow-emerald-950/20",
        glowClass: "bg-emerald-200/30",
        dotClass: "bg-[#6EE7B7]",
        onClick: () => setStatusFilter("Active"),
        selected: statusFilter === "Active",
      },
      {
        label: "Inactive Customers",
        value: inactiveCustomers.toLocaleString("en-IN"),
        note: "Not currently active",
        badge: "Inactive",
        icon: Archive,
        cardBg: "from-[#1E293B] via-[#334155] to-[#475569] border-slate-300/25 shadow-slate-950/20",
        glowClass: "bg-slate-300/20",
        dotClass: "bg-slate-300",
        onClick: () => setStatusFilter("Inactive"),
        selected: statusFilter === "Inactive",
      },
    ],
    products: [
      {
        label: "Total Products",
        value: report.products.length.toLocaleString("en-IN"),
        note: `${filteredProducts.length} matching current view`,
        badge: "Catalog",
        icon: Package,
        cardBg: "from-[#081A59] via-[#102E7A] to-[#1D4ED8] border-[#38B6FF]/30 shadow-blue-950/20",
        glowClass: "bg-[#38B6FF]/35",
        dotClass: "bg-[#38B6FF]",
        onClick: () => setStatusFilter("All"),
        selected: statusFilter === "All",
      },
      {
        label: "Active Products",
        value: activeProducts.toLocaleString("en-IN"),
        note: "Live on storefront",
        badge: "Live",
        icon: CheckCircle2,
        cardBg: "from-[#064E3B] via-[#047857] to-[#08C98B] border-emerald-300/30 shadow-emerald-950/20",
        glowClass: "bg-emerald-200/30",
        dotClass: "bg-[#6EE7B7]",
        onClick: () => setStatusFilter("Active"),
        selected: statusFilter === "Active",
      },
      {
        label: "Inactive Products",
        value: inactiveProducts.toLocaleString("en-IN"),
        note: "Currently archived",
        badge: "Archived",
        icon: Archive,
        cardBg: "from-[#1E293B] via-[#334155] to-[#475569] border-slate-300/25 shadow-slate-950/20",
        glowClass: "bg-slate-300/20",
        dotClass: "bg-slate-300",
        onClick: () => setStatusFilter("Inactive"),
        selected: statusFilter === "Inactive",
      },
    ],
    quotations: [
      {
        label: "Completed Quotations",
        value: scopedQuotations.length.toLocaleString("en-IN"),
        note: `${periodLabel} scope`,
        badge: "Sales",
        icon: FileText,
        cardBg: "from-[#081A59] via-[#102E7A] to-[#1D4ED8] border-[#38B6FF]/30 shadow-blue-950/20",
        glowClass: "bg-[#38B6FF]/35",
        dotClass: "bg-[#38B6FF]",
        onClick: () => setPeriodFilter("All"),
        selected: periodFilter === "All",
      },
      {
        label: "Completed Amount",
        value: formatCompactCurrency(totalQuotationAmount),
        note: `${formatCurrency(totalQuotationAmount)} total value`,
        badge: "Revenue",
        icon: CircleDollarSign,
        cardBg: "from-[#064E3B] via-[#047857] to-[#08C98B] border-emerald-300/30 shadow-emerald-950/20",
        glowClass: "bg-emerald-200/30",
        dotClass: "bg-[#6EE7B7]",
        onClick: () => setPeriodFilter("All"),
        selected: false,
      },
      {
        label: "Average Quote",
        value: formatCompactCurrency(averageQuotationAmount),
        note: `${formatCurrency(averageQuotationAmount)} per completed quote`,
        badge: "Average",
        icon: BarChart3,
        cardBg: "from-[#78350F] via-[#B45309] to-[#F59E0B] border-amber-300/30 shadow-amber-950/20",
        glowClass: "bg-amber-200/30",
        dotClass: "bg-amber-200",
        onClick: () => setPeriodFilter("ThisMonth"),
        selected: periodFilter === "ThisMonth",
      },
    ],
  };

  const fileSuffix =
    periodFilter === "ThisMonth"
      ? "this-month"
      : periodFilter === "Last6Months"
        ? "last-6-months"
        : "all-time";

  const overviewRows = [
    {
      Metric: "Completed Quotations",
      Value: scopedQuotations.length,
      Details: `${periodLabel} scope`,
    },
    {
      Metric: "Completed Quoted Amount",
      Value: formatCurrency(totalQuotationAmount),
      Details: `Avg ${formatCurrency(averageQuotationAmount)} per quote`,
    },
    {
      Metric: "Customer Records",
      Value: report.customers.length,
      Details: `${activeCustomers} active, ${inactiveCustomers} inactive`,
    },
    {
      Metric: "Products",
      Value: report.products.length,
      Details: `${activeProducts} active, ${inactiveProducts} inactive`,
    },
    {
      Metric: "Categories",
      Value: report.categories.length,
      Details: "Product catalog categories",
    },
    {
      Metric: "Services",
      Value: report.services.length,
      Details: `${activeServices} active, ${inactiveServices} inactive`,
    },
    {
      Metric: "Gallery Items",
      Value: report.gallery.length,
      Details: `${activeGallery} active, ${featuredGallery} featured`,
    },
    {
      Metric: "Reviews",
      Value: report.reviews.totalReviews,
      Details: `${Number(report.reviews.averageRating || 0).toFixed(1)} avg | ${report.reviews.approvedReviews} approved, ${report.reviews.pendingReviews} pending, ${report.reviews.rejectedReviews} rejected`,
    },
  ];

  const exportExcel = () => {
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(overviewRows), "Overview");
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(
        filteredCustomers.map((customer, index) => ({
          "S No": index + 1,
          "Customer ID": customer.customerId || "",
          Customer: customer.customerName || "",
          Mobile: customer.mobileNumber || "",
          Email: customer.email || "",
          Location:
            [customer.city, customer.district].filter(Boolean).join(", ") ||
            customer.fullAddress ||
            "",
          Status: customer.status || "Unknown",
        })),
      ),
      "Customers",
    );
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(
        filteredProducts.map((product, index) => ({
          "S No": index + 1,
          "Product ID": product.productId || "",
          Product: product.name || "",
          Category: product.category || "",
          Badge: product.badge || "",
          Status: product.status || (product.isActive ? "Active" : "Inactive"),
        })),
      ),
      "Products",
    );
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(
        monthlyQuotationData.map((month) => ({
          Month: month.label,
          Key: month.key,
          Quotations: month.quotationCount,
          "Total Amount (INR)": month.amount,
        })),
      ),
      "Monthly Trend",
    );
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(
        topCustomers.map((customer, index) => ({
          Rank: index + 1,
          Customer: customer.label,
          Quotations: customer.quotationCount,
          "Quoted Amount (INR)": customer.amount,
        })),
      ),
      "Top Customers",
    );
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(
        topQuotedItems.map((item, index) => ({
          Rank: index + 1,
          "System / Item": item.label,
          "Units Quoted": item.quantity,
          "Quoted Amount (INR)": item.amount,
        })),
      ),
      "Most Quoted Items",
    );
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(
        filteredQuotations.map((quotation, index) => ({
          "S No": index + 1,
          "Quote No.": quotation.quoteNumber || "",
          "Issue Date": quotation.issueDate || "",
          Customer: quotation.customerName || "",
          Mobile: quotation.customerMobile || "",
          Email: quotation.customerEmail || "",
          Items: Array.isArray(quotation.items) ? quotation.items.length : 0,
          "Total Amount (INR)": getQuotationAmount(quotation),
        })),
      ),
      "Quotations",
    );
    XLSX.writeFile(workbook, `ozone-reports-${fileSuffix}.xlsx`);
    toast.success("Excel report downloaded.");
  };

  const exportCsv = () => {
    const lines = [
      ["Ozone Enterprises - Analytics Report", `Tab: ${activeTab}`, `Scope: ${periodLabel}`, `Generated: ${new Date().toLocaleString("en-IN")}`],
      [],
      ["SECTION: OVERVIEW"],
      ["Metric", "Value", "Details"],
      ...overviewRows.map((row) => [row.Metric, row.Value, row.Details]),
      [],
      ["SECTION: CUSTOMERS"],
      ["S No", "Customer ID", "Customer", "Mobile", "Email", "Location", "Status"],
      ...filteredCustomers.map((customer, index) => [
        index + 1,
        customer.customerId || "",
        customer.customerName || "",
        customer.mobileNumber || "",
        customer.email || "",
        [customer.city, customer.district].filter(Boolean).join(", ") || customer.fullAddress || "",
        customer.status || "Unknown",
      ]),
      [],
      ["SECTION: PRODUCTS"],
      ["S No", "Product ID", "Product", "Category", "Badge", "Status"],
      ...filteredProducts.map((product, index) => [
        index + 1,
        product.productId || "",
        product.name || "",
        product.category || "",
        product.badge || "",
        product.status || (product.isActive ? "Active" : "Inactive"),
      ]),
      [],
      ["SECTION: COMPLETED QUOTATIONS"],
      ["S No", "Quote No.", "Issue Date", "Customer", "Mobile", "Items", "Total Amount (INR)"],
      ...filteredQuotations.map((quotation, index) => [
        index + 1,
        quotation.quoteNumber || "",
        quotation.issueDate || "",
        quotation.customerName || "",
        quotation.customerMobile || "",
        Array.isArray(quotation.items) ? quotation.items.length : 0,
        getQuotationAmount(quotation),
      ]),
    ];

    const csvContent = `\uFEFF${lines
      .map((row) => row.map((cell) => escapeCsvCell(cell)).join(","))
      .join("\r\n")}`;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `ozone-reports-${fileSuffix}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("CSV report downloaded.");
  };

  const exportPdf = () => {
    const doc = new jsPDF({ orientation: "portrait" });
    doc.setFillColor(8, 26, 89);
    doc.rect(0, 0, 210, 28, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.text("Ozone Enterprises - Reports Overview", 14, 13);
    doc.setFontSize(9);
    doc.setTextColor(190, 235, 225);
    doc.text(
      `View: ${activeTab.toUpperCase()}  |  Period: ${periodLabel}  |  Generated: ${new Date().toLocaleString("en-IN")}`,
      14,
      21,
    );

    autoTable(doc, {
      startY: 34,
      head: [["Summary Metric", "Value", "Details"]],
      body: [
        ["Completed Quotations", String(scopedQuotations.length), periodLabel],
        ["Completed Quoted Revenue", formatPdfCurrency(totalQuotationAmount), `Avg ${formatPdfCurrency(averageQuotationAmount)} / quote`],
        ["Customer Directory", String(report.customers.length), `${activeCustomers} active / ${inactiveCustomers} inactive`],
        ["Products", String(report.products.length), `${activeProducts} active / ${inactiveProducts} inactive`],
        ["Categories", String(report.categories.length), "Catalog categories"],
        ["Services", String(report.services.length), `${activeServices} active / ${inactiveServices} inactive`],
        ["Gallery Items", String(report.gallery.length), `${activeGallery} active / ${featuredGallery} featured`],
        [
          "Reviews",
          String(report.reviews.totalReviews),
          `${Number(report.reviews.averageRating || 0).toFixed(1)}/5 avg (${report.reviews.approvedReviews} approved, ${report.reviews.pendingReviews} pending)`,
        ],
      ],
      styles: { fontSize: 8.5, cellPadding: 2.8 },
      headStyles: { fillColor: [8, 26, 89] },
    });

    if (activeTab === "customers" && filteredCustomers.length > 0) {
      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 8,
        head: [["S No", "Customer ID", "Customer", "Mobile", "Location", "Status"]],
        body: filteredCustomers.map((customer, index) => [
          String(index + 1),
          customer.customerId || "—",
          customer.customerName || "—",
          customer.mobileNumber || "—",
          [customer.city, customer.district].filter(Boolean).join(", ") || customer.fullAddress || "—",
          customer.status || "Unknown",
        ]),
        styles: { fontSize: 8, cellPadding: 2.2 },
        headStyles: { fillColor: [10, 82, 83] },
      });
    } else if (activeTab === "products" && filteredProducts.length > 0) {
      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 8,
        head: [["S No", "Product ID", "Product", "Category", "Badge", "Status"]],
        body: filteredProducts.map((product, index) => [
          String(index + 1),
          product.productId || "—",
          product.name || "—",
          product.category || "—",
          product.badge || "—",
          product.status || (product.isActive ? "Active" : "Inactive"),
        ]),
        styles: { fontSize: 8, cellPadding: 2.2 },
        headStyles: { fillColor: [10, 82, 83] },
      });
    } else if (filteredQuotations.length > 0) {
      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 8,
        head: [["S No", "Quote No.", "Issue Date", "Customer", "Items", "Total Amount"]],
        body: filteredQuotations.map((quotation, index) => [
          String(index + 1),
          quotation.quoteNumber || "—",
          formatDate(quotation.issueDate),
          quotation.customerName || "—",
          String(Array.isArray(quotation.items) ? quotation.items.length : 0),
          formatPdfCurrency(getQuotationAmount(quotation)),
        ]),
        styles: { fontSize: 8, cellPadding: 2.2 },
        headStyles: { fillColor: [10, 82, 83] },
      });
    }

    doc.save(`ozone-reports-${activeTab}-${fileSuffix}.pdf`);
    toast.success("PDF report downloaded.");
  };

  const shareSummaryText = [
    `Ozone Enterprises — Business Report (${periodLabel})`,
    `Generated: ${new Date().toLocaleString("en-IN")}`,
    "",
    `• Completed Quotations: ${scopedQuotations.length.toLocaleString("en-IN")}`,
    `• Completed Amount: ${formatCurrency(totalQuotationAmount)} (Avg: ${formatCurrency(averageQuotationAmount)})`,
    `• Customers: ${report.customers.length} (${activeCustomers} active, ${inactiveCustomers} inactive)`,
    `• Products: ${report.products.length} (${activeProducts} active, ${inactiveProducts} inactive)`,
    `• Categories: ${report.categories.length} | Services: ${report.services.length} (${activeServices} active)`,
    `• Gallery: ${report.gallery.length} (${activeGallery} active, ${featuredGallery} featured)`,
    `• Reviews: ${report.reviews.totalReviews} (${Number(report.reviews.averageRating || 0).toFixed(1)}★ avg, ${report.reviews.pendingReviews} pending)`,
    topCustomers[0]
      ? `• Top Customer: ${topCustomers[0].label} (${formatCurrency(topCustomers[0].amount)})`
      : null,
  ]
    .filter((line) => line !== null)
    .join("\n");

  const exportsDisabled = loading || Boolean(error);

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

        <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" />
              Analytics &amp; Insights
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Reports Overview
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-blue-100/80">
              Review customer records, product status, and completed quotation performance across Ozone Enterprises.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadReports()}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={exportPdf}
              disabled={exportsDisabled}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FileText className="h-4 w-4 text-rose-300" />
              <span>PDF</span>
            </button>
            <button
              type="button"
              onClick={exportExcel}
              disabled={exportsDisabled}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-300" />
              <span>Excel</span>
            </button>
            <button
              type="button"
              onClick={exportCsv}
              disabled={exportsDisabled}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-4 w-4 text-sky-300" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              disabled={exportsDisabled}
              className="inline-flex items-center gap-2 rounded-xl bg-[#08C98B] px-4 py-2.5 text-sm font-bold text-[#04241C] shadow-lg shadow-emerald-950/25 transition hover:-translate-y-0.5 hover:bg-[#34D399] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Share2 className="h-4 w-4" />
              <span>Share</span>
            </button>
          </div>
        </div>
      </section>

      {error ? (
        <section
          role="alert"
          className="flex flex-col items-center rounded-2xl border border-rose-100 bg-white px-6 py-16 text-center shadow-sm"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-800">Could not load reports</h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">{error}</p>
          <button
            type="button"
            onClick={() => void loadReports()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#081A59] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#102E7A]"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        </section>
      ) : loading ? (
        <div
          role="status"
          className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-white text-sm font-semibold text-slate-500 shadow-sm"
        >
          <LoaderCircle className="h-7 w-7 animate-spin text-[#08C98B]" />
          <span>Loading analytics and report metrics...</span>
        </div>
      ) : (
        <>
          {/* Report Category Tabs */}
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center">
            <nav
              role="tablist"
              aria-label="Report categories"
              className="flex flex-wrap gap-1.5"
            >
              {reportTabs.map(({ id, label, count, icon: Icon }) => {
                const isActive = activeTab === id;
                return (
                  <button
                    key={id}
                    id={`reports-tab-${id}`}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-controls="reports-panel"
                    onClick={() => handleTabSwitch(id)}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                      isActive
                        ? "bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-[#081A59]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{label}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${
                        isActive
                          ? "bg-white/20 text-emerald-200"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </nav>

            {updatedAt && (
              <span className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-500 sm:self-auto">
                <CalendarDays className="h-3.5 w-3.5 text-[#059669]" />
                Updated {updatedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
            )}
          </div>

          {/* Rich Gradient Summary Cards */}
          <section
            aria-label={`${activeTab} summary`}
            className="grid grid-cols-1 gap-4 sm:grid-cols-3"
          >
            {summaryCards[activeTab].map((card) => (
              <GradientSummaryCard key={card.label} card={card} />
            ))}
          </section>

          {/* Standalone Filter & Search Bar */}
          <section
            aria-label="Search and filter report records"
            className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center sm:justify-between"
          >
            {/* Left: Search */}
            <label className="relative block w-full sm:w-80">
              <span className="sr-only">Search {activeTab} report</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={
                  activeTab === "customers"
                    ? "Search customer name, ID, mobile, city..."
                    : activeTab === "products"
                      ? "Search product name, ID, category..."
                      : "Search quote no., customer, mobile..."
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-8 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </label>

            {/* Right: Filter Select + Reset */}
            <div className="flex flex-wrap items-center justify-end gap-2.5">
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

              {activeTab === "quotations" ? (
                <label className="relative block">
                  <span className="sr-only">Quotation report period</span>
                  <select
                    value={periodFilter}
                    onChange={(event) => setPeriodFilter(event.target.value)}
                    aria-label="Quotation report period"
                    className="appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-3 pr-8 text-xs font-bold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                  >
                    <option value="All">All Completed Quotations</option>
                    <option value="Last6Months">Last 6 Months</option>
                    <option value="ThisMonth">This Month</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                </label>
              ) : (
                <label className="relative block">
                  <span className="sr-only">Filter by status</span>
                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    aria-label="Filter by status"
                    className="appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-3 pr-8 text-xs font-bold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                </label>
              )}
            </div>
          </section>

          {/* Report Data Table */}
          <section
            id="reports-panel"
            role="tabpanel"
            aria-labelledby={`reports-tab-${activeTab}`}
            tabIndex={0}
            className="outline-none"
          >
            {activeTab === "customers" && (
              <ReportTable
                title="Customers Report"
                subtitle="Directory of registered Ozone Enterprises customer accounts."
                emptyIcon={Users}
                columns={[
                  { key: "customerId", label: "Customer ID", type: "code" },
                  { key: "name", label: "Customer", type: "primary" },
                  { key: "mobile", label: "Mobile" },
                  { key: "email", label: "Email" },
                  { key: "location", label: "Location" },
                  { key: "status", label: "Status", type: "status" },
                ]}
                rows={filteredCustomers.map((customer) => ({
                  id: customer.customerId,
                  customerId: customer.customerId || "—",
                  name: customer.customerName || "—",
                  mobile: customer.mobileNumber || "—",
                  email: customer.email || "—",
                  location:
                    [customer.city, customer.district].filter(Boolean).join(", ") ||
                    customer.fullAddress ||
                    "—",
                  status: customer.status || "Unknown",
                }))}
                emptyMessage={
                  hasFilters
                    ? "Try adjusting your search or status filter."
                    : "No customer records found."
                }
              />
            )}

            {activeTab === "products" && (
              <ReportTable
                title="Products Report"
                subtitle="Catalog inventory, categories, badges, and publication status."
                emptyIcon={Package}
                columns={[
                  { key: "productId", label: "Product ID", type: "code" },
                  { key: "name", label: "Product", type: "primary" },
                  { key: "category", label: "Category", type: "pill" },
                  { key: "badge", label: "Badge" },
                  { key: "status", label: "Status", type: "status" },
                ]}
                rows={filteredProducts.map((product) => ({
                  id: product.id,
                  productId: product.productId || "—",
                  name: product.name || "—",
                  category: product.category || "—",
                  badge: product.badge || "—",
                  status: product.status || (product.isActive ? "Active" : "Inactive"),
                }))}
                emptyMessage={
                  hasFilters
                    ? "Try adjusting your search or status filter."
                    : "No product records found."
                }
              />
            )}

            {activeTab === "quotations" && (
              <ReportTable
                title="Completed Quotations Report"
                subtitle={`Completed customer quotations (${periodLabel}).`}
                emptyIcon={FileText}
                columns={[
                  { key: "quoteNumber", label: "Quotation No.", type: "code" },
                  { key: "date", label: "Date" },
                  { key: "customer", label: "Customer", type: "primary" },
                  { key: "contact", label: "Contact" },
                  { key: "items", label: "Items" },
                  { key: "amount", label: "Amount", type: "amount", align: "right" },
                  { key: "status", label: "Status", type: "status" },
                ]}
                rows={filteredQuotations.map((quotation) => ({
                  id: quotation.id,
                  quoteNumber: quotation.quoteNumber || "—",
                  date: formatDate(quotation.issueDate),
                  customer: quotation.customerName || "—",
                  contact: quotation.customerMobile || quotation.customerEmail || "—",
                  items: Array.isArray(quotation.items) ? quotation.items.length : 0,
                  amount: formatCurrency(getQuotationAmount(quotation)),
                  status: "Completed",
                }))}
                emptyMessage={
                  hasFilters
                    ? "Try adjusting your search or period filter."
                    : "No completed quotations found for this period."
                }
              />
            )}
          </section>
        </>
      )}

      {shareOpen && (
        <ShareReportModal
          summaryText={shareSummaryText}
          periodLabel={periodLabel}
          onClose={() => setShareOpen(false)}
          onDownloadPdf={exportPdf}
          onDownloadExcel={exportExcel}
          onDownloadCsv={exportCsv}
        />
      )}
    </div>
  );
}
