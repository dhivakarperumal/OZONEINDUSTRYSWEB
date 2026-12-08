import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import {
  ArrowUpRight,
  Award,
  BarChart3,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  Clock3,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Image,
  LoaderCircle,
  Mail,
  MessageCircle,
  Package,
  RefreshCw,
  Share2,
  ShieldAlert,
  Sparkles,
  Star,
  Tags,
  TrendingUp,
  Users,
  X,
  XCircle,
} from "lucide-react";
import api from "../api";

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

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function formatPdfCurrency(value) {
  return `INR ${new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Number(value) || 0)}`;
}

function formatCompactCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(Number(value) || 0);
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
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(date);
}

function getQuotationAmount(quotation) {
  const amount = Number(quotation.totalAmount);
  return Number.isFinite(amount) && amount > 0 ? amount : 0;
}

function getMonthlyQuotationData(quotations) {
  const months = [];
  const today = new Date();
  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date(today.getFullYear(), today.getMonth() - offset, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    months.push({
      key,
      label: date.toLocaleDateString("en-IN", { month: "short" }),
      quotationCount: 0,
      amount: 0,
    });
  }

  const monthMap = new Map(months.map((month) => [month.key, month]));
  for (const quotation of quotations) {
    const monthKey =
      typeof quotation.issueDate === "string" ? quotation.issueDate.slice(0, 7) : "";
    const month = monthMap.get(monthKey);
    if (!month) continue;
    month.quotationCount += 1;
    month.amount += getQuotationAmount(quotation);
  }
  return months;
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

function HeroMetricCard({ card }) {
  const Icon = card.icon;
  return (
    <article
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
        <p className="mt-1 text-3xl font-black tracking-tight text-white tabular-nums">
          {card.value}
        </p>
        <p className="mt-1 truncate text-xs font-medium text-white/75">{card.note}</p>
      </div>
    </article>
  );
}

function SecondaryMetricCard({ label, value, note, icon: Icon, tone, to }) {
  const content = (
    <div className="flex h-full flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tone}`}>
          <Icon className="h-4 w-4" />
        </span>
        {to && (
          <ArrowUpRight className="h-4 w-4 text-slate-300 transition group-hover:text-[#081A59]" />
        )}
      </div>
      <div className="mt-3">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
        <p className="mt-1 text-2xl font-black tracking-tight tabular-nums text-[#081A59]">
          {value}
        </p>
        <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500">{note}</p>
      </div>
    </div>
  );

  if (to) {
    return (
      <Link
        to={to}
        className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
      >
        {content}
      </Link>
    );
  }

  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
      {content}
    </article>
  );
}

