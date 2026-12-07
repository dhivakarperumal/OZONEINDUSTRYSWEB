import { useCallback, useEffect, useState } from "react";
import {
  BriefcaseBusiness,
  CalendarDays,
  Check,
  ChevronDown,
  Edit3,
  LoaderCircle,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../api";
import AddServices from "./AddServices";
import { serviceIconByName } from "./serviceIcons";

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function AllServices() {
  const [services, setServices] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formService, setFormService] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ search: search.trim(), status });
      const { data } = await api.get(`/api/admin/services?${params.toString()}`);
      setServices(data.services);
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

  const deactivateService = async (service) => {
    const confirmed = window.confirm(
      `Deactivate "${service.title}" (${service.serviceId})? It will remain in the service history.`,
    );
    if (!confirmed) return;

    try {
      await api.delete(`/api/admin/services/${service.id}`);
      toast.success("Service deactivated.");
      await loadServices();
    } catch (requestError) {
      toast.error(requestError.message);
    }
  };

  const activeCount = services.filter((service) => service.status === "Active").length;
  const inactiveCount = services.filter((service) => service.status === "Inactive").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-100">
            <BriefcaseBusiness className="h-3.5 w-3.5" />
            Catalog management
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#081A59] sm:text-3xl">
            Services
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Create and manage service records for this admin account.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#081A59] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-950/10 transition hover:-translate-y-0.5 hover:bg-[#102a78]"
        >
          <Plus className="h-4 w-4" />
          Add service
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Matching services", value: services.length, icon: BriefcaseBusiness },
          { label: "Active", value: activeCount, icon: Check },
          { label: "Inactive", value: inactiveCount, icon: ShieldAlert },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-[#081A59]">
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold text-slate-500">{label}</p>
              <p className="text-xl font-extrabold text-[#081A59]">{value}</p>
            </div>
          </div>
        ))}
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <h2 className="font-bold text-slate-800">Service directory</h2>
            <p className="mt-0.5 text-xs text-slate-500">Search, filter, edit, or deactivate your services.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative block sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search services..."
                aria-label="Search services"
                className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <label className="relative block">
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                aria-label="Filter by service status"
                className="w-full appearance-none rounded-lg border border-slate-200 bg-white py-2.5 pl-3 pr-9 text-sm font-medium text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 sm:w-36"
              >
                <option value="All">All statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </label>
          </div>
        </div>

        {error ? (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <ShieldAlert className="h-9 w-9 text-rose-500" />
            <p className="mt-3 font-semibold text-slate-800">Could not load services</p>
            <p className="mt-1 max-w-md text-sm text-slate-500">{error}</p>
            <button
              type="button"
              onClick={loadServices}
              className="mt-4 rounded-lg bg-[#081A59] px-4 py-2 text-sm font-semibold text-white"
            >
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="flex min-h-56 items-center justify-center gap-2 text-sm font-medium text-slate-500">
            <LoaderCircle className="h-5 w-5 animate-spin text-emerald-600" />
            Loading services...
          </div>
        ) : services.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400">
              <BriefcaseBusiness className="h-6 w-6" />
            </span>
            <p className="mt-3 font-semibold text-slate-800">
              {search || status !== "All" ? "No matching services" : "No services yet"}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {search || status !== "All"
                ? "Try a different search or status filter."
                : "Add your first service to get started."}
            </p>
            {!search && status === "All" && (
              <button
                type="button"
                onClick={openCreateForm}
                className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-emerald-700"
              >
                Add service
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] border-collapse text-left">
              <thead>
                <tr className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Service ID</th>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Icon</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Created date</th>
                  <th className="px-4 py-3">Updated date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {services.map((service) => {
                  const Icon = serviceIconByName[service.icon]?.Icon || BriefcaseBusiness;
                  return (
                    <tr key={service.id} className="transition hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 text-sm font-semibold text-slate-500">{service.id}</td>
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#081A59]">{service.serviceId}</td>
                      <td className="max-w-56 px-4 py-3.5">
                        <p className="truncate text-sm font-bold text-slate-800">{service.title}</p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">{service.description}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700" title={service.icon}>
                          <Icon className="h-4.5 w-4.5" />
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-slate-600">
                        <div className="flex max-w-48 flex-wrap gap-1">
                          {service.items.slice(0, 2).map((item, index) => (
                            <span
                              key={`${service.id}-${index}`}
                              className="max-w-28 truncate rounded-md bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-600"
                              title={item}
                            >
                              {item}
                            </span>
                          ))}
                          {service.items.length > 2 && (
                            <span className="rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">
                              +{service.items.length - 2}
                            </span>
                          )}
                          {service.items.length === 0 && (
                            <span className="text-slate-400">None</span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                        <CalendarDays className="mr-1 inline h-3.5 w-3.5" />
                        {formatDate(service.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                        {formatDate(service.updatedAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          service.status === "Active"
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100"
                            : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                        }`}>
                          {service.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditForm(service)}
                            aria-label={`Edit ${service.title}`}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-700"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deactivateService(service)}
                            disabled={service.status === "Inactive"}
                            aria-label={`Deactivate ${service.title}`}
                            title={service.status === "Inactive" ? "Already inactive" : "Deactivate service"}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30"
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
    </div>
  );
}

export default AllServices;