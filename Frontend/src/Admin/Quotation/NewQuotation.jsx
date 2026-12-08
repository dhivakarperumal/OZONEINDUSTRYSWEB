import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  FileText,
  LoaderCircle,
  Plus,
  Trash2,
  UploadCloud,
  X,
  UserRound,
  Search,
} from "lucide-react";
import api, { getBackendAssetUrl } from "../../api";

const today = () => new Date().toISOString().slice(0, 10);
const emptyItem = () => ({
  systemType: "",
  widthCm: "",
  heightCm: "",
  quantity: "1",
  rate: "",
  remark: "",
});

function initialQuotation(profile) {
  return {
    issueDate: today(),
    validDays: String(profile?.validityDays || 15),
    customerName: "",
    customerAddress: "",
    customerMobile: "",
    customerEmail: "",
    customerGstNo: "",
    technicianCharges: "0",
    cgstRate: String(profile?.cgstRate ?? 9),
    sgstRate: String(profile?.sgstRate ?? 9),
    items: [emptyItem(), emptyItem()],
    quotationImageUrl: "",
  };
}

function roundMoney(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function getQuotationTotals(form) {
  const items = form.items.map((item) => {
    const widthCm = Number(item.widthCm) || 0;
    const heightCm = Number(item.heightCm) || 0;
    const quantity = Number(item.quantity) || 0;
    const rate = Number(item.rate) || 0;
    const hasDimensions = widthCm > 0 && heightCm > 0;
    const exactSquareFeet = (widthCm * heightCm) / 929.0304;
    return {
      widthFt: widthCm > 0 ? roundMoney(widthCm / 30.48) : null,
      heightFt: heightCm > 0 ? roundMoney(heightCm / 30.48) : null,
      squareFeet: hasDimensions ? roundMoney(exactSquareFeet) : null,
      totalSquareFeet: hasDimensions
        ? roundMoney(exactSquareFeet * quantity)
        : null,
      amount: roundMoney(exactSquareFeet * quantity * rate),
    };
  });
  const subtotal = roundMoney(items.reduce((sum, item) => sum + item.amount, 0));
  const technicianCharges = Number(form.technicianCharges) || 0;
  const taxableAmount = roundMoney(subtotal + technicianCharges);
  const cgst = roundMoney((taxableAmount * (Number(form.cgstRate) || 0)) / 100);
  const sgst = roundMoney((taxableAmount * (Number(form.sgstRate) || 0)) / 100);
  const beforeRoundOff = roundMoney(taxableAmount + cgst + sgst);
  const total = Math.floor(beforeRoundOff + Number.EPSILON);

  return {
    items,
    subtotal,
    technicianCharges,
    cgst,
    sgst,
    roundOff: roundMoney(total - beforeRoundOff),
    total,
  };
}

function formatMoney(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function TextField({
  label,
  name,
  value,
  onChange,
  type = "text",
  required = false,
  min,
  step,
  maxLength,
  wide = false,
}) {
  return (
    <label className={`block ${wide ? "sm:col-span-2" : ""}`}>
      <span className="mb-1.5 block text-xs font-bold text-slate-600">{label}</span>
      <input
        name={name}
        type={type}
        value={value ?? ""}
        onChange={onChange}
        required={required}
        min={min}
        step={step}
        maxLength={maxLength}
        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
      />
    </label>
  );
}

function CalculatedField({ label, value }) {
  return (
    <div>
      <span className="mb-1.5 block text-xs font-bold text-slate-600">{label}</span>
      <output className="flex min-h-[42px] items-center rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm font-semibold text-slate-700">
        {value}
      </output>
    </div>
  );
}

export default function NewQuotation() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [quotationForm, setQuotationForm] = useState(initialQuotation(null));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState("");
  const [customerLookup, setCustomerLookup] = useState({
    mobile: "",
    status: "idle",
    message: "",
  });
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerResults, setCustomerResults] = useState([]);
  const [customerSearchLoading, setCustomerSearchLoading] = useState(false);
  const [customerSearchError, setCustomerSearchError] = useState("");
  const [customerSearchOpen, setCustomerSearchOpen] = useState(false);
  const autoFilledCustomerRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    async function loadQuotationPage() {
      setLoading(true);
      setError("");
      try {
        const profileResponse = await api.get("/api/admin/document-profile");
        if (!profileResponse.data?.profile) {
          throw new Error("The business document profile response was invalid.");
        }
        if (cancelled) return;

        const loadedProfile = profileResponse.data.profile;
        setProfile(loadedProfile);
        setQuotationForm(initialQuotation(loadedProfile));
      } catch (requestError) {
        if (!cancelled) {
          setError(requestError.message || "Could not load the quotation form.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadQuotationPage();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const query = customerSearch.trim();
    if (query.length < 2) {
      return undefined;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setCustomerSearchLoading(true);
      setCustomerSearchError("");
      try {
        const { data } = await api.get(
          `/api/admin/customers?search=${encodeURIComponent(query)}`,
        );
        if (!Array.isArray(data?.customers)) {
          throw new Error("The customer search response was invalid.");
        }
        if (!cancelled) {
          setCustomerResults(data.customers.slice(0, 8));
          setCustomerSearchOpen(true);
        }
      } catch (requestError) {
        if (!cancelled) {
          setCustomerSearchError(
            requestError.message || "Could not search customer records.",
          );
          setCustomerResults([]);
        }
      } finally {
        if (!cancelled) setCustomerSearchLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [customerSearch]);

  useEffect(() => {
    const mobile = quotationForm.customerMobile.trim();
    const lookupMobile =
      mobile.length === 11 && mobile.startsWith("0") ? mobile.slice(1) : mobile;
    if (!/^\d{10}$/.test(lookupMobile)) {
      return undefined;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setCustomerLookup({ mobile, status: "loading", message: "" });
      try {
        const { data } = await api.get(
          `/api/admin/customers?search=${encodeURIComponent(lookupMobile)}`,
        );
        if (!Array.isArray(data?.customers)) {
          throw new Error("The customer lookup response was invalid.");
        }
        const customer = data.customers.find(
          (item) => item.mobileNumber === lookupMobile,
        );
        if (cancelled) return;

        if (!customer) {
          autoFilledCustomerRef.current = null;
          setCustomerLookup({
            mobile,
            status: "not-found",
            message: "No saved customer found. Enter the details manually.",
          });
          return;
        }

        const address = [
          customer.doorNumber,
          customer.streetName,
          customer.areaLocality,
          customer.city,
          customer.district,
          customer.state,
          customer.country,
        ]
          .filter(Boolean)
          .join(", ");
        const customerAddress = customer.fullAddress || address;
        const details = {
          mobile,
          customerName: customer.customerName || "",
          customerAddress,
          customerEmail: customer.email || "",
          customerGstNo: customer.gstNumber || "",
        };
        autoFilledCustomerRef.current = details;
        setQuotationForm((current) =>
          current.customerMobile.trim() === mobile
            ? {
                ...current,
                customerName: details.customerName,
                customerAddress: details.customerAddress,
                customerEmail: details.customerEmail,
                customerGstNo: details.customerGstNo,
              }
            : current,
        );
        setCustomerLookup({
          mobile,
          status: "found",
          message: "Saved customer found. Details filled from Customer Records.",
        });
      } catch (requestError) {
        if (!cancelled) {
          setCustomerLookup({
            mobile,
            status: "error",
            message: requestError.message || "Could not look up this customer.",
          });
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [quotationForm.customerMobile]);

  const quotationTotals = useMemo(
    () => getQuotationTotals(quotationForm),
    [quotationForm],
  );

  const handleQuotationChange = (event) => {
    const { name, value } = event.target;
    if (name === "customerMobile") {
      const previousAutoFill = autoFilledCustomerRef.current;
      if (previousAutoFill && value.trim() !== previousAutoFill.mobile) {
        autoFilledCustomerRef.current = null;
        setQuotationForm((current) => ({
          ...current,
          customerMobile: value,
          customerName:
            current.customerName === previousAutoFill.customerName
              ? ""
              : current.customerName,
          customerAddress:
            current.customerAddress === previousAutoFill.customerAddress
              ? ""
              : current.customerAddress,
          customerEmail:
            current.customerEmail === previousAutoFill.customerEmail
              ? ""
              : current.customerEmail,
          customerGstNo:
            current.customerGstNo === previousAutoFill.customerGstNo
              ? ""
              : current.customerGstNo,
        }));
        return;
      }
    }
    setQuotationForm((current) => ({ ...current, [name]: value }));
  };

  const selectCustomer = (customer) => {
    const address = [
      customer.doorNumber,
      customer.streetName,
      customer.areaLocality,
      customer.city,
      customer.district,
      customer.state,
      customer.country,
    ]
      .filter(Boolean)
      .join(", ");
    const mobile = customer.mobileNumber || "";
    const details = {
      mobile,
      customerName: customer.customerName || "",
      customerAddress: customer.fullAddress || address,
      customerEmail: customer.email || "",
      customerGstNo: customer.gstNumber || "",
    };

    autoFilledCustomerRef.current = details;
    setQuotationForm((current) => ({
      ...current,
      customerName: details.customerName,
      customerMobile: mobile,
      customerAddress: details.customerAddress,
      customerEmail: details.customerEmail,
      customerGstNo: details.customerGstNo,
    }));
    setCustomerLookup({
      mobile,
      status: "found",
      message: "Customer selected. Details filled from Customer Records.",
    });
    setCustomerSearch("");
    setCustomerResults([]);
    setCustomerSearchOpen(false);
  };

  const handleItemChange = (index, event) => {
    const { name, value } = event.target;
    setQuotationForm((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [name]: value } : item,
      ),
    }));
  };

  const addItem = () => {
    setQuotationForm((current) => ({
      ...current,
      items: [...current.items, emptyItem()],
    }));
  };

  const removeItem = (index) => {
    setQuotationForm((current) => ({
      ...current,
      items: current.items.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const handleQuotationImageUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadingImage(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("image", file);
      const { data } = await api.post(
        "/api/admin/saved-quotations/upload-image",
        formData,
      );
      if (typeof data?.url !== "string" || !data.url) {
        throw new Error("The quotation image upload response was invalid.");
      }
      setQuotationForm((current) => ({
        ...current,
        quotationImageUrl: data.url,
      }));
      toast.success("Quotation image uploaded.");
    } catch (requestError) {
      const message = requestError.message || "Could not upload quotation image.";
      setError(message);
      toast.error(message);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!profile) return;

    setSaving(true);
    setError("");
    try {
      const payload = {
        ...quotationForm,
        validDays: Number(quotationForm.validDays),
        technicianCharges: Number(quotationForm.technicianCharges),
        cgstRate: Number(quotationForm.cgstRate),
        sgstRate: Number(quotationForm.sgstRate),
        items: quotationForm.items.map((item) => ({
          ...item,
          widthCm: Number(item.widthCm),
          heightCm: Number(item.heightCm),
          quantity: Number(item.quantity),
          rate: Number(item.rate),
        })),
      };
      const { data } = await api.post("/api/admin/saved-quotations", payload);
      if (!data?.quotation?.id || !data.quotation.quoteNumber) {
        throw new Error("The saved quotation response was invalid.");
      }

      if (data.customerSyncStatus === "created") {
        toast.success(
          `Quotation ${data.quotation.quoteNumber} saved. Customer added to records.`,
        );
      } else if (data.customerSyncStatus === "updated") {
        toast.success(
          `Quotation ${data.quotation.quoteNumber} saved. Customer record updated.`,
        );
      } else {
        toast.success(
          `Quotation ${data.quotation.quoteNumber} saved. Add a valid 10-digit mobile to save the customer record.`,
        );
      }
      navigate("/admin/quotations");
    } catch (requestError) {
      setError(requestError.message || "Could not save quotation.");
      toast.error(requestError.message || "Could not save quotation.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-4 rounded-3xl bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] p-5 text-white shadow-lg sm:flex-row sm:items-center sm:p-7">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">
            <FileText className="h-4 w-4" />
            Sales · Quotations
          </div>
          <h1 className="text-2xl font-black sm:text-3xl">New Quotation</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-blue-100/80">
            Create a customer quotation with itemised dimensions, GST, and charges. New quotations start as Pending.
          </p>
        </div>
        <Link
          to="/admin/quotations"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-white/25 px-4 py-3 text-sm font-bold text-white transition hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4" />
          View Quotations
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex min-h-48 items-center justify-center text-[#081A59]">
          <LoaderCircle className="h-7 w-7 animate-spin" />
        </div>
      ) : (
        <>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid items-start gap-5 lg:grid-cols-2">
            <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-[#081A59]">
                  <UserRound className="h-5 w-5 text-emerald-600" />
                  Consignee / customer
                </h2>
                <div className="relative w-full sm:max-w-sm">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={customerSearch}
                    onChange={(event) => {
                      setCustomerSearch(event.target.value);
                      setCustomerResults([]);
                      setCustomerSearchError("");
                      setCustomerSearchOpen(true);
                    }}
                    onFocus={() => {
                      if (customerResults.length) setCustomerSearchOpen(true);
                    }}
                    onBlur={() => {
                      window.setTimeout(() => setCustomerSearchOpen(false), 150);
                    }}
                    placeholder="Search saved customers..."
                    aria-label="Search saved customers"
                    aria-expanded={customerSearchOpen && customerSearch.trim().length >= 2}
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                  />
                  {customerSearchOpen && customerSearch.trim().length >= 2 && (
                    <div className="absolute right-0 top-full z-30 mt-1.5 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
                      {customerSearchLoading ? (
                        <p className="px-3.5 py-3 text-xs text-slate-500">
                          Searching customers...
                        </p>
                      ) : customerSearchError ? (
                        <p role="alert" className="px-3.5 py-3 text-xs text-rose-600">
                          {customerSearchError}
                        </p>
                      ) : customerResults.length === 0 ? (
                        <p className="px-3.5 py-3 text-xs text-slate-500">
                          No matching customers found.
                        </p>
                      ) : (
                        customerResults.map((customer) => (
                          <button
                            key={customer.customerId || customer.id}
                            type="button"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => selectCustomer(customer)}
                            className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition hover:bg-emerald-50"
                          >
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-bold text-[#081A59]">
                                {customer.customerName}
                              </span>
                              <span className="mt-0.5 block truncate text-xs text-slate-500">
                                {customer.mobileNumber || customer.email || "No contact"}
                              </span>
                            </span>
                            {customer.customerId && (
                              <span className="shrink-0 rounded-md bg-slate-100 px-2 py-1 font-mono text-[10px] font-bold text-slate-500">
                                {customer.customerId}
                              </span>
                            )}
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField label="Quotation date" name="issueDate" type="date" value={quotationForm.issueDate} onChange={handleQuotationChange} required />
                <TextField label="Valid for (days)" name="validDays" type="number" min="1" step="1" value={quotationForm.validDays} onChange={handleQuotationChange} required />
                <TextField label="Customer name" name="customerName" value={quotationForm.customerName} onChange={handleQuotationChange} required maxLength={150} />
                <TextField label="Mobile number" name="customerMobile" value={quotationForm.customerMobile} onChange={handleQuotationChange} maxLength={32} />
                <TextField label="Email address" name="customerEmail" type="email" value={quotationForm.customerEmail} onChange={handleQuotationChange} maxLength={254} />
                <TextField label="Customer GST number" name="customerGstNo" value={quotationForm.customerGstNo} onChange={handleQuotationChange} maxLength={40} />
                <label className="block sm:col-span-2">
                  <span className="mb-1.5 block text-xs font-bold text-slate-600">Customer address</span>
                  <textarea name="customerAddress" value={quotationForm.customerAddress} onChange={handleQuotationChange} rows={2} maxLength={1000} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500" />
                </label>
              </div>
              {customerLookup.mobile === quotationForm.customerMobile.trim() &&
                customerLookup.status !== "idle" && (
                  <p
                    aria-live="polite"
                    className={`text-xs font-semibold ${
                      customerLookup.status === "error"
                        ? "text-rose-600"
                        : customerLookup.status === "found"
                          ? "text-emerald-700"
                          : "text-slate-500"
                    }`}
                  >
                    {customerLookup.status === "loading"
                      ? "Looking up saved customer..."
                      : customerLookup.message}
                  </p>
                )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-[#081A59]">Quotation image</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Upload one JPG, PNG, or WebP image (maximum 5 MB).
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-800 transition hover:bg-emerald-100">
                  {uploadingImage ? (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  ) : (
                    <UploadCloud className="h-4 w-4" />
                  )}
                  {uploadingImage
                    ? "Uploading..."
                    : quotationForm.quotationImageUrl
                      ? "Replace image"
                      : "Upload image"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleQuotationImageUpload}
                    disabled={uploadingImage}
                    className="sr-only"
                  />
                </label>
              </div>

              {quotationForm.quotationImageUrl && (
                <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <img
                    src={getBackendAssetUrl(quotationForm.quotationImageUrl)}
                    alt="Uploaded quotation"
                    className="h-20 w-20 rounded-lg border border-slate-200 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-700">Image attached</p>
                    <p className="mt-1 truncate text-xs text-slate-400">
                      {quotationForm.quotationImageUrl}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setQuotationForm((current) => ({
                        ...current,
                        quotationImageUrl: "",
                      }))
                    }
                    aria-label="Remove quotation image"
                    className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
            </section>
            </div>

            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-[#081A59]">Quotation line items</h2>
                  <p className="mt-1 text-xs text-slate-500">Square feet are calculated from centimetres; totals and GST are calculated on the server when saved.</p>
                </div>
                <button type="button" onClick={addItem} className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100">
                  <Plus className="h-3.5 w-3.5" /> Add item
                </button>
              </div>
              <div className="space-y-3">
                {quotationForm.items.map((item, index) => (
                  <div key={index} className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-2 lg:grid-cols-6">
                    <TextField label="System type" name="systemType" value={item.systemType} onChange={(event) => handleItemChange(index, event)} required maxLength={255} wide />
                    <TextField label="Width (cm)" name="widthCm" type="number" min="0.01" step="0.01" value={item.widthCm} onChange={(event) => handleItemChange(index, event)} required />
                    <TextField label="Height (cm)" name="heightCm" type="number" min="0.01" step="0.01" value={item.heightCm} onChange={(event) => handleItemChange(index, event)} required />
                    <CalculatedField label="Width (Ft)" value={quotationTotals.items[index].widthFt?.toFixed(2) ?? "—"} />
                    <CalculatedField label="Height (Ft)" value={quotationTotals.items[index].heightFt?.toFixed(2) ?? "—"} />
                    <CalculatedField label="Sq.ft" value={quotationTotals.items[index].squareFeet?.toFixed(2) ?? "—"} />
                    <TextField label="Quantity" name="quantity" type="number" min="0.01" step="0.01" value={item.quantity} onChange={(event) => handleItemChange(index, event)} required />
                    <CalculatedField label="Total Sq.ft" value={quotationTotals.items[index].totalSquareFeet?.toFixed(2) ?? "—"} />
                    <TextField label="Rate / sq.ft (₹)" name="rate" type="number" min="0" step="0.01" value={item.rate} onChange={(event) => handleItemChange(index, event)} required />
                    <CalculatedField label="Amount" value={formatMoney(quotationTotals.items[index].amount)} />
                    <TextField label="Remark / room" name="remark" value={item.remark} onChange={(event) => handleItemChange(index, event)} maxLength={500} />
                    <div className="flex items-end">
                      <button type="button" onClick={() => removeItem(index)} disabled={quotationForm.items.length === 1} aria-label={`Remove item ${index + 1}`} className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="grid gap-5 lg:grid-cols-[1fr_360px]">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                <h2 className="mb-4 text-base font-extrabold text-[#081A59]">Charges and GST</h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  <TextField label="Technician charges (₹)" name="technicianCharges" type="number" min="0" step="0.01" value={quotationForm.technicianCharges} onChange={handleQuotationChange} />
                  <TextField label="CGST (%)" name="cgstRate" type="number" min="0" step="0.01" value={quotationForm.cgstRate} onChange={handleQuotationChange} />
                  <TextField label="SGST (%)" name="sgstRate" type="number" min="0" step="0.01" value={quotationForm.sgstRate} onChange={handleQuotationChange} />
                </div>
              </div>
              <div className="rounded-2xl border border-[#081A59]/10 bg-[#081A59] p-5 text-white shadow-sm">
                <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-emerald-300">Quotation total</h2>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-blue-100/75">Items subtotal</span><span>{formatMoney(quotationTotals.subtotal)}</span></div>
                  <div className="flex justify-between"><span className="text-blue-100/75">Technician charges</span><span>{formatMoney(quotationTotals.technicianCharges)}</span></div>
                  <div className="flex justify-between"><span className="text-blue-100/75">CGST</span><span>{formatMoney(quotationTotals.cgst)}</span></div>
                  <div className="flex justify-between"><span className="text-blue-100/75">SGST</span><span>{formatMoney(quotationTotals.sgst)}</span></div>
                  <div className="flex justify-between"><span className="text-blue-100/75">Round off</span><span>{formatMoney(quotationTotals.roundOff)}</span></div>
                  <div className="flex justify-between border-t border-white/20 pt-3 text-lg font-black"><span>Total</span><span>{formatMoney(quotationTotals.total)}</span></div>
                </div>
              </div>
            </section>

            <div className="flex justify-end">
              <button type="submit" disabled={saving || !profile} className="inline-flex items-center gap-2 rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-extrabold text-[#04241C] shadow-sm transition hover:bg-emerald-400 disabled:cursor-wait disabled:opacity-60">
                {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                Save quotation
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