function MonthlyQuotationChart({ months }) {
  const maximumAmount = Math.max(...months.map((month) => month.amount), 0);
  const sixMonthTotal = months.reduce((sum, month) => sum + month.amount, 0);
  const sixMonthCount = months.reduce((sum, month) => sum + month.quotationCount, 0);

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_14px_rgba(15,23,42,0.03)] sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#059669] ring-1 ring-emerald-200/70">
            <CircleDollarSign className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-extrabold text-[#081A59]">Monthly Quotation Amount</h2>
            <p className="text-xs text-slate-500">Saved quotation value over the last 6 months</p>
          </div>
        </div>
        <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-1.5 text-right">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            6-Month Total
          </p>
          <p className="text-sm font-black text-[#081A59] tabular-nums">
            {formatCurrency(sixMonthTotal)}
          </p>
        </div>
      </div>

      <div className="relative grid h-56 grid-cols-6 gap-2 border-b border-slate-200 px-1 pt-4 sm:gap-4">
        {months.map((month) => {
          const height =
            maximumAmount > 0 && month.amount > 0
              ? Math.max(8, (month.amount / maximumAmount) * 100)
              : 0;
          return (
            <div
              key={month.key}
              className="group flex min-w-0 flex-col items-center justify-end gap-2"
              title={`${month.label}: ${formatCurrency(month.amount)} · ${month.quotationCount} quotations`}
            >
              <span className="truncate text-[10px] font-bold text-[#081A59] tabular-nums">
                {formatCompactCurrency(month.amount)}
              </span>
              <div
                role="img"
                aria-label={`${month.label}: ${formatCurrency(month.amount)} from ${month.quotationCount} quotations`}
                className="flex h-32 w-full items-end overflow-hidden rounded-t-xl bg-slate-100/80 p-0.5"
              >
                <div
                  className="w-full rounded-t-lg bg-gradient-to-t from-[#081A59] via-[#0A5253] to-[#08C98B] transition-all duration-300 group-hover:brightness-110"
                  style={{ height: `${height}%` }}
                />
              </div>
              <div className="pb-2 text-center">
                <span className="block text-[11px] font-extrabold text-[#081A59]">
                  {month.label}
                </span>
                <span className="block text-[10px] font-medium text-slate-400">
                  {month.quotationCount} qty
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          Includes <strong className="font-bold text-[#081A59]">{sixMonthCount}</strong> quotations in this 6-month window.
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#059669]">
          <TrendingUp className="h-3.5 w-3.5" />
          Live saved totals
        </span>
      </div>
    </article>
  );
}

function RecentQuotationsCard({ quotations }) {
  const recent = quotations.slice(0, 5);
  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_14px_rgba(15,23,42,0.03)] sm:p-6">
      <div>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-[#081A59] ring-1 ring-indigo-200/70">
              <Clock3 className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[#081A59]">Recent Quotations</h2>
              <p className="text-xs text-slate-500">Latest saved quotation activity</p>
            </div>
          </div>
          <Link
            to="/admin/quotations"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-[#08C98B] hover:bg-emerald-50"
          >
            View All
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recent.length === 0 ? (
          <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center">
            <FileText className="h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm font-bold text-slate-600">No quotations saved yet</p>
            <Link
              to="/admin/quote"
              className="mt-3 rounded-lg bg-[#08C98B] px-3.5 py-1.5 text-xs font-bold text-[#04241C]"
            >
              Create Quotation
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recent.map((quotation) => (
              <div
                key={quotation.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-[#081A59]">
                      {quotation.quoteNumber}
                    </span>
                    <span className="truncate text-sm font-bold text-slate-800">
                      {quotation.customerName}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {formatDate(quotation.issueDate)} · {(quotation.items || []).length} item
                    {(quotation.items || []).length === 1 ? "" : "s"}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-extrabold text-[#059669] ring-1 ring-emerald-200/80 tabular-nums">
                  {formatCurrency(getQuotationAmount(quotation))}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

function RankingChart({ title, description, entries, emptyMessage, colorClass, icon: Icon = BarChart3, iconTone }) {
  const maximumAmount = Math.max(...entries.map((entry) => entry.amount), 0);

  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_14px_rgba(15,23,42,0.03)] sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconTone}`}>
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-base font-extrabold text-[#081A59]">{title}</h2>
          <p className="text-xs text-slate-500">{description}</p>
        </div>
      </div>
      {entries.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center text-sm font-medium text-slate-500">
          {emptyMessage}
        </p>
      ) : (
        <div className="space-y-4">
          {entries.map((entry, index) => (
            <div key={entry.key} className="rounded-xl border border-slate-100 bg-slate-50/50 p-3">
              <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#081A59] text-[10px] font-black text-white">
                    {index + 1}
                  </span>
                  <span className="min-w-0 truncate font-bold text-[#081A59]">{entry.label}</span>
                </div>
                <span className="shrink-0 font-extrabold tabular-nums text-[#081A59]">
                  {formatCurrency(entry.amount)}
                </span>
              </div>
              <div
                className="h-2.5 overflow-hidden rounded-full bg-slate-200/70"
                role="progressbar"
                aria-label={`${entry.label} quotation amount`}
                aria-valuemin={0}
                aria-valuemax={maximumAmount}
                aria-valuenow={entry.amount}
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${colorClass}`}
                  style={{
                    width: `${maximumAmount > 0 ? (entry.amount / maximumAmount) * 100 : 0}%`,
                  }}
                />
              </div>
              <p className="mt-1.5 text-[11px] font-medium text-slate-500">{entry.detail}</p>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

function StatusDonutCard({
  title,
  subtitle,
  icon: Icon,
  iconTone,
  linkTo,
  linkLabel,
  total,
  centerValue,
  centerLabel,
  segments,
  extraRows = [],
  footerNote = null,
}) {
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const arcs = [];
  let runningOffset = 0;

  if (total > 0) {
    for (const segment of segments) {
      if (segment.value <= 0) continue;
      const length = (segment.value / total) * circumference;
      arcs.push({
        ...segment,
        length,
        offset: runningOffset,
      });
      runningOffset += length;
    }
  }

  const legendRows = [
    ...segments.map((segment) => ({
      ...segment,
      rowTotal: total,
    })),
    ...extraRows.map((row) => ({
      ...row,
      rowTotal: row.total ?? total,
    })),
  ];

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_14px_rgba(15,23,42,0.03)] sm:p-6">
      <div>
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconTone}`}>
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[#081A59]">{title}</h2>
              <p className="text-xs text-slate-500">{subtitle}</p>
            </div>
          </div>
          <Link to={linkTo} className="text-xs font-bold text-[#059669] hover:underline">
            {linkLabel}
          </Link>
        </div>

        <div className="flex flex-col items-center gap-5 sm:flex-row">
          <div
            className="relative flex h-32 w-32 shrink-0 items-center justify-center"
            role="img"
            aria-label={`${title}: ${centerValue} ${centerLabel}`}
          >
            <svg viewBox="0 0 120 120" className="h-full w-full">
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke="#F1F5F9"
                strokeWidth="14"
              />
              {arcs.map((arc) => (
                <circle
                  key={arc.label}
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke={arc.colorHex}
                  strokeWidth="14"
                  strokeDasharray={`${arc.length} ${circumference}`}
                  strokeDashoffset={-arc.offset}
                  transform="rotate(-90 60 60)"
                  className="transition-all duration-500"
                />
              ))}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xl font-black leading-none text-[#081A59] tabular-nums">
                {centerValue}
              </span>
              <span className="mt-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {centerLabel}
              </span>
            </div>
          </div>

          <div className="w-full min-w-0 flex-1 space-y-2">
            {legendRows.map((row) => {
              const pct = row.rowTotal > 0 ? Math.round((row.value / row.rowTotal) * 100) : 0;
              return (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs"
                >
                  <span className="inline-flex items-center gap-2 font-semibold text-slate-600">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${row.dotClass}`} />
                    {row.label}
                  </span>
                  <span className="font-extrabold text-[#081A59] tabular-nums">
                    {row.value} <span className="font-medium text-slate-400">({pct}%)</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {footerNote}
    </article>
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

  const scopedQuotations = useMemo(() => {
    if (periodFilter === "ThisMonth") {
      return report.quotations.filter(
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
      return report.quotations.filter(
        (quotation) =>
          typeof quotation.issueDate === "string" &&
          quotation.issueDate.slice(0, 7) >= cutoffKey,
      );
    }
    return report.quotations;
  }, [currentMonthPrefix, periodFilter, report.quotations]);

  const activeProducts = report.products.filter((item) => item.isActive).length;
  const inactiveProducts = report.products.length - activeProducts;
  const activeGallery = report.gallery.filter((item) => item.status === "Active").length;
  const inactiveGallery = report.gallery.length - activeGallery;
  const featuredGallery = report.gallery.filter((item) => item.featured).length;
  const activeServices = report.services.filter((item) => item.status === "Active").length;
  const inactiveServices = report.services.length - activeServices;
  const activeCustomers = report.customers.filter((item) => item.status === "Active").length;
  const reviewStatusTotal =
    report.reviews.pendingReviews +
    report.reviews.approvedReviews +
    report.reviews.rejectedReviews;
  const totalQuotationAmount = scopedQuotations.reduce(
    (sum, quotation) => sum + getQuotationAmount(quotation),
    0,
  );
  const averageQuotationAmount =
    scopedQuotations.length > 0 ? totalQuotationAmount / scopedQuotations.length : 0;
  const monthlyQuotationData = useMemo(
    () => getMonthlyQuotationData(report.quotations),
    [report.quotations],
  );
  const topCustomers = useMemo(
    () => getTopCustomers(scopedQuotations),
    [scopedQuotations],
  );
  const topQuotedItems = useMemo(
    () => getTopQuotedItems(scopedQuotations),
    [scopedQuotations],
  );

  const heroCards = [
    {
      label: "Saved Quotations",
      value: scopedQuotations.length.toLocaleString("en-IN"),
      note:
        periodFilter === "All"
          ? "Across all saved quotations"
          : periodFilter === "ThisMonth"
            ? "Issued in current month"
            : "Issued in last 6 months",
      badge: "Sales",
      icon: FileText,
      cardBg: "from-[#081A59] via-[#102E7A] to-[#1D4ED8] border-[#38B6FF]/30 shadow-blue-950/20",
      glowClass: "bg-[#38B6FF]/35",
      dotClass: "bg-[#38B6FF]",
    },
    {
      label: "Quoted Amount",
      value: formatCompactCurrency(totalQuotationAmount),
      note: `${formatCurrency(totalQuotationAmount)} total value`,
      badge: "Revenue",
      icon: CircleDollarSign,
      cardBg: "from-[#064E3B] via-[#047857] to-[#08C98B] border-emerald-300/30 shadow-emerald-950/20",
      glowClass: "bg-emerald-200/30",
      dotClass: "bg-[#6EE7B7]",
    },
    {
      label: "Customers",
      value: report.customers.length.toLocaleString("en-IN"),
      note: `${activeCustomers} active customer records`,
      badge: "Directory",
      icon: Users,
      cardBg: "from-[#0C4A6E] via-[#0284C7] to-[#38B6FF] border-sky-200/35 shadow-sky-950/20",
      glowClass: "bg-white/25",
      dotClass: "bg-sky-200",
    },
    {
      label: "Customer Reviews",
      value: report.reviews.totalReviews.toLocaleString("en-IN"),
      note: `${Number(report.reviews.averageRating || 0).toFixed(1)}★ average rating`,
      badge: "Feedback",
      icon: Star,
      cardBg: "from-[#78350F] via-[#B45309] to-[#F59E0B] border-amber-300/30 shadow-amber-950/20",
      glowClass: "bg-amber-200/30",
      dotClass: "bg-amber-200",
    },
  ];

  const secondaryCards = [
    {
      label: "Avg Quotation",
      value: formatCompactCurrency(averageQuotationAmount),
      note: `${formatCurrency(averageQuotationAmount)} per quote`,
      icon: BarChart3,
      tone: "bg-indigo-50 text-[#081A59]",
      to: "/admin/quotations",
    },
    {
      label: "Products",
      value: report.products.length,
      note: `${activeProducts} active · ${inactiveProducts} inactive`,
      icon: Package,
      tone: "bg-sky-50 text-sky-600",
      to: "/admin/products",
    },
    {
      label: "Categories",
      value: report.categories.length,
      note: "Catalog categories",
      icon: Tags,
      tone: "bg-violet-50 text-violet-600",
      to: "/admin/categories",
    },
    {
      label: "Services",
      value: report.services.length,
      note: `${activeServices} active · ${inactiveServices} inactive`,
      icon: BriefcaseBusiness,
      tone: "bg-emerald-50 text-emerald-600",
      to: "/admin/services",
    },
    {
      label: "Gallery Items",
      value: report.gallery.length,
      note: `${activeGallery} active · ${featuredGallery} featured`,
      icon: Image,
      tone: "bg-cyan-50 text-cyan-600",
      to: "/admin/gallery",
    },
    {
      label: "Pending Reviews",
      value: report.reviews.pendingReviews,
      note: "Awaiting moderation",
      icon: Award,
      tone: "bg-amber-50 text-amber-600",
      to: "/admin/reviews",
    },
  ];

  const periodLabel =
    periodFilter === "ThisMonth"
      ? "This Month"
      : periodFilter === "Last6Months"
        ? "Last 6 Months"
        : "All Time";

  const fileSuffix =
    periodFilter === "ThisMonth"
      ? "this-month"
      : periodFilter === "Last6Months"
        ? "last-6-months"
        : "all-time";

  const overviewRows = [
    {
      Metric: "Saved Quotations",
      Value: scopedQuotations.length,
      Details: `${periodLabel} scope`,
    },
    {
      Metric: "Quoted Amount",
      Value: formatCurrency(totalQuotationAmount),
      Details: `Avg ${formatCurrency(averageQuotationAmount)} per quote`,
    },
    {
      Metric: "Customer Records",
      Value: report.customers.length,
      Details: `${activeCustomers} active`,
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
        scopedQuotations.map((quotation, index) => ({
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
      ["Ozone Enterprises - Analytics Report", `Scope: ${periodLabel}`, `Generated: ${new Date().toLocaleString("en-IN")}`],
      [],
      ["SECTION: OVERVIEW"],
      ["Metric", "Value", "Details"],
      ...overviewRows.map((row) => [row.Metric, row.Value, row.Details]),
      [],
      ["SECTION: MONTHLY QUOTATION TREND"],
      ["Month", "Quotations", "Total Amount (INR)"],
      ...monthlyQuotationData.map((month) => [month.label, month.quotationCount, month.amount]),
      [],
      ["SECTION: TOP CUSTOMERS"],
      ["Rank", "Customer", "Detail", "Quoted Amount (INR)"],
      ...topCustomers.map((customer, index) => [index + 1, customer.label, customer.detail, customer.amount]),
      [],
      ["SECTION: QUOTATIONS"],
      ["S No", "Quote No.", "Issue Date", "Customer", "Mobile", "Items", "Total Amount (INR)"],
      ...scopedQuotations.map((quotation, index) => [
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
      `Period: ${periodLabel}  |  Generated: ${new Date().toLocaleString("en-IN")}`,
      14,
      21,
    );

    autoTable(doc, {
      startY: 34,
      head: [["Summary Metric", "Value", "Details"]],
      body: [
        ["Saved Quotations", String(scopedQuotations.length), periodLabel],
        ["Quoted Revenue", formatPdfCurrency(totalQuotationAmount), `Avg ${formatPdfCurrency(averageQuotationAmount)} / quote`],
        ["Customer Directory", String(report.customers.length), `${activeCustomers} active`],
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

    if (topCustomers.length > 0) {
      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 8,
        head: [["#", "Top Customer", "Quotations", "Quoted Amount"]],
        body: topCustomers.map((customer, index) => [
          String(index + 1),
          customer.label,
          customer.detail,
          formatPdfCurrency(customer.amount),
        ]),
        styles: { fontSize: 8.5, cellPadding: 2.5 },
        headStyles: { fillColor: [10, 82, 83] },
      });
    }

    if (scopedQuotations.length > 0) {
      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 8,
        head: [["S No", "Quote No.", "Issue Date", "Customer", "Items", "Total Amount"]],
        body: scopedQuotations.map((quotation, index) => [
          String(index + 1),
          quotation.quoteNumber || "—",
          formatDate(quotation.issueDate),
          quotation.customerName || "—",
          String(Array.isArray(quotation.items) ? quotation.items.length : 0),
          formatPdfCurrency(getQuotationAmount(quotation)),
        ]),
        styles: { fontSize: 8, cellPadding: 2.2 },
        headStyles: { fillColor: [8, 26, 89] },
      });
    }

    doc.save(`ozone-reports-${fileSuffix}.pdf`);
    toast.success("PDF report downloaded.");
  };

  const shareSummaryText = [
    `Ozone Enterprises — Business Report (${periodLabel})`,
    `Generated: ${new Date().toLocaleString("en-IN")}`,
    "",
    `• Saved Quotations: ${scopedQuotations.length.toLocaleString("en-IN")}`,
    `• Quoted Amount: ${formatCurrency(totalQuotationAmount)} (Avg: ${formatCurrency(averageQuotationAmount)})`,
    `• Customers: ${report.customers.length} (${activeCustomers} active)`,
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
              Analytics & Insights
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Reports Overview
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-blue-100/80">
              Track quotation value, customer records, products, services, gallery activity, and review moderation across Ozone Enterprises.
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
          {/* Scope Control Strip */}
          <section
            aria-label="Report filters"
            className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#081A59]/5 text-[#081A59]">
                <BarChart3 className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-extrabold text-[#081A59]">Business Performance</p>
                <p className="text-[11px] text-slate-500">
                  Filter quotation metrics &amp; customer rankings by period
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              {updatedAt && (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-500">
                  <CalendarDays className="h-3.5 w-3.5 text-[#059669]" />
                  Updated {updatedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
              )}
              {periodFilter !== "All" && (
                <button
                  type="button"
                  onClick={() => setPeriodFilter("All")}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  Reset
                </button>
              )}
              <label className="relative block">
                <span className="sr-only">Quotation report period</span>
                <select
                  value={periodFilter}
                  onChange={(event) => setPeriodFilter(event.target.value)}
                  aria-label="Quotation report period"
                  className="appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-3 pr-8 text-xs font-bold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                >
                  <option value="All">All Time Quotations</option>
                  <option value="Last6Months">Last 6 Months</option>
                  <option value="ThisMonth">This Month</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              </label>
            </div>
          </section>

          {/* 4 Rich Gradient KPI Cards */}
          <section aria-label="Primary report summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {heroCards.map((card) => (
              <HeroMetricCard key={card.label} card={card} />
            ))}
          </section>

          {/* 6 Secondary Catalog & Module Cards */}
          <section aria-label="Module summary" className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-6">
            {secondaryCards.map((card) => (
              <SecondaryMetricCard key={card.label} {...card} />
            ))}
          </section>

          {/* Monthly Revenue Trend + Recent Quotations */}
          <section aria-label="Quotation performance" className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="xl:col-span-7">
              <MonthlyQuotationChart months={monthlyQuotationData} />
            </div>
            <div className="xl:col-span-5">
              <RecentQuotationsCard quotations={scopedQuotations} />
            </div>
          </section>

          {/* Customer & Item Rankings */}
          <section aria-label="Quotation rankings" className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <RankingChart
              title="Top Customers by Quoted Amount"
              description="Customers ranked by total quotation value"
              entries={topCustomers}
              emptyMessage="Save quotations to see customer totals."
              colorClass="bg-gradient-to-r from-[#081A59] via-[#0B3B8C] to-[#38B6FF]"
              icon={Users}
              iconTone="bg-sky-50 text-sky-600 ring-1 ring-sky-200/70"
            />
            <RankingChart
              title="Most Quoted Items"
              description="Line items ranked by total quoted amount"
              entries={topQuotedItems}
              emptyMessage="Add quotation line items to see this chart."
              colorClass="bg-gradient-to-r from-[#064E3B] via-[#047857] to-[#08C98B]"
              icon={Package}
              iconTone="bg-emerald-50 text-[#059669] ring-1 ring-emerald-200/70"
            />
          </section>

          {/* Module Health Breakdowns (Single Rounded Charts) */}
          <section aria-label="Catalog and feedback breakdown" className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <StatusDonutCard
              title="Product Status"
              subtitle={`${report.products.length} total products`}
              icon={Package}
              iconTone="bg-blue-50 text-blue-600 ring-1 ring-blue-200/70"
              linkTo="/admin/products"
              linkLabel="Manage"
              total={report.products.length}
              centerValue={`${report.products.length > 0 ? Math.round((activeProducts / report.products.length) * 100) : 0}%`}
              centerLabel="Active"
              segments={[
                { label: "Active", value: activeProducts, colorHex: "#08C98B", dotClass: "bg-[#08C98B]" },
                { label: "Inactive", value: inactiveProducts, colorHex: "#94A3B8", dotClass: "bg-slate-400" },
              ]}
            />

            <StatusDonutCard
              title="Review Moderation"
              subtitle={`${reviewStatusTotal} active reviews by status`}
              icon={Star}
              iconTone="bg-amber-50 text-amber-600 ring-1 ring-amber-200/70"
              linkTo="/admin/reviews"
              linkLabel="Moderate"
              total={reviewStatusTotal}
              centerValue={`${reviewStatusTotal > 0 ? Math.round((report.reviews.approvedReviews / reviewStatusTotal) * 100) : 0}%`}
              centerLabel="Approved"
              segments={[
                { label: "Approved", value: report.reviews.approvedReviews, colorHex: "#08C98B", dotClass: "bg-[#08C98B]" },
                { label: "Pending", value: report.reviews.pendingReviews, colorHex: "#F59E0B", dotClass: "bg-amber-500" },
                { label: "Rejected", value: report.reviews.rejectedReviews, colorHex: "#F43F5E", dotClass: "bg-rose-500" },
              ]}
              footerNote={
                report.reviews.rejectedReviews > 0 ? (
                  <p className="mt-4 inline-flex items-center gap-1.5 self-start rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
                    <XCircle className="h-3.5 w-3.5" />
                    {report.reviews.rejectedReviews} reviews currently rejected
                  </p>
                ) : null
              }
            />

            <StatusDonutCard
              title="Gallery Activity"
              subtitle={`${report.gallery.length} total gallery entries`}
              icon={Image}
              iconTone="bg-cyan-50 text-cyan-600 ring-1 ring-cyan-200/70"
              linkTo="/admin/gallery"
              linkLabel="Open Gallery"
              total={report.gallery.length}
              centerValue={`${report.gallery.length > 0 ? Math.round((activeGallery / report.gallery.length) * 100) : 0}%`}
              centerLabel="Active"
              segments={[
                { label: "Active", value: activeGallery, colorHex: "#38B6FF", dotClass: "bg-[#38B6FF]" },
                { label: "Inactive", value: inactiveGallery, colorHex: "#CBD5E1", dotClass: "bg-slate-300" },
              ]}
              extraRows={[
                { label: "Featured", value: featuredGallery, total: report.gallery.length, dotClass: "bg-amber-500" },
              ]}
            />

            <StatusDonutCard
              title="Service Status"
              subtitle={`${report.services.length} total services`}
              icon={CheckCircle2}
              iconTone="bg-emerald-50 text-[#059669] ring-1 ring-emerald-200/70"
              linkTo="/admin/services"
              linkLabel="Manage"
              total={report.services.length}
              centerValue={`${report.services.length > 0 ? Math.round((activeServices / report.services.length) * 100) : 0}%`}
              centerLabel="Active"
              segments={[
                { label: "Active", value: activeServices, colorHex: "#08C98B", dotClass: "bg-[#08C98B]" },
                { label: "Inactive", value: inactiveServices, colorHex: "#94A3B8", dotClass: "bg-slate-400" },
              ]}
            />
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
