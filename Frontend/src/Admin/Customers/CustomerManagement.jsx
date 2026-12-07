import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  FileSpreadsheet,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import api from "../../api";

const initialForm = {
  customerId: "",
  customerName: "",
  mobileNumber: "",
  alternateMobileNumber: "",
  email: "",
  doorNumber: "",
  streetName: "",
  areaLocality: "",
  city: "",
  district: "",
  state: "Tamil Nadu",
  country: "India",
  notes: "",
  status: "Active",
};

const pageSize = 10;

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(date);
}

function customerPayload(form) {
  return {
    customerName: form.customerName.trim(),
    mobileNumber: form.mobileNumber.trim(),
    alternateMobileNumber: form.alternateMobileNumber.trim(),
    email: form.email.trim(),
    doorNumber: form.doorNumber.trim(),
    streetName: form.streetName.trim(),
    areaLocality: form.areaLocality.trim(),
    city: form.city.trim(),
    district: form.district.trim(),
    state: form.state.trim(),
    country: form.country.trim(),
    notes: form.notes.trim(),
    status: form.status,
  };
}

function DetailModal({ customer, onClose, onEdit }) {
  const address = [
    customer.doorNumber,
    customer.streetName,
    customer.areaLocality,
    customer.city,
    customer.district,
    customer.state,
    customer.country,
  ].filter(Boolean);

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
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#064A41] to-[#008577] px-5 py-4 text-white sm:px-7">
          <div className="min-w-0">
            <p className="font-mono text-xs font-bold text-emerald-100">
              {customer.customerId}
            </p>
            <h2 id="customer-detail-title" className="mt-1 truncate text-lg font-extrabold">
              {customer.customerName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customer details"
            className="rounded-xl border border-white/20 bg-white/10 p-2 text-white transition hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-6 overflow-y-auto p-5 sm:p-7">
          <section aria-labelledby="customer-contact-heading">
            <h3 id="customer-contact-heading" className="mb-3 text-sm font-extrabold text-[#064A41]">
              Customer information
            </h3>
            <dl className="grid gap-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2">
              <div><dt className="text-xs font-semibold text-slate-500">Mobile number</dt><dd className="mt-1 text-sm font-medium text-slate-900">{customer.mobileNumber}</dd></div>
              <div><dt className="text-xs font-semibold text-slate-500">Alternate mobile</dt><dd className="mt-1 text-sm font-medium text-slate-900">{customer.alternateMobileNumber || "—"}</dd></div>
              <div><dt className="text-xs font-semibold text-slate-500">Email</dt><dd className="mt-1 break-all text-sm font-medium text-slate-900">{customer.email || "—"}</dd></div>
              <div><dt className="text-xs font-semibold text-slate-500">Status</dt><dd className="mt-1 text-sm font-medium text-slate-900">{customer.status}</dd></div>
            </dl>
          </section>

          <section aria-labelledby="customer-address-heading">
            <h3 id="customer-address-heading" className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#064A41]">
              <MapPin className="h-4 w-4" />
              Address
            </h3>
            <p className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-sm leading-6 text-slate-700">
              {address.length ? address.join(", ") : "No address provided."}
            </p>
          </section>

          <section aria-labelledby="customer-notes-heading">
            <h3 id="customer-notes-heading" className="mb-3 text-sm font-extrabold text-[#064A41]">
              Customer notes
            </h3>
            <p className="whitespace-pre-wrap rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-sm leading-6 text-slate-700">
              {customer.notes || "No notes."}
            </p>
          </section>

          <section aria-labelledby="customer-history-heading">
            <h3 id="customer-history-heading" className="mb-3 text-sm font-extrabold text-[#064A41]">
              Loan, billing, and order history
            </h3>
            <p className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm leading-6 text-slate-600">
              Transaction history is not connected yet because this project does not currently have loan, billing, or order records linked to customers.
            </p>
          </section>
        </div>

        <footer className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/80 px-5 py-4 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => onEdit(customer)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#064A41] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#008577]"
          >
            <Pencil className="h-4 w-4" />
            Edit customer
          </button>
        </footer>
      </section>
    </div>
  );
}

