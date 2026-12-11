import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import {
  CalendarDays,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  LayoutGrid,
  List,
  LoaderCircle,
  Plus,
  Printer,
  Pencil,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";
import api from "../../api";
import DateFilter from "../DateFilter/DateFilter.jsx";
import {
  DEFAULT_DATE_RANGE,
  withDateRange,
} from "../DateFilter/dateFilterUtils.js";
import QuotationPrint from "./QuotationPrint";
import {
  findLatestQuotationImages,
  getUnambiguousQuotationImageFallback,
  normalizeQuotationMobile,
} from "./quotationImageUtils.js";

const quotationStatuses = ["Pending", "Follow-up", "Converted", "Completed", "Cancelled"];
const quotationStatusFilters = ["All", "Pending", "Completed"];
const quotationStatusTones = {
  Pending: "border-amber-200 bg-amber-50 text-amber-800 focus:border-amber-400",
  "Follow-up": "border-violet-200 bg-violet-50 text-violet-800 focus:border-violet-400",
  Converted: "border-sky-200 bg-sky-50 text-sky-800 focus:border-sky-400",
  Completed: "border-emerald-200 bg-emerald-50 text-emerald-800 focus:border-emerald-400",
  Cancelled: "border-rose-200 bg-rose-50 text-rose-800 focus:border-rose-400",
};

function normalizePdfColors(document) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Could not prepare colors for the quotation PDF.");

  const normalizedColors = new Map();
  const normalizeColor = (color) => {
    if (!normalizedColors.has(color)) {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = "#000";
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
      normalizedColors.set(
        color,
        `rgba(${red}, ${green}, ${blue}, ${alpha / 255})`,
      );
    }
    return normalizedColors.get(color);
  };
  const normalizeRules = (rules) => {
    for (const rule of rules) {
      if (rule.style) {
        for (const property of Array.from(rule.style)) {
          const value = rule.style.getPropertyValue(property);
          if (value.includes("oklch(")) {
            rule.style.setProperty(
              property,
              value.replace(/oklch\([^)]*\)/gi, normalizeColor),
              rule.style.getPropertyPriority(property),
            );
          }
        }
      }
      if (rule.cssRules) normalizeRules(rule.cssRules);
    }
  };

  for (const stylesheet of document.styleSheets) {
    if (
      stylesheet.href &&
      new URL(stylesheet.href, document.baseURI).origin !== document.location.origin
    ) {
      continue;
    }
    normalizeRules(stylesheet.cssRules);
  }
}

function formatMoney(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(date);
}

function StatusControl({ quotation, onChange, disabled = false }) {
  const status = quotation.status || "Pending";
  const currentStatusIndex = quotationStatuses.indexOf(status);
  const statuses = status === "Completed"
    ? [status]
    : quotationStatuses.slice(currentStatusIndex >= 0 ? currentStatusIndex : 0);
  const isLocked = disabled || status === "Completed";
  return (
    <select
      value={status}
      onChange={(event) => onChange(quotation, event.target.value)}
      disabled={isLocked}
      title={status === "Completed" ? "Completed quotations cannot be changed" : undefined}
      aria-label={`Set status for ${quotation.quoteNumber}`}
      className={`min-w-[132px] rounded-lg border px-2.5 py-1.5 text-xs font-bold outline-none transition disabled:cursor-not-allowed disabled:opacity-60 ${
        quotationStatusTones[status] || quotationStatusTones.Pending
      }`}
    >
      {statuses.map((option) => (
        <option key={option} value={option}>{option}</option>
      ))}
    </select>
  );
}

