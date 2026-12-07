import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Archive,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Eye,
  LayoutGrid,
  List,
  LoaderCircle,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  UsersRound,
  X,
} from "lucide-react";
import api from "../../api";

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(date);
}

function CustomerDetailsModal({ customer, onClose }) {
  const isActive = customer.status === "Active";
  const displayName = customer.name || customer.username || "Customer";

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
        aria-labelledby="customer-detail-title"
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:px-7">
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 text-base font-black text-white backdrop-blur-md">
              {displayName.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-bold text-emerald-300">
                @{customer.username || "customer"}
              </p>
              <h2 id="customer-detail-title" className="mt-0.5 truncate text-lg font-extrabold">
                {displayName}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customer details"
            className="shrink-0 rounded-xl border border-white/15 bg-white/10 p-2 text-white/85 transition hover:bg-white/20 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-4 overflow-y-auto p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Account Status
              </p>
              <span
                className={`mt-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  isActive
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                    : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isActive ? "bg-emerald-500" : "bg-slate-400"
                  }`}
                />
                {customer.status || "Unknown"}
              </span>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Joined Date
              </p>
              <p className="mt-1 text-xs font-bold text-[#081A59]">
                {formatDate(customer.createdAt)}
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Email Address
              </p>
              {customer.email ? (
                <a
                  href={`mailto:${customer.email}`}
                  className="mt-1 block truncate text-xs font-bold text-[#059669] hover:underline"
                >
                  {customer.email}
                </a>
              ) : (
                <p className="mt-1 text-xs text-slate-500">Not provided</p>
              )}
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Phone Number
              </p>
              {customer.phone ? (
                <a
                  href={`tel:${customer.phone}`}
                  className="mt-1 block text-xs font-bold text-[#081A59] hover:underline"
                >
                  {customer.phone}
                </a>
              ) : (
                <p className="mt-1 text-xs text-slate-500">Not provided</p>
              )}
            </div>
          </div>

          {customer.address && (
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
              <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <MapPin className="h-3 w-3" />
                Address
              </p>
              <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-600">
                {customer.address}
              </p>
            </div>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/80 px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100"
          >
            Close
          </button>

          <div className="flex items-center gap-2">
            {customer.phone && (
              <a
                href={`tel:${customer.phone}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#081A59] transition hover:border-[#08C98B] hover:bg-emerald-50"
              >
                <Phone className="h-3.5 w-3.5 text-[#059669]" />
                Call
              </a>
            )}
            {customer.email && (
              <a
                href={`mailto:${customer.email}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#081A59] to-[#0B3B8C] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:shadow-md"
              >
                <Mail className="h-3.5 w-3.5" />
                Email Customer
              </a>
            )}
          </div>
        </footer>
      </section>
    </div>
  );
}

export default function CustomerUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [viewMode, setViewMode] = useState("table");
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/api/admin/users");
      if (!Array.isArray(data?.users)) {
        throw new Error("The customer list response was invalid.");
      }
      setUsers(data.users);
    } catch (requestError) {
      setError(requestError.message || "Could not load customer accounts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadUsers);
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((user) => {
      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "Active" && user.status === "Active") ||
        (statusFilter === "Inactive" && user.status !== "Active");
      const matchesQuery =
        !query ||
        [user.name, user.username, user.email, user.phone].some((value) =>
          (value || "").toLowerCase().includes(query),
        );
      return matchesStatus && matchesQuery;
    });
  }, [search, statusFilter, users]);

  const activeCount = users.filter((user) => user.status === "Active").length;
  const inactiveCount = users.length - activeCount;
  const hasFilters = Boolean(search.trim() || statusFilter !== "All");

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("All");
  };

  const summaryCards = [
    {
      label: "Total Customers",
      value: users.length.toLocaleString(),
      subtitle: `${filteredUsers.length} matching current view`,
      badge: "Directory",
      filterStatus: "All",
      icon: UsersRound,
      cardBg: "from-[#081A59] via-[#102E7A] to-[#1D4ED8] border-[#38B6FF]/30 shadow-blue-950/20",
      glowClass: "bg-[#38B6FF]/35",
      dotClass: "bg-[#38B6FF]",
    },
    {
      label: "Active Accounts",
      value: activeCount.toLocaleString(),
      subtitle: "Verified & active profiles",
      badge: "Active",
      filterStatus: "Active",
      icon: CheckCircle2,
      cardBg: "from-[#064E3B] via-[#047857] to-[#08C98B] border-emerald-300/30 shadow-emerald-950/20",
      glowClass: "bg-emerald-200/30",
      dotClass: "bg-[#6EE7B7]",
    },
    {
      label: "Inactive Accounts",
      value: inactiveCount.toLocaleString(),
      subtitle: "Disabled or pending accounts",
      badge: "Inactive",
      filterStatus: "Inactive",
      icon: Archive,
      cardBg: "from-[#1E293B] via-[#334155] to-[#475569] border-slate-300/25 shadow-slate-950/20",
      glowClass: "bg-slate-300/20",
      dotClass: "bg-slate-300",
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
              Customer Accounts
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Customers Directory
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-blue-100/80">
              View registered Ozone Enterprises customer accounts, contact details, and account statuses.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadUsers()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] shadow-lg shadow-emerald-950/25 transition hover:-translate-y-0.5 hover:bg-[#34D399] disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh List
          </button>
        </div>
      </section>

      {/* Rich Gradient Summary Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3" aria-label="Customer totals">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          const isSelected = statusFilter === card.filterStatus;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => setStatusFilter(card.filterStatus)}
              className={`group relative isolate flex flex-col justify-between overflow-hidden rounded-2xl border bg-gradient-to-br ${card.cardBg} p-5 text-left text-white shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                isSelected ? "ring-2 ring-white/70 ring-offset-2 ring-offset-[#F4F7FB]" : ""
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
        aria-label="Search and filter customers"
        className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center sm:justify-between"
      >
        {/* Left: Search */}
        <label className="relative block w-full sm:w-80">
          <span className="sr-only">Search customers</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, username, email, phone..."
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
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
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
          <h2 className="mt-4 text-base font-bold text-slate-800">Could not load customers</h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">{error}</p>
          <button
            type="button"
            onClick={() => void loadUsers()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#081A59] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#102E7A]"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        </section>
      ) : loading && users.length === 0 ? (
        <div
          role="status"
          className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-white text-sm font-semibold text-slate-500"
        >
          <LoaderCircle className="h-7 w-7 animate-spin text-[#08C98B]" />
          <span>Loading customer accounts...</span>
        </div>
      ) : filteredUsers.length === 0 ? (
        <section className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center shadow-sm">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <UsersRound className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-base font-bold text-[#081A59]">
            {hasFilters ? "No matching customers" : "No customer accounts found"}
          </h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            {hasFilters
              ? "Try adjusting your search or resetting the status filter."
              : "Registered customer accounts will appear here."}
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
          aria-label="Customer cards"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          {filteredUsers.map((user, index) => {
            const isActive = user.status === "Active";
            const displayName = user.name || user.username || "Customer";
            return (
              <article
                key={user.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#081A59] to-[#0B3B8C] text-sm font-black text-white shadow-xs">
                        {displayName.charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#081A59]">{displayName}</p>
                        <p className="truncate font-mono text-[11px] font-semibold text-slate-400">
                          S No. {index + 1} · @{user.username || "—"}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                        isActive
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                          : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isActive ? "bg-emerald-500" : "bg-slate-400"
                        }`}
                      />
                      {user.status || "Unknown"}
                    </span>
                  </div>

                  <div className="mt-4 space-y-1.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs">
                    <p className="flex items-center gap-2 truncate text-slate-600">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
                      <span className="truncate font-semibold">{user.email || "No email"}</span>
                    </p>
                    <p className="flex items-center gap-2 text-slate-600">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-[#38B6FF]" />
                      <span>{user.phone || "No phone"}</span>
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                    <CalendarDays className="h-3.5 w-3.5" />
                    Joined {formatDate(user.createdAt)}
                  </span>

                  <button
                    type="button"
                    onClick={() => setSelectedCustomer(user)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-sky-300 hover:bg-sky-50"
                  >
                    <Eye className="h-3.5 w-3.5 text-[#38B6FF]" />
                    Details
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-extrabold tracking-tight text-[#081A59] sm:text-lg">
                Registered Customers
              </h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600 tabular-nums">
                {filteredUsers.length}
              </span>
            </div>
            <p className="text-xs font-medium text-slate-500">
              View customer contact profiles and registration timeline.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-[#08C98B]/40 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] text-[11px] font-bold uppercase tracking-wider text-sky-100">
                  <th scope="col" className="w-16 px-4 py-4 text-center text-white">
                    S No
                  </th>
                  <th scope="col" className="px-4 py-4 text-white">
                    Customer
                  </th>
                  <th scope="col" className="px-4 py-4">
                    Username
                  </th>
                  <th scope="col" className="px-4 py-4">
                    Contact
                  </th>
                  <th scope="col" className="px-4 py-4">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-4">
                    Joined
                  </th>
                  <th scope="col" className="px-5 py-4 text-right text-white">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((user, index) => {
                  const isActive = user.status === "Active";
                  const displayName = user.name || user.username || "Customer";
                  return (
                    <tr key={user.id} className="text-sm text-slate-700 transition hover:bg-slate-50/80">
                      <td className="whitespace-nowrap px-4 py-4 text-center text-xs font-bold text-slate-500 tabular-nums">
                        {index + 1}
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#081A59] to-[#0B3B8C] text-xs font-black text-white shadow-xs">
                            {displayName.charAt(0).toUpperCase()}
                          </span>
                          <span className="font-bold text-[#081A59]">{user.name || "—"}</span>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4">
                        <span className="inline-block rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-[#081A59]">
                          @{user.username || "—"}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-xs">
                        {user.email ? (
                          <a
                            href={`mailto:${user.email}`}
                            className="block font-semibold text-[#059669] hover:underline"
                          >
                            {user.email}
                          </a>
                        ) : (
                          <span className="text-slate-400">No email</span>
                        )}
                        <span className="mt-0.5 block text-slate-500">
                          {user.phone || "No phone"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            isActive
                              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                              : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isActive ? "bg-emerald-500" : "bg-slate-400"
                            }`}
                          />
                          {user.status || "Unknown"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-xs font-medium text-slate-500">
                        <CalendarDays className="mr-1 inline h-3.5 w-3.5 text-slate-400" />
                        {formatDate(user.createdAt)}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedCustomer(user)}
                          aria-label={`View ${displayName}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-sky-300 hover:bg-sky-50"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#38B6FF]" />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {selectedCustomer && (
        <CustomerDetailsModal
          customer={selectedCustomer}
          onClose={() => setSelectedCustomer(null)}
        />
      )}
    </div>
  );
}
