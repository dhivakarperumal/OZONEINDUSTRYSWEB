import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileSpreadsheet,
  FileText,
  LayoutGrid,
  List,
  LoaderCircle,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import api from "../../api";
import DateFilter from "../DateFilter/DateFilter.jsx";
import {
  DEFAULT_DATE_RANGE,
  withDateRange,
} from "../DateFilter/dateFilterUtils.js";

const initialForm = {
  customerId: "",
  customerName: "",
  mobileNumber: "",
  alternateMobileNumber: "",
  email: "",
  gstNumber: "",
  fullAddress: "",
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
    email: (form.email || "").trim(),
    gstNumber: form.gstNumber.trim(),
    fullAddress: form.fullAddress.trim(),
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

function DetailModal({ customer, onClose, onEdit, onCreateQuotation }) {
  const address = customer.fullAddress || [
    customer.doorNumber,
    customer.streetName,
    customer.areaLocality,
    customer.city,
    customer.district,
    customer.state,
    customer.country,
  ].filter(Boolean).join(", ");
  const isActive = customer.status === "Active";
  const displayName = customer.customerName || "Customer";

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
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15 text-base font-black text-white">
              {displayName.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="font-mono text-xs font-bold text-emerald-300">
                {customer.customerId}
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

        <div className="space-y-5 overflow-y-auto p-5 sm:p-6">
          <div className="grid gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:grid-cols-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Account Status
              </p>
              <div className="mt-1.5">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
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
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Created Date
              </p>
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-bold text-[#081A59]">
                <CalendarDays className="h-4 w-4 text-[#059669]" />
                {formatDate(customer.createdAt)}
              </p>
            </div>
          </div>

          <section aria-labelledby="customer-contact-heading" className="grid gap-3 sm:grid-cols-2">
            <h3 id="customer-contact-heading" className="sr-only">
              Customer contact information
            </h3>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <Phone className="h-3.5 w-3.5 text-[#38B6FF]" />
                Mobile Numbers
              </p>
              <p className="mt-1.5 text-sm font-bold text-[#081A59]">
                {customer.mobileNumber || "—"}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Alt: {customer.alternateMobileNumber || "—"}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <Mail className="h-3.5 w-3.5 text-[#059669]" />
                Email Address
              </p>
              {customer.email ? (
                <a
                  href={`mailto:${customer.email}`}
                  className="mt-1.5 block break-all text-sm font-bold text-[#059669] hover:underline"
                >
                  {customer.email}
                </a>
              ) : (
                <p className="mt-1.5 text-sm font-semibold text-slate-400">No email provided</p>
              )}
            </div>
          </section>

          <section
            aria-labelledby="customer-address-heading"
            className="rounded-2xl border border-slate-200/80 bg-white p-4"
          >
            <h3
              id="customer-address-heading"
              className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400"
            >
              <MapPin className="h-3.5 w-3.5 text-[#081A59]" />
              Address
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
              {address || "No address provided."}
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200/80 bg-white p-4">
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              GST Number
            </h3>
            <p className="mt-1.5 text-sm text-slate-700">
              {customer.gstNumber || "No GST number provided."}
            </p>
          </section>

          <section
            aria-labelledby="customer-notes-heading"
            className="rounded-2xl border border-sky-100 bg-sky-50/60 p-4"
          >
            <h3
              id="customer-notes-heading"
              className="text-[10px] font-bold uppercase tracking-wider text-sky-900"
            >
              Customer Notes
            </h3>
            <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {customer.notes || "No notes recorded for this customer."}
            </p>
          </section>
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
            {customer.mobileNumber && (
              <a
                href={`tel:${customer.mobileNumber}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#081A59] transition hover:border-[#08C98B] hover:bg-emerald-50"
              >
                <Phone className="h-3.5 w-3.5 text-[#059669]" />
                Call
              </a>
            )}
            <button
              type="button"
              onClick={() => onCreateQuotation(customer)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#08C98B] bg-[#08C98B] px-4 py-2 text-xs font-bold text-[#04241C] transition hover:bg-[#34D399]"
            >
              <FileText className="h-3.5 w-3.5" />
              Create Quotation
            </button>
            <button
              type="button"
              onClick={() => onEdit(customer)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#081A59] to-[#0B3B8C] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:shadow-md"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Customer
            </button>
          </div>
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
    "w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10";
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
        className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:px-7">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              <UserRound className="h-3.5 w-3.5" />
              Customer Directory
            </p>
            <h2 id="customer-form-title" className="mt-1 text-lg font-extrabold">
              {customer ? "Edit Customer" : "Add New Customer"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close customer form"
            className="rounded-xl border border-white/15 bg-white/10 p-2 text-white/85 transition hover:bg-white/20 hover:text-white disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="space-y-6 overflow-y-auto p-5 sm:p-7">
          <section>
            <h3 className="mb-3 text-sm font-extrabold text-[#081A59]">
              Customer Information
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label>
                <span className={labelClass}>Customer ID</span>
                <input
                  value={customer?.customerId || "Generated automatically"}
                  readOnly
                  className={`${inputClass} bg-slate-100 text-slate-500`}
                />
              </label>
              <label>
                <span className={labelClass}>
                  Customer Name <span className="text-rose-600">*</span>
                </span>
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
                <span className={labelClass}>
                  Mobile Number <span className="text-rose-600">*</span>
                </span>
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
                <span className={labelClass}>Alternate Mobile Number</span>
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
                <span className={labelClass}>Email Address</span>
                <input
                  name="email"
                  type="email"
                  value={form.email || ""}
                  onChange={handleChange}
                  maxLength={254}
                  className={inputClass}
                />
              </label>
              <label>
                <span className={labelClass}>GST Number</span>
                <input
                  name="gstNumber"
                  value={form.gstNumber}
                  onChange={handleChange}
                  maxLength={40}
                  className={inputClass}
                />
              </label>
              <label>
                <span className={labelClass}>Customer Status</span>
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
            <h3 className="mb-3 text-sm font-extrabold text-[#081A59]">
              Address Information
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="sm:col-span-2 lg:col-span-3">
                <span className={labelClass}>Full Address</span>
                <textarea
                  name="fullAddress"
                  value={form.fullAddress}
                  onChange={handleChange}
                  maxLength={1000}
                  rows={2}
                  className={inputClass}
                  placeholder="Full customer address"
                />
              </label>
              <label>
                <span className={labelClass}>Door / House Number</span>
                <input
                  name="doorNumber"
                  value={form.doorNumber}
                  onChange={handleChange}
                  maxLength={80}
                  className={inputClass}
                />
              </label>
              <label>
                <span className={labelClass}>Street Name</span>
                <input
                  name="streetName"
                  value={form.streetName}
                  onChange={handleChange}
                  maxLength={150}
                  className={inputClass}
                />
              </label>
              <label>
                <span className={labelClass}>Area / Locality</span>
                <input
                  name="areaLocality"
                  value={form.areaLocality}
                  onChange={handleChange}
                  maxLength={150}
                  className={inputClass}
                />
              </label>
              <label>
                <span className={labelClass}>City</span>
                <input
                  name="city"
                  value={form.city}
                  onChange={handleChange}
                  maxLength={100}
                  className={inputClass}
                />
              </label>
              <label>
                <span className={labelClass}>District</span>
                <input
                  name="district"
                  value={form.district}
                  onChange={handleChange}
                  maxLength={100}
                  className={inputClass}
                />
              </label>
              <label>
                <span className={labelClass}>State</span>
                <input
                  name="state"
                  value={form.state}
                  onChange={handleChange}
                  maxLength={100}
                  className={inputClass}
                />
              </label>
              <label>
                <span className={labelClass}>Country</span>
                <input
                  name="country"
                  value={form.country}
                  onChange={handleChange}
                  maxLength={100}
                  className={inputClass}
                />
              </label>
            </div>
          </section>

          <section>
            <h3 className="mb-3 text-sm font-extrabold text-[#081A59]">
              Customer Notes
            </h3>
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
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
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
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#081A59] to-[#0B3B8C] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : null}
              {saving ? "Saving…" : customer ? "Save Changes" : "Add Customer"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default function CustomerManagement() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [dateRange, setDateRange] = useState(DEFAULT_DATE_RANGE);
  const customerRequestId = useRef(0);

  const refreshCustomers = useCallback(async () => {
    const requestId = ++customerRequestId.current;
    setLoading(true);
    setRefreshing(true);
    setLoadError(null);
    try {
      const { data } = await api.get(
        withDateRange("/api/admin/customers", dateRange),
      );
      if (!Array.isArray(data?.customers)) {
        throw new Error("The customer list response was invalid.");
      }
      if (requestId === customerRequestId.current) {
        setCustomers(data.customers);
      }
    } catch (error) {
      if (requestId === customerRequestId.current) {
        setLoadError(error);
      }
    } finally {
      if (requestId === customerRequestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [dateRange]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void refreshCustomers();
    });
    return () => {
      active = false;
      customerRequestId.current += 1;
    };
  }, [refreshCustomers]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [viewMode, setViewMode] = useState("table");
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
        [
          customer.customerName,
          customer.customerId,
          customer.mobileNumber,
          customer.email,
          customer.gstNumber,
          customer.fullAddress,
          customer.city,
        ].some((value) => (value || "").toLowerCase().includes(query));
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
  const inactiveCount = customers.length - activeCount;
  const hasFilters = Boolean(
    search.trim() ||
    statusFilter !== "All" ||
    dateRange.filter !== DEFAULT_DATE_RANGE.filter,
  );

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("All");
    setDateRange(DEFAULT_DATE_RANGE);
    setPage(1);
  };

  const openAddForm = () => {
    setEditingCustomer(null);
    setFormOpen(true);
  };

  const openEditForm = (customer) => {
    setViewingCustomer(null);
    setEditingCustomer(customer);
    setFormOpen(true);
  };

  const openQuotationForCustomer = (customer) => {
    navigate("/admin/quote", { state: { customer } });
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
    "GST Number": customer.gstNumber,
    "Full Address": customer.fullAddress,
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
      headStyles: { fillColor: [8, 26, 89] },
    });
    document.save("customers.pdf");
  };

  const summaryCards = [
    {
      label: "Total Customers",
      value: customers.length.toLocaleString(),
      subtitle: `${filteredCustomers.length} matching current view`,
      badge: "Directory",
      filterStatus: "All",
      icon: UserRound,
      cardBg: "from-[#081A59] via-[#102E7A] to-[#1D4ED8] border-[#38B6FF]/30 shadow-blue-950/20",
      glowClass: "bg-[#38B6FF]/35",
      dotClass: "bg-[#38B6FF]",
    },
    {
      label: "Active Customers",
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
      label: "Inactive Customers",
      value: inactiveCount.toLocaleString(),
      subtitle: "Archived or inactive records",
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

        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" />
              Customer Directory
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Customer Management
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-blue-100/80">
              Maintain Ozone Enterprises customer records, contact information, addresses, and exports.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void refreshCustomers()}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={exportExcel}
              disabled={!filteredCustomers.length}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>Excel</span>
            </button>
            <button
              type="button"
              onClick={exportPdf}
              disabled={!filteredCustomers.length}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FileText className="h-4 w-4" />
              <span>PDF</span>
            </button>
            <button
              type="button"
              onClick={openAddForm}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] shadow-lg shadow-emerald-950/25 transition hover:-translate-y-0.5 hover:bg-[#34D399]"
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} />
              <span>Add Customer</span>
            </button>
          </div>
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
              onClick={() => {
                setStatusFilter(card.filterStatus);
                setPage(1);
              }}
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
          <span className="sr-only">Search customers by name, ID, mobile, or email</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search name, customer ID, mobile..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-8 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setPage(1);
              }}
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
              id="customer-status-filter"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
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

      <section
        aria-label="Filter customers by date"
        className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)]"
      >
        <DateFilter
          key={`${dateRange.filter}-${dateRange.startDate}-${dateRange.endDate}`}
          value={dateRange}
          onChange={(nextRange) => {
            setDateRange(nextRange);
            setPage(1);
          }}
        />
      </section>

      {/* Content */}
      {loadError ? (
        <section
          role="alert"
          className="flex flex-col items-center rounded-2xl border border-rose-100 bg-white px-6 py-16 text-center shadow-sm"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-800">Could not load customers</h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            {loadError.message || "Could not load customers."}
          </p>
          <button
            type="button"
            onClick={() => void refreshCustomers()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#081A59] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#102E7A]"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        </section>
      ) : loading && customers.length === 0 ? (
        <div
          role="status"
          className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-white text-sm font-semibold text-slate-500"
        >
          <LoaderCircle className="h-7 w-7 animate-spin text-[#08C98B]" />
          <span>Loading customers...</span>
        </div>
      ) : pageCustomers.length === 0 ? (
        <section className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center shadow-sm">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <UserRound className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-base font-bold text-[#081A59]">
            {hasFilters ? "No matching customers" : "No customers added yet"}
          </h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            {hasFilters
              ? "Try adjusting your search or resetting the status filter."
              : "Add your first customer to start managing contact and address records."}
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
            <button
              type="button"
              onClick={openAddForm}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#08C98B] px-4 py-2.5 text-sm font-bold text-[#04241C] shadow-sm transition hover:bg-[#34D399]"
            >
              <Plus className="h-4 w-4" />
              Add First Customer
            </button>
          )}
        </section>
      ) : (
        <>
          {viewMode === "grid" ? (
            <section
              aria-label="Customer cards"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
            >
              {pageCustomers.map((customer, index) => {
                const isActive = customer.status === "Active";
                const displayName = customer.customerName || "Customer";
                const location =
                  customer.fullAddress ||
                  [customer.city, customer.district].filter(Boolean).join(", ");
                const serialNumber = (currentPage - 1) * pageSize + index + 1;
                return (
                  <article
                    key={customer.customerId}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#081A59] to-[#0B3B8C] text-sm font-black text-white shadow-xs">
                            {displayName.charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[#081A59]">
                              {displayName}
                            </p>
                            <p className="truncate font-mono text-[11px] font-semibold text-slate-400">
                              S No. {serialNumber} · {customer.customerId}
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
                          {customer.status || "Unknown"}
                        </span>
                      </div>

                      <div className="mt-4 space-y-1.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs">
                        <p className="flex items-center gap-2 text-slate-700">
                          <Phone className="h-3.5 w-3.5 shrink-0 text-[#38B6FF]" />
                          <span className="font-semibold">{customer.mobileNumber}</span>
                          {customer.alternateMobileNumber && (
                            <span className="text-slate-400">
                              / {customer.alternateMobileNumber}
                            </span>
                          )}
                        </p>
                        <p className="flex items-center gap-2 truncate text-slate-600">
                          <Mail className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
                          <span className="truncate">{customer.email || "No email"}</span>
                        </p>
                        <p className="flex items-center gap-2 truncate text-slate-500">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="truncate">{location || "No location"}</span>
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {formatDate(customer.createdAt)}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setViewingCustomer(customer)}
                          aria-label={`View ${customer.customerName}`}
                          title="View details"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-sky-300 hover:bg-sky-50"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#38B6FF]" />
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => openQuotationForCustomer(customer)}
                          aria-label={`Create quotation for ${customer.customerName}`}
                          title="Create quotation"
                          className="rounded-lg border border-[#08C98B] bg-[#08C98B] p-1.5 text-[#04241C] transition hover:border-[#34D399] hover:bg-[#34D399]"
                        >
                          <FileText className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditForm(customer)}
                          aria-label={`Edit ${customer.customerName}`}
                          title="Edit customer"
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-[#081A59] transition hover:border-emerald-300 hover:bg-emerald-50"
                        >
                          <Pencil className="h-3.5 w-3.5 text-[#059669]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(customer)}
                          aria-label={`Delete ${customer.customerName}`}
                          title="Delete customer"
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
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
                      <th scope="col" className="w-16 px-4 py-4 text-center text-white">
                        S No
                      </th>
                      <th scope="col" className="px-4 py-4 text-white">
                        Customer
                      </th>
                      <th scope="col" className="px-4 py-4">
                        Mobile
                      </th>
                      <th scope="col" className="px-4 py-4">
                        Email
                      </th>
                      <th scope="col" className="px-4 py-4">
                        Location
                      </th>
                      <th scope="col" className="px-4 py-4">
                        Status
                      </th>
                      <th scope="col" className="px-4 py-4">
                        Created
                      </th>
                      <th scope="col" className="px-5 py-4 text-right text-white">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pageCustomers.map((customer, index) => {
                      const isActive = customer.status === "Active";
                      const displayName = customer.customerName || "Customer";
                      const serialNumber = (currentPage - 1) * pageSize + index + 1;
                      return (
                        <tr
                          key={customer.customerId}
                          className="align-middle text-sm text-slate-700 transition hover:bg-slate-50/80"
                        >
                          <td className="whitespace-nowrap px-4 py-4 text-center text-xs font-bold text-slate-500 tabular-nums">
                            {serialNumber}
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-3">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#081A59] to-[#0B3B8C] text-xs font-black text-white shadow-xs">
                                {displayName.charAt(0).toUpperCase()}
                              </span>
                              <div>
                                <p className="font-bold text-[#081A59]">{customer.customerName}</p>
                                <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                                  {customer.customerId}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-4">
                            <p className="font-semibold text-slate-800">{customer.mobileNumber}</p>
                            {customer.alternateMobileNumber && (
                              <p className="mt-0.5 text-xs text-slate-400">
                                {customer.alternateMobileNumber}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-4 text-xs">
                            {customer.email ? (
                              <a
                                href={`mailto:${customer.email}`}
                                className="font-semibold text-[#059669] hover:underline"
                              >
                                {customer.email}
                              </a>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="px-4 py-4 text-xs text-slate-600">
                            {customer.fullAddress ||
                              [customer.city, customer.district].filter(Boolean).join(", ") ||
                              "—"}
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
                              {customer.status}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-xs font-medium text-slate-500">
                            <CalendarDays className="mr-1 inline h-3.5 w-3.5 text-slate-400" />
                            {formatDate(customer.createdAt)}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setViewingCustomer(customer)}
                                aria-label={`View ${customer.customerName}`}
                                title="View details"
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-sky-300 hover:bg-sky-50"
                              >
                                <Eye className="h-3.5 w-3.5 text-[#38B6FF]" />
                                View
                              </button>
                              <button
                                type="button"
                                onClick={() => openQuotationForCustomer(customer)}
                                aria-label={`Create quotation for ${customer.customerName}`}
                                title="Create quotation"
                                className="inline-flex items-center gap-1 rounded-lg border border-[#08C98B] bg-[#08C98B] px-2.5 py-1.5 text-xs font-bold text-[#04241C] transition hover:border-[#34D399] hover:bg-[#34D399]"
                              >
                                <FileText className="h-3.5 w-3.5" />
                                Quote
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditForm(customer)}
                                aria-label={`Edit ${customer.customerName}`}
                                title="Edit customer"
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-emerald-300 hover:bg-emerald-50"
                              >
                                <Pencil className="h-3.5 w-3.5 text-[#059669]" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDelete(customer)}
                                aria-label={`Delete ${customer.customerName}`}
                                title="Delete customer"
                                className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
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
              </div>
            </section>
          )}

          {/* Pagination Footer */}
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-3 text-xs text-slate-500 shadow-[0_2px_10px_rgba(15,23,42,0.02)] sm:flex-row sm:items-center sm:justify-between">
            <span>
              Showing{" "}
              <strong className="font-bold text-[#081A59]">
                {(currentPage - 1) * pageSize + 1}–
                {Math.min(currentPage * pageSize, filteredCustomers.length)}
              </strong>{" "}
              of{" "}
              <strong className="font-bold text-[#081A59]">
                {filteredCustomers.length}
              </strong>{" "}
              customers
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={currentPage === 1}
                aria-label="Previous page"
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-2 text-slate-600 transition hover:bg-white hover:text-[#081A59] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-24 text-center font-bold text-[#081A59]">
                Page {currentPage} of {pageCount}
              </span>
              <button
                type="button"
                onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
                disabled={currentPage >= pageCount}
                aria-label="Next page"
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-2 text-slate-600 transition hover:bg-white hover:text-[#081A59] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </>
      )}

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
          onCreateQuotation={openQuotationForCustomer}
        />
      )}
    </div>
  );
}
