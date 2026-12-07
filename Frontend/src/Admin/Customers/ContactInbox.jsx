import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  Clock3,
  Eye,
  Inbox,
  LayoutGrid,
  List,
  LoaderCircle,
  Mail,
  MessageSquareText,
  Phone,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import api from "../../api";

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

function isWithinLast7Days(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  return Date.now() - date.getTime() <= 7 * 24 * 60 * 60 * 1000;
}

function EnquiryDetailsModal({ inquiry, onClose }) {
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
        aria-labelledby="enquiry-detail-title"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:px-7">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              <Mail className="h-3.5 w-3.5" />
              Enquiry #{inquiry.id}
            </p>
            <h2 id="enquiry-detail-title" className="mt-1 truncate text-lg font-extrabold">
              {inquiry.subject || "Customer Enquiry"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close enquiry details"
            className="shrink-0 rounded-xl border border-white/15 bg-white/10 p-2 text-white/85 transition hover:bg-white/20 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-4 overflow-y-auto p-5 sm:p-6">
          <div className="grid gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:grid-cols-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Customer
              </p>
              <p className="mt-1 text-sm font-extrabold text-[#081A59]">{inquiry.name}</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Received {formatDate(inquiry.createdAt)}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Contact Details
              </p>
              <a
                href={`mailto:${inquiry.email}`}
                className="mt-1 block truncate text-xs font-bold text-[#059669] hover:underline"
              >
                {inquiry.email}
              </a>
              <p className="mt-0.5 text-xs font-medium text-slate-600">
                {inquiry.phone || "No phone provided"}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Message
              </span>
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200/80">
                {inquiry.status}
              </span>
            </div>
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">
              {inquiry.message}
            </p>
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
            {inquiry.phone && (
              <a
                href={`tel:${inquiry.phone}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#081A59] transition hover:border-[#08C98B] hover:bg-emerald-50"
              >
                <Phone className="h-3.5 w-3.5 text-[#059669]" />
                Call Customer
              </a>
            )}
            <a
              href={`mailto:${inquiry.email}?subject=${encodeURIComponent(`Re: ${inquiry.subject || "Your Enquiry"}`)}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#081A59] to-[#0B3B8C] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:shadow-md"
            >
              <Mail className="h-3.5 w-3.5" />
              Reply via Email
            </a>
          </div>
        </footer>
      </section>
    </div>
  );
}

export default function ContactInbox() {
  const [inquiries, setInquiries] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [viewMode, setViewMode] = useState("table");
  const [selectedInquiry, setSelectedInquiry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadInquiries = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/api/admin/contact");
      if (!Array.isArray(data?.inquiries)) {
        throw new Error("The contact enquiry response was invalid.");
      }
      setInquiries(data.inquiries);
    } catch (requestError) {
      setError(requestError.message || "Could not load contact enquiries.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadInquiries);
  }, [loadInquiries]);

  const statusOptions = useMemo(
    () => ["All", ...new Set(inquiries.map((item) => item.status).filter(Boolean))],
    [inquiries],
  );

  const filteredInquiries = useMemo(() => {
    const query = search.trim().toLowerCase();
    return inquiries.filter((inquiry) => {
      const matchesStatus = statusFilter === "All" || inquiry.status === statusFilter;
      const matchesQuery =
        !query ||
        [
          inquiry.name,
          inquiry.email,
          inquiry.phone,
          inquiry.subject,
          inquiry.message,
        ].some((value) => (value || "").toLowerCase().includes(query));
      return matchesStatus && matchesQuery;
    });
  }, [inquiries, search, statusFilter]);

  const recentCount = useMemo(
    () => inquiries.filter((item) => isWithinLast7Days(item.createdAt)).length,
    [inquiries],
  );
  const withPhoneCount = useMemo(
    () => inquiries.filter((item) => Boolean(item.phone?.trim())).length,
    [inquiries],
  );

  const hasFilters = Boolean(search.trim() || statusFilter !== "All");

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("All");
  };

  const summaryCards = [
    {
      label: "Total Enquiries",
      value: inquiries.length,
      subtitle: `${filteredInquiries.length} matching current filter`,
      badge: "Inbox",
      icon: Inbox,
      cardBg: "from-[#081A59] via-[#102E7A] to-[#1D4ED8] border-[#38B6FF]/30 shadow-blue-950/20",
      glowClass: "bg-[#38B6FF]/35",
      dotClass: "bg-[#38B6FF]",
      onClick: resetFilters,
      selected: statusFilter === "All",
    },
    {
      label: "Last 7 Days",
      value: recentCount,
      subtitle: "Recent customer submissions",
      badge: "Recent",
      icon: Clock3,
      cardBg: "from-[#064E3B] via-[#047857] to-[#08C98B] border-emerald-300/30 shadow-emerald-950/20",
      glowClass: "bg-emerald-200/30",
      dotClass: "bg-[#6EE7B7]",
      onClick: resetFilters,
      selected: false,
    },
    {
      label: "With Phone Contact",
      value: withPhoneCount,
      subtitle: "Direct callback ready",
      badge: "Callback",
      icon: Phone,
      cardBg: "from-[#78350F] via-[#B45309] to-[#F59E0B] border-amber-300/30 shadow-amber-950/20",
      glowClass: "bg-amber-200/30",
      dotClass: "bg-amber-200",
      onClick: resetFilters,
      selected: false,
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

        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" />
              Public Contact Form
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Quick Enquiries
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-blue-100/80">
              View and respond to customer messages submitted through the Ozone Enterprises Contact Us page.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadInquiries()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] shadow-lg shadow-emerald-950/25 transition hover:-translate-y-0.5 hover:bg-[#34D399] disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh Inbox
          </button>
        </div>
      </section>

      {/* Rich Gradient Summary Cards */}
      <section aria-label="Enquiry summary" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {summaryCards.map((card) => {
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
                  {card.label}
                </p>
                <p className="mt-1 text-3xl font-black tracking-tight text-white tabular-nums">
                  {card.value}
                </p>
                <p className="mt-1 text-xs font-medium text-white/75">{card.subtitle}</p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Standalone Filter & Search Bar */}
      <section
        aria-label="Search and filter enquiries"
        className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center sm:justify-between"
      >
        {/* Left: Search */}
        <label className="relative block w-full sm:w-80">
          <span className="sr-only">Search contact enquiries</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, subject, email, message..."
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

        {/* Right: Status Select, Reset & View Switch */}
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

          <label className="relative block">
            <span className="sr-only">Filter by status</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter by status"
              className="appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-3 pr-8 text-xs font-bold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
            >
              {statusOptions.map((option) => (
                <option key={option} value={option}>
                  {option === "All" ? "All Statuses" : option}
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

      {/* Content */}
      {error ? (
        <section
          role="alert"
          className="flex flex-col items-center rounded-2xl border border-rose-100 bg-white px-6 py-16 text-center shadow-sm"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-800">Could not load enquiries</h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">{error}</p>
          <button
            type="button"
            onClick={() => void loadInquiries()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#081A59] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#102E7A]"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        </section>
      ) : loading && inquiries.length === 0 ? (
        <div
          role="status"
          className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-white text-sm font-semibold text-slate-500"
        >
          <LoaderCircle className="h-7 w-7 animate-spin text-[#08C98B]" />
          <span>Loading enquiries...</span>
        </div>
      ) : filteredInquiries.length === 0 ? (
        <section className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center shadow-sm">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <MessageSquareText className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-base font-bold text-[#081A59]">
            {hasFilters ? "No matching enquiries" : "No enquiries received yet"}
          </h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            {hasFilters
              ? "Try adjusting your search or resetting the status filter."
              : "Messages submitted on the public Contact Us page will appear here."}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
            >
              Reset filters
            </button>
          )}
        </section>
      ) : viewMode === "grid" ? (
        <section
          aria-label="Enquiry cards"
          className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
        >
          {filteredInquiries.map((inquiry, index) => (
            <article
              key={inquiry.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#081A59] to-[#0B3B8C] text-sm font-black text-white shadow-xs">
                      {(inquiry.name || "C").charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#081A59]">{inquiry.name}</p>
                      <p className="truncate text-[11px] font-medium text-slate-400">
                        S No. {index + 1} · {formatDate(inquiry.createdAt)}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700 ring-1 ring-amber-200/80">
                    {inquiry.status}
                  </span>
                </div>

                <h3 className="mt-4 line-clamp-1 text-sm font-extrabold text-[#081A59]">
                  {inquiry.subject}
                </h3>
                <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-slate-600">
                  {inquiry.message}
                </p>

                <div className="mt-3 space-y-1 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs">
                  <a
                    href={`mailto:${inquiry.email}`}
                    className="flex items-center gap-1.5 truncate font-semibold text-[#059669] hover:underline"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{inquiry.email}</span>
                  </a>
                  <p className="flex items-center gap-1.5 text-slate-500">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{inquiry.phone || "No phone provided"}</span>
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setSelectedInquiry(inquiry)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-sky-300 hover:bg-sky-50"
                >
                  <Eye className="h-3.5 w-3.5 text-[#38B6FF]" />
                  View Message
                </button>
                <a
                  href={`mailto:${inquiry.email}?subject=${encodeURIComponent(`Re: ${inquiry.subject || "Your Enquiry"}`)}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#081A59] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#102E7A]"
                >
                  <Mail className="h-3.5 w-3.5" />
                  Reply
                </a>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-extrabold tracking-tight text-[#081A59] sm:text-lg">
                Enquiry Inbox
              </h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600 tabular-nums">
                {filteredInquiries.length}
              </span>
            </div>
            <p className="text-xs font-medium text-slate-500">
              Click any enquiry to view the full message or reply directly.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[940px] border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-[#08C98B]/40 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] text-[11px] font-bold uppercase tracking-wider text-sky-100">
                  <th scope="col" className="w-16 px-4 py-4 text-center text-white">
                    S No
                  </th>
                  <th scope="col" className="px-4 py-4">
                    Received
                  </th>
                  <th scope="col" className="px-4 py-4 text-white">
                    Customer
                  </th>
                  <th scope="col" className="px-4 py-4">
                    Contact
                  </th>
                  <th scope="col" className="px-4 py-4">
                    Subject &amp; Message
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
                {filteredInquiries.map((inquiry, index) => (
                  <tr key={inquiry.id} className="align-top text-sm text-slate-700 transition hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-4 py-4 text-center text-xs font-bold text-slate-500 tabular-nums">
                      {index + 1}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-xs font-medium text-slate-500">
                      <CalendarDays className="mr-1 inline h-3.5 w-3.5 text-slate-400" />
                      {formatDate(inquiry.createdAt)}
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#081A59] to-[#0B3B8C] text-xs font-black text-white">
                          {(inquiry.name || "C").charAt(0).toUpperCase()}
                        </span>
                        <span className="font-bold text-[#081A59]">{inquiry.name}</span>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <a
                        className="block text-xs font-semibold text-[#059669] hover:underline"
                        href={`mailto:${inquiry.email}`}
                      >
                        {inquiry.email}
                      </a>
                      <span className="mt-1 block text-xs text-slate-500">
                        {inquiry.phone || "No phone provided"}
                      </span>
                    </td>

                    <td className="max-w-sm px-4 py-4">
                      <p className="truncate text-xs font-extrabold text-[#081A59]">
                        {inquiry.subject}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                        {inquiry.message}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-4 py-4">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200/80">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                        {inquiry.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedInquiry(inquiry)}
                          aria-label={`View enquiry from ${inquiry.name}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-sky-300 hover:bg-sky-50"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#38B6FF]" />
                          View
                        </button>
                        <a
                          href={`mailto:${inquiry.email}?subject=${encodeURIComponent(`Re: ${inquiry.subject || "Your Enquiry"}`)}`}
                          aria-label={`Reply to ${inquiry.name}`}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-[#059669]"
                          title="Reply via email"
                        >
                          <Mail className="h-4 w-4" />
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {selectedInquiry && (
        <EnquiryDetailsModal
          inquiry={selectedInquiry}
          onClose={() => setSelectedInquiry(null)}
        />
      )}
    </div>
  );
}