function FollowUpManagerButton({ onClick, className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 text-xs font-bold text-violet-700 hover:text-violet-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-500 ${className}`}
    >
      <span
        aria-hidden="true"
        className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-violet-600"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-violet-600" />
      </span>
      Manage follow-ups
    </button>
  );
}

function createFollowUpDraft(followUp = {}) {
  const draftId = followUp.id
    ? `existing-${followUp.id}`
    : `new-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return {
    draftId,
    date: followUp.date || "",
    note: followUp.note || "",
  };
}

function FollowUpDetails({ quotation }) {
  const followUps = Array.isArray(quotation.followUps) ? quotation.followUps : [];
  if (followUps.length === 0) return null;
  return (
    <section className="rounded-xl border border-violet-100 bg-violet-50/60 p-3">
      <h3 className="text-[10px] font-bold uppercase tracking-wider text-violet-700">
        Follow-up history
      </h3>
      <ol className="mt-2 space-y-2">
        {followUps.map((followUp, index) => (
          <li
            key={followUp.id || `${followUp.date}-${index}`}
            className="flex items-start gap-2 text-sm text-slate-700"
          >
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-100 text-[10px] font-bold text-violet-700">
              {index + 1}
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-violet-800">{formatDate(followUp.date)}</p>
              {followUp.note && <p className="mt-0.5 whitespace-pre-wrap text-xs">{followUp.note}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function validUntilDate(quotation) {
  if (!quotation.issueDate || !quotation.validDays) return "—";
  const date = new Date(`${quotation.issueDate}T00:00:00`);
  date.setDate(date.getDate() + Number(quotation.validDays));
  return Number.isNaN(date.getTime())
    ? "—"
    : formatDate(date.toISOString().slice(0, 10));
}

export default function QuotationsList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [dateRange, setDateRange] = useState(DEFAULT_DATE_RANGE);
  const [dateFilterResetKey, setDateFilterResetKey] = useState(0);
  const quotationRequestId = useRef(0);
  const requestedStatus = searchParams.get("status");
  const statusFilter = quotationStatusFilters.includes(requestedStatus)
    ? requestedStatus
    : "All";
  const [viewMode, setViewMode] = useState("table");
  const [viewingQuotation, setViewingQuotation] = useState(null);
  const [printQuotation, setPrintQuotation] = useState(null);
  const [downloadQuotation, setDownloadQuotation] = useState(null);
  const [downloadingQuotationId, setDownloadingQuotationId] = useState(null);
  const downloadRootRef = useRef(null);
  const [updatingStatusIds, setUpdatingStatusIds] = useState(() => new Set());
  const [cancellationTarget, setCancellationTarget] = useState(null);
  const [cancellationReason, setCancellationReason] = useState("");
  const [cancellationError, setCancellationError] = useState("");
  const [followUpTarget, setFollowUpTarget] = useState(null);
  const [followUpEntries, setFollowUpEntries] = useState([]);
  const [followUpError, setFollowUpError] = useState("");
  const quotationDateRange = useMemo(
    () => ({ startDate: dateRange.startDate, endDate: dateRange.endDate }),
    [dateRange.endDate, dateRange.startDate],
  );

  const changeStatusFilter = useCallback((status) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set("status", status);
      return next;
    });
  }, [setSearchParams]);

  useEffect(() => {
    if (!printQuotation) return undefined;
    const timer = window.setTimeout(() => window.print(), 150);
    const finishPrint = () => setPrintQuotation(null);
    window.addEventListener("afterprint", finishPrint);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("afterprint", finishPrint);
    };
  }, [printQuotation]);

  useEffect(() => {
    if (!downloadQuotation) return undefined;
    let active = true;

    const downloadPdf = async () => {
      try {
        const element = downloadRootRef.current?.querySelector(".quotation-print");
        if (!element) throw new Error("Quotation PDF content could not be loaded.");

        const canvas = await html2canvas(element, {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
          onclone: (clonedDocument) => {
            normalizePdfColors(clonedDocument);
            const downloadRoot = clonedDocument.querySelector(
              ".quotation-download-root",
            );
            if (!downloadRoot) {
              throw new Error("Quotation PDF content could not be prepared.");
            }
            downloadRoot.style.opacity = "1";
          },
        });
        if (!active) return;

        const margin = 5;
        const pageWidth = 210;
        const imageWidth = pageWidth - margin * 2;
        const imageHeight = imageWidth * (canvas.height / canvas.width);
        const pageHeight = imageHeight + margin * 2;
        const pdf = new jsPDF({
          orientation: pageHeight >= pageWidth ? "portrait" : "landscape",
          unit: "mm",
          format: [pageWidth, pageHeight],
        });
        pdf.addImage(
          canvas.toDataURL("image/png"),
          "PNG",
          margin,
          margin,
          imageWidth,
          imageHeight,
        );

        const filename = String(downloadQuotation.quoteNumber || "quotation")
          .replace(/[^A-Za-z0-9._-]/g, "_");
        pdf.save(`${filename}.pdf`);
      } catch (downloadError) {
        if (active) {
          toast.error(downloadError.message || "Could not download the quotation PDF.");
        }
      } finally {
        if (active) {
          setDownloadQuotation(null);
          setDownloadingQuotationId(null);
        }
      }
    };

    const frame = window.requestAnimationFrame(() => void downloadPdf());
    return () => {
      active = false;
      window.cancelAnimationFrame(frame);
    };
  }, [downloadQuotation]);

  const loadQuotations = useCallback(async () => {
    const requestId = ++quotationRequestId.current;
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get(
        withDateRange("/api/admin/saved-quotations", quotationDateRange),
      );
      if (!Array.isArray(data?.quotations)) {
        throw new Error("The quotations response was invalid.");
      }
      if (requestId === quotationRequestId.current) {
        setQuotations(data.quotations);
      }
    } catch (requestError) {
      if (requestId === quotationRequestId.current) {
        setError(requestError.message || "Could not load quotations.");
      }
    } finally {
      if (requestId === quotationRequestId.current) setLoading(false);
    }
  }, [quotationDateRange]);

  const preparePrintableQuotation = async (quotation) => {
    let printableQuotation = quotation;
    const { data: quotationData } = await api.get("/api/admin/quotations");
    if (!Array.isArray(quotationData?.quotations)) {
      throw new Error("The quotation image response was invalid.");
    }
    const imageMatch =
      findLatestQuotationImages(
        quotationData.quotations,
        normalizeQuotationMobile(quotation.customerMobile),
        quotation.customerName,
        quotation.customerEmail,
      ) ||
      getUnambiguousQuotationImageFallback(quotationData.quotations);
    if (imageMatch) {
      printableQuotation = {
        ...quotation,
        quotationImageUrl: imageMatch.imageUrls[0],
        quotationImageUrls: imageMatch.imageUrls,
        quotationImageCustomerName: imageMatch.customerName,
      };
    }

    const { data: profileData } = await api.get("/api/admin/document-profile");
    if (!profileData?.profile || typeof profileData.profile !== "object") {
      throw new Error("The business document profile response was invalid.");
    }

    return {
      ...printableQuotation,
      profileSnapshot: {
        ...printableQuotation.profileSnapshot,
        logoUrl: profileData.profile.logoUrl || "",
      },
    };
  };

  const handlePrint = async (quotation) => {
    try {
      setPrintQuotation(await preparePrintableQuotation(quotation));
    } catch (requestError) {
      toast.error(requestError.message || "Could not load the quotation for printing.");
    }
  };

  const handleDownload = async (quotation) => {
    if (downloadingQuotationId !== null) return;
    setDownloadingQuotationId(quotation.id);
    try {
      setDownloadQuotation(await preparePrintableQuotation(quotation));
    } catch (requestError) {
      setDownloadingQuotationId(null);
      toast.error(requestError.message || "Could not prepare the quotation PDF.");
    }
  };

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void loadQuotations();
    });
    return () => {
      active = false;
      quotationRequestId.current += 1;
    };
  }, [loadQuotations]);

  const searchFilteredQuotations = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return quotations;
    return quotations.filter((quotation) =>
      [
        quotation.businessCode,
        quotation.quoteNumber,
        quotation.customerName,
        quotation.customerMobile,
        quotation.customerEmail,
      ].some((value) => String(value || "").toLowerCase().includes(query)),
    );
  }, [quotations, search]);

  const filteredQuotations = useMemo(
    () =>
      searchFilteredQuotations.filter(
        (quotation) =>
          statusFilter === "All" || (quotation.status || "Pending") === statusFilter,
      ),
    [searchFilteredQuotations, statusFilter],
  );

  const statusCounts = useMemo(() => {
    const counts = Object.fromEntries(quotationStatusFilters.map((status) => [status, 0]));
    counts.All = searchFilteredQuotations.length;
    for (const quotation of searchFilteredQuotations) {
      const status = quotation.status || "Pending";
      if (Object.hasOwn(counts, status)) counts[status] += 1;
    }
    return counts;
  }, [searchFilteredQuotations]);

  const statusAmounts = useMemo(() => {
    const amounts = Object.fromEntries(
      quotationStatusFilters.map((status) => [status, 0]),
    );
    for (const quotation of searchFilteredQuotations) {
      const status = quotation.status || "Pending";
      const amount = Number(quotation.totalAmount) || 0;
      amounts.All += amount;
      if (Object.hasOwn(amounts, status)) amounts[status] += amount;
    }
    return amounts;
  }, [searchFilteredQuotations]);

  const hasFilters = Boolean(
    search.trim() || dateRange.filter !== "allDates" || statusFilter !== "All",
  );

  const resetFilters = () => {
    setSearch("");
    setDateRange(DEFAULT_DATE_RANGE);
    setDateFilterResetKey((current) => current + 1);
    changeStatusFilter("All");
  };

  const handleDelete = async (quotation) => {
    if (!window.confirm(`Delete ${quotation.quoteNumber}? This cannot be undone.`)) {
      return;
    }
    try {
      await api.delete(`/api/admin/saved-quotations/${quotation.id}`);
      setQuotations((current) =>
        current.filter((item) => item.id !== quotation.id),
      );
      toast.success(`Quotation ${quotation.quoteNumber} deleted.`);
    } catch (requestError) {
      setError(requestError.message || "Could not delete quotation.");
      toast.error(requestError.message || "Could not delete quotation.");
    }
  };

  const openFollowUpDialog = (quotation) => {
    const savedFollowUps = Array.isArray(quotation.followUps) ? quotation.followUps : [];
    setFollowUpTarget(quotation);
    setFollowUpEntries(
      savedFollowUps.length > 0
        ? savedFollowUps.map(createFollowUpDraft)
        : [createFollowUpDraft()],
    );
    setFollowUpError("");
  };

  const closeFollowUpDialog = () => {
    setFollowUpTarget(null);
    setFollowUpEntries([]);
    setFollowUpError("");
  };

  const updateQuotationStatus = async (
    quotation,
    status,
    reason = "",
    followUps = [],
  ) => {
    if (
      !quotationStatuses.includes(status) ||
      quotation.status === "Completed" ||
      (status === (quotation.status || "Pending") && status !== "Follow-up")
    ) {
      return false;
    }

    setUpdatingStatusIds((current) => new Set(current).add(quotation.id));
    try {
      const { data } = await api.patch(
        `/api/admin/saved-quotations/${quotation.id}/status`,
        status === "Follow-up"
          ? {
              status,
              followUps: followUps.map(({ date, note }) => ({ date, note })),
            }
          : { status, cancellationReason: reason },
      );
      const returnedFollowUps = data?.quotation?.followUps;
      if (
        data?.quotation?.id !== quotation.id ||
        data.quotation.status !== status ||
        (status === "Cancelled" &&
          data.quotation.cancellationReason !== reason) ||
        (status === "Follow-up" &&
          (!Array.isArray(returnedFollowUps) ||
            returnedFollowUps.length !== followUps.length ||
            returnedFollowUps.some((followUp, index) =>
              followUp.date !== followUps[index].date ||
              followUp.note !== followUps[index].note)))
      ) {
        throw new Error("The updated quotation status response was invalid.");
      }

      setQuotations((current) =>
        current.map((item) => item.id === quotation.id ? data.quotation : item),
      );
      setViewingQuotation((current) =>
        current?.id === quotation.id ? data.quotation : current,
      );
      toast.success(
        status === "Follow-up"
          ? `Follow-ups saved for ${quotation.quoteNumber}.`
          : `${quotation.quoteNumber} marked ${status.toLowerCase()}.`,
      );
      return true;
    } catch (requestError) {
      toast.error(requestError.message || "Could not update quotation status.");
      return false;
    } finally {
      setUpdatingStatusIds((current) => {
        const next = new Set(current);
        next.delete(quotation.id);
        return next;
      });
    }
  };

  const handleStatusChange = (quotation, status) => {
    if (status === "Cancelled" && status !== (quotation.status || "Pending")) {
      setCancellationTarget(quotation);
      setCancellationReason(quotation.cancellationReason || "");
      setCancellationError("");
      return;
    }
    if (status === "Follow-up") {
      openFollowUpDialog(quotation);
      return;
    }
    void updateQuotationStatus(quotation, status);
  };

  const confirmCancellation = async (event) => {
    event.preventDefault();
    const reason = cancellationReason.trim();
    if (!reason) {
      setCancellationError("Enter a reason for cancelling this quotation.");
      return;
    }
    if (!cancellationTarget) return;

    const updated = await updateQuotationStatus(
      cancellationTarget,
      "Cancelled",
      reason,
    );
    if (updated) {
      setCancellationTarget(null);
      setCancellationReason("");
      setCancellationError("");
    }
  };

  const confirmFollowUp = async (event) => {
    event.preventDefault();
    if (!followUpTarget) return;

    const followUps = followUpEntries.map(({ date, note }) => ({
      date: date.trim(),
      note: note.trim(),
    }));
    if (followUps.length === 0 || followUps.some((followUp) => !followUp.date)) {
      setFollowUpError("Choose a date for each follow-up.");
      return;
    }
    const updated = await updateQuotationStatus(
      followUpTarget,
      "Follow-up",
      "",
      followUps,
    );
    if (updated) {
      closeFollowUpDialog();
    }
  };

  const summaryCards = [
    {
      status: "All",
      label: "All Quotations",
      badge: "All statuses",
      icon: FileText,
      cardBg: "from-[#081A59] via-[#102E7A] to-[#1D4ED8] border-[#38B6FF]/30 shadow-blue-950/20",
      glowClass: "bg-[#38B6FF]/35",
      dotClass: "bg-[#38B6FF]",
    },
    {
      status: "Pending",
      label: "Pending",
      badge: "Awaiting",
      icon: CalendarDays,
      cardBg: "from-[#78350F] via-[#B45309] to-[#F59E0B] border-amber-300/30 shadow-amber-950/20",
      glowClass: "bg-amber-200/30",
      dotClass: "bg-amber-200",
    },
    {
      status: "Completed",
      label: "Completed",
      badge: "Completed",
      icon: CheckCircle2,
      cardBg: "from-[#064E3B] via-[#047857] to-[#08C98B] border-emerald-300/30 shadow-emerald-950/20",
      glowClass: "bg-emerald-200/30",
      dotClass: "bg-[#6EE7B7]",
    },
  ].map((card) => ({
    ...card,
    count: statusCounts[card.status].toLocaleString("en-IN"),
    amount: formatMoney(statusAmounts[card.status]),
    onClick: () => changeStatusFilter(card.status),
    selected: statusFilter === card.status,
  }));
  const visibleSummaryCards = statusFilter === "All" ? summaryCards : [];

  return (
    <>
      <style>{`
        @page { size: A4; margin: 0; }
        @media print {
          body * { visibility: hidden !important; }
          .quotation-print, .quotation-print * { visibility: visible !important; }
          .quotation-print { display: block !important; position: absolute; top: 5mm; right: 5mm; bottom: auto; left: 5mm; width: auto; max-width: none !important; margin: 0 !important; padding: 0 !important; }
        }
      `}</style>

      <div className="space-y-6 pb-6 print:hidden">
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
                Sales · Quotations
              </span>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Quotations
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm text-blue-100/80">
                View, preview, print, and manage Ozone Enterprises quotations created in the new quotation workflow.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void loadQuotations()}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                <span>Refresh</span>
              </button>
              <Link
                to="/admin/quote"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] shadow-lg shadow-emerald-950/25 transition hover:-translate-y-0.5 hover:bg-[#34D399]"
              >
                <Plus className="h-4 w-4" strokeWidth={2.5} />
                <span>Add New Quotation</span>
              </Link>
            </div>
          </div>
        </section>

        <nav
          aria-label="Filter quotations by status"
          className="flex flex-wrap gap-2 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-[0_2px_12px_rgba(15,23,42,0.03)]"
        >
          {quotationStatusFilters.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => changeStatusFilter(status)}
              aria-current={statusFilter === status ? "page" : undefined}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                statusFilter === status
                  ? "bg-[#081A59] text-white shadow-sm"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-[#081A59]"
              }`}
            >
              {status === "All" ? "All Quotations" : status}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                  statusFilter === status ? "bg-white/15 text-white" : "bg-white text-slate-500"
                }`}
              >
                {statusCounts[status]}
              </span>
            </button>
          ))}
        </nav>

        {/* Rich Gradient Summary Cards */}
        {visibleSummaryCards.length > 0 && (
          <section
            aria-label="Quotation summary"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
          >
            {visibleSummaryCards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.label}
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
                      Total amount
                    </p>
                    <p className="mt-1 text-2xl font-black tracking-tight text-white tabular-nums sm:text-3xl">
                      {card.amount}
                    </p>
                    <p className="mt-2 text-[11px] font-semibold text-white/75">
                      {card.label} · {card.count} quotation{card.count === "1" ? "" : "s"}
                    </p>
                  </div>
                </button>
              );
            })}
          </section>
        )}

        {/* Standalone Filter & Search Bar */}
        <section
          aria-label="Search and filter quotations"
          className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center sm:justify-between"
        >
          {/* Left: Search */}
          <label className="relative block w-full sm:w-80">
            <span className="sr-only">Search quotations</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search quote no., customer, mobile..."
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

          {/* Right: Period Select, Reset & View Switch */}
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

            <DateFilter
              key={dateFilterResetKey}
              value={dateRange}
              onChange={setDateRange}
            />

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

        {/* Content */}
        {error ? (
          <section
            role="alert"
            className="flex flex-col items-center rounded-2xl border border-rose-100 bg-white px-6 py-16 text-center shadow-sm"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-base font-bold text-slate-800">Could not load quotations</h2>
            <p className="mt-1 max-w-md text-sm text-slate-500">{error}</p>
            <button
              type="button"
              onClick={() => void loadQuotations()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#081A59] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#102E7A]"
            >
              <RefreshCw className="h-4 w-4" />
              Retry
            </button>
          </section>
        ) : loading && quotations.length === 0 ? (
          <div
            role="status"
            className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-white text-sm font-semibold text-slate-500"
          >
            <LoaderCircle className="h-7 w-7 animate-spin text-[#08C98B]" />
            <span>Loading saved quotations...</span>
          </div>
        ) : filteredQuotations.length === 0 ? (
          <section className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center shadow-sm">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <FileText className="h-7 w-7" />
            </span>
            <h2 className="mt-4 text-base font-bold text-[#081A59]">
              {hasFilters ? "No matching quotations" : "No quotations saved yet"}
            </h2>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              {hasFilters
                ? "Try another status, search term, or period filter."
                : "Create your first quotation to view details and generate printable PDF copies."}
            </p>
            {hasFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
              >
                Reset filters
              </button>
            ) : (
              <Link
                to="/admin/quote"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#08C98B] px-4 py-2.5 text-sm font-bold text-[#04241C] shadow-sm transition hover:bg-[#34D399]"
              >
                <Plus className="h-4 w-4" />
                Create the First Quotation
              </Link>
            )}
          </section>
        ) : viewMode === "grid" ? (
          <section
            aria-label="Quotation cards"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
          >
            {filteredQuotations.map((quotation, index) => {
              const itemCount = (quotation.items || []).length;
              return (
                <article
                  key={quotation.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="inline-block rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-bold text-[#081A59]">
                          S No. {index + 1} · {quotation.businessCode || quotation.quoteNumber}
                        </span>
                        <h3 className="mt-2 truncate text-base font-extrabold text-[#081A59]">
                          {quotation.customerName}
                        </h3>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {quotation.customerMobile || quotation.customerEmail || "No contact"}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-extrabold text-[#059669] ring-1 ring-emerald-200/80 tabular-nums">
                        {formatMoney(quotation.totalAmount)}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5 text-xs text-slate-600">
                      <span className="font-semibold text-[#081A59]">
                        {itemCount} line item{itemCount === 1 ? "" : "s"}
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-500">Status</span>
                      <div className="flex items-center gap-2">
                        <StatusControl
                          quotation={quotation}
                          onChange={handleStatusChange}
                          disabled={updatingStatusIds.has(quotation.id)}
                        />
                        {quotation.status === "Follow-up" && (
                          <FollowUpManagerButton
                            onClick={() => handleStatusChange(quotation, "Follow-up")}
                            className="shrink-0 whitespace-nowrap"
                          />
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-end gap-1.5 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => setViewingQuotation(quotation)}
                      aria-label={`View ${quotation.quoteNumber}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-sky-300 hover:bg-sky-50"
                    >
                      <Eye className="h-3.5 w-3.5 text-[#38B6FF]" />
                      View
                    </button>
                    {quotation.status !== "Completed" ? (
                      <Link
                        to={`/admin/quote?edit=${quotation.id}`}
                        state={{ quotation }}
                        aria-label={`Edit ${quotation.quoteNumber}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-violet-300 hover:bg-violet-50"
                      >
                        <Pencil className="h-3.5 w-3.5 text-violet-600" />
                        Edit
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled
                        title="Completed quotations cannot be edited"
                        aria-label={`Edit disabled for ${quotation.quoteNumber}`}
                        className="inline-flex cursor-not-allowed items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-400 opacity-70"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handlePrint(quotation)}
                      aria-label={`Print ${quotation.quoteNumber}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-emerald-300 hover:bg-emerald-50"
                    >
                      <Printer className="h-3.5 w-3.5 text-[#059669]" />
                      Print
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDownload(quotation)}
                      disabled={downloadingQuotationId !== null}
                      aria-label={`Download ${quotation.quoteNumber} PDF`}
                      title={`Download ${quotation.quoteNumber}.pdf`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-sky-300 hover:bg-sky-50 disabled:cursor-wait disabled:opacity-60"
                    >
                      {downloadingQuotationId === quotation.id ? (
                        <LoaderCircle className="h-3.5 w-3.5 animate-spin text-sky-600" />
                      ) : (
                        <Download className="h-3.5 w-3.5 text-sky-600" />
                      )}
                      Download
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(quotation)}
                      aria-label={`Delete ${quotation.quoteNumber}`}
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
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] border-collapse text-left">
                <thead>
                  <tr className="border-b-2 border-[#08C98B]/40 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] text-[11px] font-bold uppercase tracking-wider text-sky-100">
                    <th
                      scope="col"
                      className="w-20 min-w-[5rem] whitespace-nowrap px-4 py-4 text-center text-white"
                    >
                      S No
                    </th>
                    <th scope="col" className="px-4 py-4 text-white">
                      Quotation No.
                    </th>
                    <th scope="col" className="px-4 py-4">
                      Customer
                    </th>
                    <th scope="col" className="px-4 py-4">
                      Items
                    </th>
                    <th scope="col" className="px-4 py-4 text-right">
                      Amount
                    </th>
                    <th scope="col" className="px-4 py-4">
                      Status
                    </th>
                    <th scope="col" className="px-5 py-4 text-right text-white">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredQuotations.map((quotation, index) => (
                    <tr
                      key={quotation.id}
                      className="text-sm text-slate-700 transition hover:bg-slate-50/80"
                    >
                      <td className="whitespace-nowrap px-4 py-4 text-center text-xs font-bold text-slate-500 tabular-nums">
                        {index + 1}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <span className="inline-block rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-[#081A59]">
                          {quotation.businessCode || quotation.quoteNumber}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-bold text-[#081A59]">{quotation.customerName}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {quotation.customerMobile || quotation.customerEmail || "—"}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-xs font-semibold text-slate-600">
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                          {(quotation.items || []).length} line item
                          {(quotation.items || []).length === 1 ? "" : "s"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-right font-extrabold text-[#081A59] tabular-nums">
                        {formatMoney(quotation.totalAmount)}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <StatusControl
                            quotation={quotation}
                            onChange={handleStatusChange}
                            disabled={updatingStatusIds.has(quotation.id)}
                          />
                          {quotation.status === "Follow-up" && (
                            <FollowUpManagerButton
                              onClick={() => handleStatusChange(quotation, "Follow-up")}
                              className="shrink-0 whitespace-nowrap text-left"
                            />
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewingQuotation(quotation)}
                            title="View quotation"
                            aria-label={`View ${quotation.quoteNumber}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-sky-300 hover:bg-sky-50"
                          >
                            <Eye className="h-3.5 w-3.5 text-[#38B6FF]" />
                            View
                          </button>
                          {quotation.status !== "Completed" ? (
                            <Link
                              to={`/admin/quote?edit=${quotation.id}`}
                              state={{ quotation }}
                              title="Edit quotation"
                              aria-label={`Edit ${quotation.quoteNumber}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-violet-300 hover:bg-violet-50"
                            >
                              <Pencil className="h-3.5 w-3.5 text-violet-600" />
                              Edit
                            </Link>
                          ) : (
                            <button
                              type="button"
                              disabled
                              title="Completed quotations cannot be edited"
                              aria-label={`Edit disabled for ${quotation.quoteNumber}`}
                              className="inline-flex cursor-not-allowed items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-400 opacity-70"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handlePrint(quotation)}
                            title="Print quotation"
                            aria-label={`Print ${quotation.quoteNumber}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-emerald-300 hover:bg-emerald-50"
                          >
                            <Printer className="h-3.5 w-3.5 text-[#059669]" />
                            Print
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDownload(quotation)}
                            disabled={downloadingQuotationId !== null}
                            title={`Download ${quotation.quoteNumber}.pdf`}
                            aria-label={`Download ${quotation.quoteNumber} PDF`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-sky-300 hover:bg-sky-50 disabled:cursor-wait disabled:opacity-60"
                          >
                            {downloadingQuotationId === quotation.id ? (
                              <LoaderCircle className="h-3.5 w-3.5 animate-spin text-sky-600" />
                            ) : (
                              <Download className="h-3.5 w-3.5 text-sky-600" />
                            )}
                            Download
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(quotation)}
                            title="Delete quotation"
                            aria-label={`Delete ${quotation.quoteNumber}`}
                            className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      {viewingQuotation && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-6 print:hidden"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setViewingQuotation(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="quotation-view-title"
            className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl"
          >
            <header className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:px-7">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-300">
                  <FileText className="h-3.5 w-3.5" />
                  {viewingQuotation.businessCode || viewingQuotation.quoteNumber}
                </p>
                <h2 id="quotation-view-title" className="mt-1 truncate text-lg font-extrabold">
                  Quotation Details · {viewingQuotation.customerName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setViewingQuotation(null)}
                aria-label="Close quotation details"
                className="shrink-0 rounded-xl border border-white/15 bg-white/10 p-2 text-white/85 transition hover:bg-white/20 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="space-y-5 overflow-y-auto p-5 sm:p-6">
              <section className="grid gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Customer
                  </p>
                  <p className="mt-1 font-bold text-[#081A59]">{viewingQuotation.customerName}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Quotation Date
                  </p>
                  <p className="mt-1 font-medium text-slate-800">
                    {formatDate(viewingQuotation.issueDate)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Valid Until
                  </p>
                  <p className="mt-1 font-medium text-slate-800">
                    {validUntilDate(viewingQuotation)}
                  </p>
                </div>
                <div>
                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Status
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusControl
                      quotation={viewingQuotation}
                      onChange={handleStatusChange}
                      disabled={updatingStatusIds.has(viewingQuotation.id)}
                    />
                    {viewingQuotation.status === "Follow-up" && (
                      <FollowUpManagerButton
                        onClick={() => handleStatusChange(viewingQuotation, "Follow-up")}
                        className="whitespace-nowrap"
                      />
                    )}
                  </div>
                  <FollowUpDetails quotation={viewingQuotation} />
                  {viewingQuotation.status === "Cancelled" && viewingQuotation.cancellationReason && (
                    <p className="mt-2 text-xs text-rose-700">
                      <span className="font-bold">Cancellation reason:</span>{" "}
                      {viewingQuotation.cancellationReason}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Mobile
                  </p>
                  <p className="mt-1 font-medium text-slate-800">
                    {viewingQuotation.customerMobile || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Email
                  </p>
                  <p className="mt-1 break-all font-medium text-[#059669]">
                    {viewingQuotation.customerEmail || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Customer GST
                  </p>
                  <p className="mt-1 font-mono text-xs font-bold text-slate-700">
                    {viewingQuotation.customerGstNo || "—"}
                  </p>
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Address
                  </p>
                  <p className="mt-1 whitespace-pre-line text-sm text-slate-700">
                    {viewingQuotation.customerAddress || "—"}
                  </p>
                </div>
              </section>

              <section className="overflow-x-auto rounded-2xl border border-slate-200/80">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Item</th>
                      <th className="px-4 py-3">Dimensions (cm)</th>
                      <th className="px-4 py-3">Quantity</th>
                      <th className="px-4 py-3">Area (sq.ft)</th>
                      <th className="px-4 py-3">Rate</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(viewingQuotation.items || []).map((item, index) => (
                      <tr key={`${item.systemType}-${index}`} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <p className="font-bold text-[#081A59]">{item.systemType}</p>
                          {item.remark && <p className="mt-0.5 text-xs text-slate-500">{item.remark}</p>}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                          {item.widthCm} × {item.heightCm}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{item.quantity}</td>
                        <td className="px-4 py-3 text-slate-600">
                          {Number(item.totalSquareFeet).toFixed(2)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                          {formatMoney(item.rate)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-extrabold text-[#081A59] tabular-nums">
                          {formatMoney(item.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              <div className="grid gap-5 lg:grid-cols-2">
                <section className="rounded-2xl border border-slate-200/80 bg-white p-4">
                  <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    Business Snapshot
                  </h3>
                  <p className="font-bold text-[#081A59]">
                    {viewingQuotation.profileSnapshot?.businessName || "—"}
                  </p>
                  <p className="mt-1 whitespace-pre-line text-sm text-slate-600">
                    {viewingQuotation.profileSnapshot?.address || "—"}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    GST: {viewingQuotation.profileSnapshot?.gstNo || "—"}
                    {" · "}Bank: {viewingQuotation.profileSnapshot?.bankName || "—"}
                  </p>
                </section>
                <section className="space-y-2 rounded-2xl bg-gradient-to-br from-[#061844] via-[#082558] to-[#0A5253] p-4 text-sm text-white">
                  <div className="flex justify-between"><span className="text-blue-100/75">Items subtotal</span><span className="tabular-nums">{formatMoney(viewingQuotation.subtotal)}</span></div>
                  <div className="flex justify-between"><span className="text-blue-100/75">Technician charges</span><span className="tabular-nums">{formatMoney(viewingQuotation.technicianCharges)}</span></div>
                  <div className="flex justify-between"><span className="text-blue-100/75">CGST ({viewingQuotation.cgstRate}%)</span><span className="tabular-nums">{formatMoney(viewingQuotation.cgstAmount)}</span></div>
                  <div className="flex justify-between"><span className="text-blue-100/75">SGST ({viewingQuotation.sgstRate}%)</span><span className="tabular-nums">{formatMoney(viewingQuotation.sgstAmount)}</span></div>
                  <div className="flex justify-between"><span className="text-blue-100/75">Round off</span><span className="tabular-nums">{formatMoney(viewingQuotation.roundOff)}</span></div>
                  <div className="flex justify-between border-t border-white/20 pt-2 text-base font-black tabular-nums"><span>Total</span><span>{formatMoney(viewingQuotation.totalAmount)}</span></div>
                  <p className="border-t border-white/20 pt-2 text-xs text-emerald-200/90">
                    Amount in words: {viewingQuotation.amountInWords || "—"}
                  </p>
                </section>
              </div>
              {viewingQuotation.profileSnapshot?.termsAndConditions && (
                <section className="rounded-2xl border border-sky-100 bg-sky-50/60 p-4">
                  <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-sky-900">
                    Terms and Conditions
                  </h3>
                  <p className="whitespace-pre-line text-sm text-slate-700">
                    {viewingQuotation.profileSnapshot.termsAndConditions}
                  </p>
                </section>
              )}
            </div>

            <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50/80 px-5 py-3.5 sm:px-6">
              <button
                type="button"
                onClick={() => setViewingQuotation(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => void handleDownload(viewingQuotation)}
                disabled={downloadingQuotationId !== null}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-4 py-2 text-xs font-bold text-sky-800 transition hover:bg-sky-50 disabled:cursor-wait disabled:opacity-60"
              >
                {downloadingQuotationId === viewingQuotation.id ? (
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                Download PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  void handlePrint(viewingQuotation);
                  setViewingQuotation(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#081A59] to-[#0B3B8C] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:shadow-md"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Quotation
              </button>
            </footer>
          </section>
        </div>
      )}

      {cancellationTarget && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm print:hidden"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setCancellationTarget(null);
              setCancellationReason("");
              setCancellationError("");
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancellation-dialog-title"
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <header className="flex items-center gap-3 bg-gradient-to-r from-[#881337] via-[#BE123C] to-[#E11D48] px-5 py-4 text-white">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10">
                <ShieldAlert className="h-5 w-5" />
              </span>
              <div>
                <h2 id="cancellation-dialog-title" className="font-extrabold">
                  Cancel quotation
                </h2>
                <p className="mt-0.5 text-xs text-rose-100">
                  {cancellationTarget.businessCode || cancellationTarget.quoteNumber}
                </p>
              </div>
            </header>
            <form onSubmit={confirmCancellation} className="space-y-4 p-5">
              <label className="block">
                <span className="mb-1.5 block text-sm font-bold text-slate-700">
                  Cancellation reason <span className="text-rose-600">*</span>
                </span>
                <textarea
                  autoFocus
                  value={cancellationReason}
                  onChange={(event) => {
                    setCancellationReason(event.target.value);
                    setCancellationError("");
                  }}
                  maxLength={1000}
                  rows={4}
                  required
                  placeholder="Enter why this quotation is being cancelled..."
                  aria-invalid={Boolean(cancellationError)}
                  aria-describedby={cancellationError ? "cancellation-reason-error" : undefined}
                  className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-rose-400 focus:bg-white focus:ring-4 focus:ring-rose-500/10"
                />
                <span className="mt-1 block text-right text-[11px] text-slate-400">
                  {cancellationReason.length}/1000
                </span>
              </label>
              {cancellationError && (
                <p id="cancellation-reason-error" role="alert" className="text-xs font-semibold text-rose-600">
                  {cancellationError}
                </p>
              )}
              <footer className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setCancellationTarget(null);
                    setCancellationReason("");
                    setCancellationError("");
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
                >
                  Keep quotation
                </button>
                <button
                  type="submit"
                  disabled={updatingStatusIds.has(cancellationTarget.id)}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-rose-700 disabled:cursor-wait disabled:opacity-60"
                >
                  {updatingStatusIds.has(cancellationTarget.id) && (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  )}
                  Confirm cancellation
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {followUpTarget && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm print:hidden"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeFollowUpDialog();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="follow-up-dialog-title"
            className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <header className="flex items-center gap-3 bg-gradient-to-r from-[#4C1D95] via-[#6D28D9] to-[#8B5CF6] px-5 py-4 text-white">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10">
                <CalendarDays className="h-5 w-5" />
              </span>
              <div>
                <h2 id="follow-up-dialog-title" className="font-extrabold">
                  Schedule quotation follow-up
                </h2>
                <p className="mt-0.5 text-xs text-violet-100">
                  {followUpTarget.businessCode || followUpTarget.quoteNumber}
                </p>
              </div>
            </header>
            <form onSubmit={confirmFollowUp} className="flex min-h-0 flex-col">
              <div className="space-y-3 overflow-y-auto p-5">
                {followUpEntries.map((entry, index) => (
                  <section
                    key={entry.draftId}
                    className="space-y-3 rounded-xl border border-violet-100 bg-violet-50/40 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-sm font-bold text-violet-900">
                        Follow-up {index + 1}
                      </h3>
                      {followUpEntries.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            setFollowUpEntries((current) =>
                              current.filter((item) => item.draftId !== entry.draftId),
                            );
                            setFollowUpError("");
                          }}
                          aria-label={`Remove follow-up ${index + 1}`}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-bold text-slate-700">
                        Date <span className="text-rose-600">*</span>
                      </span>
                      <input
                        autoFocus={index === 0}
                        type="date"
                        value={entry.date}
                        onChange={(event) => {
                          const date = event.target.value;
                          setFollowUpEntries((current) =>
                            current.map((item) =>
                              item.draftId === entry.draftId ? { ...item, date } : item,
                            ),
                          );
                          setFollowUpError("");
                        }}
                        required
                        aria-invalid={Boolean(followUpError) && !entry.date}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-bold text-slate-700">
                        Note <span className="font-medium text-slate-400">(optional)</span>
                      </span>
                      <textarea
                        value={entry.note}
                        onChange={(event) => {
                          const note = event.target.value;
                          setFollowUpEntries((current) =>
                            current.map((item) =>
                              item.draftId === entry.draftId ? { ...item, note } : item,
                            ),
                          );
                        }}
                        maxLength={1000}
                        rows={2}
                        placeholder="Add a note for this follow-up..."
                        className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10"
                      />
                    </label>
                  </section>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setFollowUpEntries((current) => [...current, createFollowUpDraft()]);
                    setFollowUpError("");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-violet-200 bg-white px-3 py-2 text-xs font-bold text-violet-800 transition hover:bg-violet-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add another follow-up
                </button>
                {followUpError && (
                  <p role="alert" className="text-xs font-semibold text-rose-600">
                    {followUpError}
                  </p>
                )}
              </div>
              <footer className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
                <button
                  type="button"
                  onClick={closeFollowUpDialog}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingStatusIds.has(followUpTarget.id)}
                  className="inline-flex items-center gap-2 rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet-800 disabled:cursor-wait disabled:opacity-60"
                >
                  {updatingStatusIds.has(followUpTarget.id) && (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  )}
                  Save follow-ups
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {printQuotation && <QuotationPrint quotation={printQuotation} />}
      {downloadQuotation && (
        <div
          ref={downloadRootRef}
          aria-hidden="true"
          className="quotation-download-root pointer-events-none fixed left-0 top-0 bg-white"
          style={{ width: "194mm", opacity: 0 }}
        >
          <QuotationPrint quotation={downloadQuotation} preview />
        </div>
      )}
    </>
  );
}