function CustomerFormModal({ customer, saving, onClose, onSubmit }) {
  const [form, setForm] = useState(() => ({ ...initialForm, ...customer }));
  const [validationError, setValidationError] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setValidationError("");
    if (!/^\d{10}$/.test(form.mobileNumber.trim())) {
      setValidationError("Mobile number must contain exactly 10 digits.");
      return;
    }
    if (
      form.alternateMobileNumber &&
      !/^\d{10}$/.test(form.alternateMobileNumber.trim())
    ) {
      setValidationError("Alternate mobile number must contain exactly 10 digits.");
      return;
    }
    onSubmit(customerPayload(form));
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#008577] focus:ring-4 focus:ring-emerald-500/10";
  const labelClass = "mb-1.5 block text-xs font-bold text-slate-600";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-form-title"
        className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#064A41] to-[#008577] px-5 py-4 text-white sm:px-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-100">
              Customer management
            </p>
            <h2 id="customer-form-title" className="mt-1 text-lg font-extrabold">
              {customer ? "Edit customer" : "Add new customer"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close customer form"
            className="rounded-xl border border-white/20 bg-white/10 p-2 text-white transition hover:bg-white/20 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="space-y-6 overflow-y-auto p-5 sm:p-7">
          <section>
            <h3 className="mb-3 text-sm font-extrabold text-[#064A41]">Customer information</h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label>
                <span className={labelClass}>Customer ID</span>
                <input
                  value={customer?.customerId || "Generated automatically"}
                  readOnly
                  className={`${inputClass} bg-slate-50 text-slate-500`}
                />
              </label>
              <label>
                <span className={labelClass}>Customer name <span className="text-rose-600">*</span></span>
                <input
                  name="customerName"
                  value={form.customerName}
                  onChange={handleChange}
                  maxLength={150}
                  required
                  autoFocus
                  className={inputClass}
                />
              </label>
              <label>
                <span className={labelClass}>Mobile number <span className="text-rose-600">*</span></span>
                <input
                  name="mobileNumber"
                  type="tel"
                  inputMode="numeric"
                  value={form.mobileNumber}
                  onChange={handleChange}
                  maxLength={10}
                  pattern="[0-9]{10}"
                  title="Enter exactly 10 digits"
                  required
                  className={inputClass}
                />
              </label>
              <label>
                <span className={labelClass}>Alternate mobile number</span>
                <input
                  name="alternateMobileNumber"
                  type="tel"
                  inputMode="numeric"
                  value={form.alternateMobileNumber}
                  onChange={handleChange}
                  maxLength={10}
                  pattern="[0-9]{10}"
                  title="Enter exactly 10 digits, or leave blank"
                  className={inputClass}
                />
              </label>
              <label>
                <span className={labelClass}>Email address</span>
                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  maxLength={254}
                  className={inputClass}
                />
              </label>
              <label>
                <span className={labelClass}>Customer status</span>
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </label>
            </div>
          </section>

          <section>
            <h3 className="mb-3 text-sm font-extrabold text-[#064A41]">Address information</h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label>
                <span className={labelClass}>Door / house number</span>
                <input name="doorNumber" value={form.doorNumber} onChange={handleChange} maxLength={80} className={inputClass} />
              </label>
              <label>
                <span className={labelClass}>Street name</span>
                <input name="streetName" value={form.streetName} onChange={handleChange} maxLength={150} className={inputClass} />
              </label>
              <label>
                <span className={labelClass}>Area / locality</span>
                <input name="areaLocality" value={form.areaLocality} onChange={handleChange} maxLength={150} className={inputClass} />
              </label>
              <label>
                <span className={labelClass}>City</span>
                <input name="city" value={form.city} onChange={handleChange} maxLength={100} className={inputClass} />
              </label>
              <label>
                <span className={labelClass}>District</span>
                <input name="district" value={form.district} onChange={handleChange} maxLength={100} className={inputClass} />
              </label>
              <label>
                <span className={labelClass}>State</span>
                <input name="state" value={form.state} onChange={handleChange} maxLength={100} className={inputClass} />
              </label>
              <label>
                <span className={labelClass}>Country</span>
                <input name="country" value={form.country} onChange={handleChange} maxLength={100} className={inputClass} />
              </label>
            </div>
          </section>

          <section>
            <h3 className="mb-3 text-sm font-extrabold text-[#064A41]">Customer notes</h3>
            <textarea
              name="notes"
              value={form.notes}
              onChange={handleChange}
              maxLength={5000}
              rows={3}
              className={inputClass}
              placeholder="Optional notes about this customer"
            />
          </section>

          {validationError && (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              {validationError}
            </p>
          )}

          <footer className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#064A41] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#008577] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : null}
              {saving ? "Saving…" : customer ? "Save changes" : "Add customer"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default function CustomerManagement() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const refreshCustomers = useCallback(async () => {
    setLoading(true);
    setRefreshing(true);
    setLoadError(null);
    try {
      const { data } = await api.get("/api/admin/customers");
      if (!Array.isArray(data?.customers)) {
        throw new Error("The customer list response was invalid.");
      }
      setCustomers(data.customers);
    } catch (error) {
      setLoadError(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(refreshCustomers);
  }, [refreshCustomers]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [viewingCustomer, setViewingCustomer] = useState(null);

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return customers.filter((customer) => {
      const matchesSearch =
        !query ||
        [customer.customerName, customer.customerId, customer.mobileNumber]
          .some((value) => (value || "").toLowerCase().includes(query));
      const matchesStatus = statusFilter === "All" || customer.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [customers, search, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filteredCustomers.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageCustomers = filteredCustomers.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const activeCount = customers.filter((customer) => customer.status === "Active").length;

  const openAddForm = () => {
    setEditingCustomer(null);
    setFormOpen(true);
  };

  const openEditForm = (customer) => {
    setViewingCustomer(null);
    setEditingCustomer(customer);
    setFormOpen(true);
  };

  const handleSubmit = async (payload) => {
    setSaving(true);
    try {
      if (editingCustomer) {
        await api.put(
          `/api/admin/customers/${encodeURIComponent(editingCustomer.customerId)}`,
          payload,
        );
        toast.success("Customer updated successfully.");
      } else {
        const { data } = await api.post("/api/admin/customers", payload);
        toast.success(`Customer added: ${data.customer.customerId}`);
      }
      setFormOpen(false);
      setEditingCustomer(null);
      await refreshCustomers();
    } catch (error) {
      toast.error(error.message || "Could not save this customer.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (customer) => {
    if (
      !window.confirm(
        `Delete ${customer.customerName} (${customer.customerId})? This cannot be undone.`,
      )
    ) {
      return;
    }
    try {
      await api.delete(
        `/api/admin/customers/${encodeURIComponent(customer.customerId)}`,
      );
      toast.success("Customer deleted.");
      await refreshCustomers();
    } catch (error) {
      toast.error(error.message || "Could not delete this customer.");
    }
  };

  const exportRows = filteredCustomers.map((customer) => ({
    "Customer ID": customer.customerId,
    "Customer Name": customer.customerName,
    "Mobile Number": customer.mobileNumber,
    "Alternate Mobile Number": customer.alternateMobileNumber,
    "Email Address": customer.email,
    "Door / House Number": customer.doorNumber,
    "Street Name": customer.streetName,
    "Area / Locality": customer.areaLocality,
    City: customer.city,
    District: customer.district,
    State: customer.state,
    Country: customer.country,
    Notes: customer.notes,
    Status: customer.status,
    "Created At": customer.createdAt,
  }));

  const exportExcel = () => {
    const sheet = XLSX.utils.json_to_sheet(exportRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, "Customers");
    XLSX.writeFile(workbook, "customers.xlsx");
  };

  const exportPdf = () => {
    const document = new jsPDF({ orientation: "landscape" });
    document.setFontSize(16);
    document.text("Customer List", 14, 15);
    autoTable(document, {
      startY: 22,
      head: [["Customer ID", "Name", "Mobile", "Alternate", "Email", "City", "Status"]],
      body: filteredCustomers.map((customer) => [
        customer.customerId,
        customer.customerName,
        customer.mobileNumber,
        customer.alternateMobileNumber || "—",
        customer.email || "—",
        customer.city || "—",
        customer.status,
      ]),
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [6, 74, 65] },
    });
    document.save("customers.pdf");
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none transition focus:border-[#008577] focus:ring-4 focus:ring-emerald-500/10";

  return (
    <div className="space-y-6 pb-6">
      <section className="flex flex-col justify-between gap-5 rounded-3xl bg-gradient-to-br from-[#064A41] via-[#075F51] to-[#008577] p-6 text-white shadow-[0_18px_45px_rgba(6,74,65,0.2)] sm:flex-row sm:items-center sm:p-7">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200/30 bg-white/10 px-3 py-1 text-xs font-bold text-emerald-100">
            <UserRound className="h-3.5 w-3.5" />
            Gold shop customer records
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Customer Management
          </h1>
          <p className="mt-1.5 text-sm text-emerald-50/85">
            Maintain customer details and contact information for your shop.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportExcel}
            disabled={!filteredCustomers.length}
            className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2.5 text-sm font-bold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Excel
          </button>
          <button
            type="button"
            onClick={exportPdf}
            disabled={!filteredCustomers.length}
            className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2.5 text-sm font-bold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileText className="h-4 w-4" />
            PDF
          </button>
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-[#064A41] shadow-sm transition hover:-translate-y-0.5 hover:bg-emerald-50"
          >
            <Plus className="h-4 w-4" />
            Add Customer
          </button>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2" aria-label="Customer totals">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Total customers</p>
          <p className="mt-2 text-3xl font-black text-[#064A41] tabular-nums">
            {customers.length.toLocaleString()}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Active customers</p>
          <p className="mt-2 text-3xl font-black text-emerald-700 tabular-nums">
            {activeCount.toLocaleString()}
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block w-full sm:max-w-md">
          <span className="sr-only">Search customers by name, ID, or mobile</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search name, customer ID, or mobile"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#008577] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="customer-status-filter">Filter by status</label>
          <select
            id="customer-status-filter"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
            className={`${inputClass} w-full sm:w-36`}
          >
            <option value="All">All statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
          <button
            type="button"
            onClick={() => void refreshCustomers()}
            disabled={refreshing}
            aria-label="Refresh customers"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          </button>
        </div>
      </section>

      {loadError && (
        <div role="alert" className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
          <ShieldAlert className="h-5 w-5 shrink-0" />
          <span>{loadError.message || "Could not load customers."}</span>
          <button type="button" onClick={() => void refreshCustomers()} className="ml-auto font-bold underline">
            Retry
          </button>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        {loading && customers.length === 0 ? (
          <div className="p-12 text-center text-sm font-medium text-slate-500" role="status">
            Loading customers…
          </div>
        ) : pageCustomers.length === 0 ? (
          <div className="p-12 text-center">
            <UserRound className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-600">
              {search || statusFilter !== "All"
                ? "No customers match your filters."
                : "No customers have been added yet."}
            </p>
            {!search && statusFilter === "All" && (
              <button type="button" onClick={openAddForm} className="mt-4 text-sm font-bold text-[#008577] hover:underline">
                Add your first customer
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] border-collapse text-left">
                <thead>
                  <tr className="bg-gradient-to-r from-[#064A41] to-[#008577] text-[11px] font-bold uppercase tracking-wider text-white">
                    <th scope="col" className="px-5 py-4">Customer</th>
                    <th scope="col" className="px-5 py-4">Mobile</th>
                    <th scope="col" className="px-5 py-4">Email</th>
                    <th scope="col" className="px-5 py-4">Location</th>
                    <th scope="col" className="px-5 py-4">Status</th>
                    <th scope="col" className="px-5 py-4">Created</th>
                    <th scope="col" className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pageCustomers.map((customer) => (
                    <tr key={customer.customerId} className="align-middle text-sm text-slate-700 transition hover:bg-emerald-50/30">
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-900">{customer.customerName}</p>
                        <p className="mt-1 font-mono text-xs text-slate-500">{customer.customerId}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-semibold">{customer.mobileNumber}</p>
                        {customer.alternateMobileNumber && (
                          <p className="mt-1 text-xs text-slate-500">{customer.alternateMobileNumber}</p>
                        )}
                      </td>
                      <td className="px-5 py-4">{customer.email || "—"}</td>
                      <td className="px-5 py-4">{[customer.city, customer.district].filter(Boolean).join(", ") || "—"}</td>
                      <td className="px-5 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                          customer.status === "Active"
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                            : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                        }`}>
                          {customer.status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">{formatDate(customer.createdAt)}</td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingCustomer(customer)}
                            aria-label={`View ${customer.customerName}`}
                            title="View details"
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-emerald-50 hover:text-[#064A41]"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditForm(customer)}
                            aria-label={`Edit ${customer.customerName}`}
                            title="Edit customer"
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-emerald-50 hover:text-[#064A41]"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(customer)}
                            aria-label={`Delete ${customer.customerName}`}
                            title="Delete customer"
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
              <span>
                Showing {(currentPage - 1) * pageSize + 1}–
                {Math.min(currentPage * pageSize, filteredCustomers.length)} of{" "}
                {filteredCustomers.length} customers
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={currentPage === 1}
                  aria-label="Previous page"
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="min-w-20 text-center font-semibold">
                  Page {currentPage} of {pageCount}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
                  disabled={currentPage >= pageCount}
                  aria-label="Next page"
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {formOpen && (
        <CustomerFormModal
          key={editingCustomer?.customerId || "new"}
          customer={editingCustomer}
          saving={saving}
          onClose={() => {
            setFormOpen(false);
            setEditingCustomer(null);
          }}
          onSubmit={handleSubmit}
        />
      )}
      {viewingCustomer && (
        <DetailModal
          customer={viewingCustomer}
          onClose={() => setViewingCustomer(null)}
          onEdit={openEditForm}
        />
      )}
    </div>
  );
}
