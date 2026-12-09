import { useCallback, useEffect, useState } from "react";
import {
  BriefcaseBusiness,
  CheckCircle2,
  ChevronDown,
  Edit3,
  Eye,
  LayoutGrid,
  List,
  LoaderCircle,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../api";
import AddServices from "./AddServices";
import ViewService from "./ViewService";
import { serviceIconByName } from "./serviceIcons";

const statusFilters = ["All", "Active", "Inactive"];

function AllServices() {
  const [services, setServices] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [viewMode, setViewMode] = useState("table");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [viewService, setViewService] = useState(null);
  const [formService, setFormService] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ search: search.trim(), status });
      const { data } = await api.get(`/api/admin/services?${params.toString()}`);
      setServices(Array.isArray(data?.services) ? data.services : []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => {
    const timeout = window.setTimeout(loadServices, 250);
    return () => window.clearTimeout(timeout);
  }, [loadServices]);

  const openCreateForm = () => {
    setFormService(null);
    setFormOpen(true);
  };

  const openEditForm = (service) => {
    setFormService(service);
    setFormOpen(true);
  };

  const saveService = async (fields) => {
    setSaving(true);
    try {
      if (formService) {
        await api.put(`/api/admin/services/${formService.id}`, fields);
        toast.success("Service updated.");
      } else {
        await api.post("/api/admin/services", fields);
        toast.success("Service created.");
      }
      setFormOpen(false);
      setFormService(null);
      await loadServices();
    } catch (requestError) {
      toast.error(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteService = async (service) => {
    const confirmed = window.confirm(
      `Permanently delete "${service.title}" (${service.serviceId})? This cannot be undone.`,
    );
    if (!confirmed) return;

    try {
      await api.delete(`/api/admin/services/${service.id}`);
      toast.success("Service deleted.");
      await loadServices();
    } catch (requestError) {
      toast.error(requestError.message);
    }
  };

  const activeCount = services.filter((service) => service.status === "Active").length;
  const inactiveCount = services.filter((service) => service.status === "Inactive").length;

  const summaryCards = [
    {
      label: "Matching Services",
      value: services.length,
      subtitle: status === "All" ? "All service records" : `Filtered: ${status}`,
      badge: "Directory",
      filterValue: "All",
      icon: BriefcaseBusiness,
      cardBg: "from-[#081A59] via-[#102E7A] to-[#1D4ED8] border-[#38B6FF]/30 shadow-blue-950/20",
      glowClass: "bg-[#38B6FF]/35",
      dotClass: "bg-[#38B6FF]",
    },
    {
      label: "Active Services",
      value: activeCount,
      subtitle: "Visible & ready for customers",
      badge: "Live",
      filterValue: "Active",
      icon: CheckCircle2,
      cardBg: "from-[#064E3B] via-[#047857] to-[#08C98B] border-emerald-300/30 shadow-emerald-950/20",
      glowClass: "bg-emerald-200/30",
      dotClass: "bg-[#6EE7B7]",
    },
    {
      label: "Inactive Services",
      value: inactiveCount,
      subtitle: "Archived from active listing",
      badge: "Archived",
      filterValue: "Inactive",
      icon: ShieldAlert,
      cardBg: "from-[#1E293B] via-[#334155] to-[#475569] border-slate-300/25 shadow-slate-950/20",
      glowClass: "bg-slate-300/20",
      dotClass: "bg-slate-300",
    },
  ];

  return (
    <div className="space-y-6 pb-4">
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
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" />
              Catalog Management
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Services Management
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-blue-100/80">
              Create, organize, and maintain Ozone Enterprises installation, maintenance, and fitment service records.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={loadServices}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] shadow-lg shadow-emerald-950/25 transition hover:-translate-y-0.5 hover:bg-[#34D399]"
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} />
              <span>Add Service</span>
            </button>
          </div>
        </div>
      </section>

      {/* Rich Gradient Summary Cards */}
      <section aria-label="Service summary" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          const isSelected = status === card.filterValue;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => setStatus(card.filterValue)}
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
        aria-label="Filter and search services"
        className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center sm:justify-between"
      >
        {/* Left: Search Input */}
        <label className="relative block w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search title, ID, items..."
            aria-label="Search services"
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

        {/* Right: Status Filters, Reset & View Switch */}
        <div className="flex flex-wrap items-center justify-end gap-2.5">
          {(search || status !== "All") && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatus("All");
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-3.5 w-3.5" />
              Reset
            </button>
          )}

          <label className="relative block">
            <span className="sr-only">Filter services by status</span>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              aria-label="Filter services by status"
              className="appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-3 pr-8 text-xs font-bold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
            >
              {statusFilters.map((filter) => (
                <option key={filter} value={filter}>
                  {filter}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </label>

          {/* View Switch */}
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

      {/* Directory Container */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
        {/* Content States */}
        {error ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <p className="mt-4 text-base font-bold text-slate-800">Could not load services</p>
            <p className="mt-1 max-w-md text-sm text-slate-500">{error}</p>
            <button
              type="button"
              onClick={loadServices}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#081A59] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#102a78]"
            >
              <RefreshCw className="h-4 w-4" />
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-sm font-semibold text-slate-500">
            <LoaderCircle className="h-7 w-7 animate-spin text-[#08C98B]" />
            <span>Loading services...</span>
          </div>
        ) : services.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <BriefcaseBusiness className="h-7 w-7" />
            </span>
            <p className="mt-4 text-base font-bold text-[#081A59]">
              {search || status !== "All" ? "No matching services" : "No services created yet"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              {search || status !== "All"
                ? "Try clearing your search or switching the status filter."
                : "Create your first Ozone service entry to manage items and status here."}
            </p>
            {search || status !== "All" ? (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatus("All");
                }}
                className="mt-5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
              >
                Reset filters
              </button>
            ) : (
              <button
                type="button"
                onClick={openCreateForm}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] shadow-md transition hover:bg-[#34D399]"
              >
                <Plus className="h-4 w-4" />
                Add first service
              </button>
            )}
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
            {services.map((service) => {
              const Icon = serviceIconByName[service.icon]?.Icon || BriefcaseBusiness;
              const isActive = service.status === "Active";
              return (
                <article
                  key={service.id}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/40 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:shadow-lg"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#081A59] to-[#0B3B8C] text-white shadow-sm">
                          <Icon className="h-5 w-5" />
                        </span>
                        <div>
                          <span className="font-mono text-[11px] font-bold text-[#059669]">
                            {service.businessCode || service.serviceId}
                          </span>
                          <p className="text-[11px] font-medium text-slate-400">
                            Record #{service.id}
                          </p>
                        </div>
                      </div>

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
                        {service.status}
                      </span>
                    </div>

                    <h3 className="mt-4 text-base font-extrabold text-[#081A59]">
                      {service.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                      {service.description}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {service.items.slice(0, 3).map((item, index) => (
                        <span
                          key={`${service.id}-card-${index}`}
                          className="max-w-[160px] truncate rounded-lg border border-slate-200/80 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600"
                          title={item}
                        >
                          {item}
                        </span>
                      ))}
                      {service.items.length > 3 && (
                        <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                          +{service.items.length - 3} more
                        </span>
                      )}
                      {service.items.length === 0 && (
                        <span className="text-xs italic text-slate-400">No sub-items added</span>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-end border-t border-slate-200/70 pt-3.5">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setViewService(service)}
                        aria-label={`View ${service.title}`}
                        title={`View ${service.title}`}
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditForm(service)}
                        aria-label={`Edit ${service.title}`}
                        title={`Edit ${service.title}`}
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteService(service)}
                        aria-label={`Delete ${service.title}`}
                        title="Delete permanently"
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-[#08C98B]/40 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] text-[11px] font-bold uppercase tracking-wider text-sky-100">
                  <th className="px-4 py-4">S No</th>
                  <th className="px-5 py-4 text-white">Service</th>
                  <th className="px-4 py-4">Service ID</th>
                  <th className="px-4 py-4">Included Items</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-5 py-4 text-right text-white">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {services.map((service, index) => {
                  const Icon = serviceIconByName[service.icon]?.Icon || BriefcaseBusiness;
                  const isActive = service.status === "Active";
                  return (
                    <tr key={service.id} className="group transition hover:bg-slate-50/80">
                      <td className="px-4 py-4 text-sm font-bold tabular-nums text-slate-400">
                        {index + 1}
                      </td>
                      <td className="max-w-xs px-5 py-4">
                        <div className="flex items-start gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#081A59] to-[#0B3B8C] text-white shadow-xs">
                            <Icon className="h-4.5 w-4.5" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[#081A59]">
                              {service.title}
                            </p>
                            <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                              {service.description}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4">
                        <span className="inline-block rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-[#081A59]">
                          {service.businessCode || service.serviceId}
                        </span>
                        {service.businessCode && (
                          <p className="mt-1 font-mono text-[10px] text-slate-400">
                            Legacy ID: {service.serviceId}
                          </p>
                        )}
                        <p className="mt-1 text-[11px] font-medium text-slate-400">
                          ID #{service.id}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex max-w-[220px] flex-wrap gap-1.5">
                          {service.items.slice(0, 2).map((item, index) => (
                            <span
                              key={`${service.id}-${index}`}
                              className="max-w-[120px] truncate rounded-md border border-slate-200/80 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600"
                              title={item}
                            >
                              {item}
                            </span>
                          ))}
                          {service.items.length > 2 && (
                            <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/70">
                              +{service.items.length - 2}
                            </span>
                          )}
                          {service.items.length === 0 && (
                            <span className="text-xs italic text-slate-400">None</span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-4">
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
                          {service.status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewService(service)}
                            aria-label={`View ${service.title}`}
                            title={`View ${service.title}`}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditForm(service)}
                            aria-label={`Edit ${service.title}`}
                            title={`Edit ${service.title}`}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteService(service)}
                            aria-label={`Delete ${service.title}`}
                            title="Delete permanently"
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {formOpen && (
        <AddServices
          key={formService?.id || "new-service"}
          service={formService}
          saving={saving}
          onClose={() => {
            setFormOpen(false);
            setFormService(null);
          }}
          onSave={saveService}
        />
      )}
      {viewService && (
        <ViewService
          service={viewService}
          onClose={() => setViewService(null)}
        />
      )}
    </div>
  );
}

export default AllServices;
