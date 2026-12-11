import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  CircleDollarSign,
  FileText,
  LoaderCircle,
  Pencil,
  Percent,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import api from "../../api";
import { GSTIN_PATTERN, normalizeGstin } from "../../utils/gstin.js";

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
    items: [],
    quotationImageUrls: [],
  };
}

function getCustomerQuotationDetails(customer) {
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

  return {
    mobile: customer.mobileNumber || "",
    customerName: customer.customerName || "",
    customerAddress: customer.fullAddress || address,
    customerEmail: customer.email || "",
    customerGstNo: normalizeGstin(customer.gstNumber || ""),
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
    taxableAmount,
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
  pattern,
  title,
  autoCapitalize,
  placeholder,
  className = "",
}) {
  return (
    <label className={`block ${className}`}>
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
        pattern={pattern}
        title={title}
        autoCapitalize={autoCapitalize}
        placeholder={placeholder}
        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
      />
    </label>
  );
}

function SystemTypeField({
  index,
  value,
  isOpen,
  products,
  loading,
  error,
  onFocus,
  onChange,
  onBlur,
  onSelect,
}) {
  const inputId = `quotation-system-type-${index}`;
  const optionsId = `quotation-product-options-${index}`;

  return (
    <div className="relative sm:col-span-2 lg:col-span-4">
      <label
        htmlFor={inputId}
        className="mb-1.5 block text-xs font-bold text-slate-600"
      >
        System Type *
      </label>
      <input
        id={inputId}
        type="text"
        name="systemType"
        value={value ?? ""}
        onFocus={() => onFocus(index)}
        onChange={(event) => onChange(index, event)}
        onBlur={() => onBlur(index)}
        autoComplete="off"
        maxLength={255}
        placeholder="Type to search quotation products..."
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls={isOpen ? optionsId : undefined}
        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
      />
      {isOpen && (
        <div
          id={optionsId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"
        >
          {loading ? (
            <p className="flex items-center gap-2 px-3 py-3 text-xs font-medium text-slate-500">
              <LoaderCircle className="h-4 w-4 animate-spin text-emerald-600" />
              Searching quotation products...
            </p>
          ) : error ? (
            <p role="status" className="px-3 py-3 text-xs font-medium text-rose-600">
              {error}
            </p>
          ) : products.length ? (
            products.map((product) => (
              <button
                key={product.id}
                type="button"
                role="option"
                aria-selected="false"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => onSelect(index, product)}
                className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition hover:bg-emerald-50 focus:bg-emerald-50 focus:outline-none"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold text-slate-800">
                    {product.productName}
                  </span>
                  <span className="mt-0.5 block font-mono text-[11px] font-semibold text-slate-400">
                    {product.productId}
                  </span>
                </span>
                <span className="shrink-0 text-xs font-extrabold tabular-nums text-emerald-700">
                  {formatMoney(product.squareFitPrice)} / sq.ft
                </span>
              </button>
            ))
          ) : (
            <p role="status" className="px-3 py-3 text-xs font-medium text-slate-500">
              No matching quotation products.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function CalculatedField({ label, value, highlight = false }) {
  return (
    <div className="min-w-0">
      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
        {label}
      </span>
      <output
        className={`mt-1 block truncate text-xs font-extrabold tabular-nums ${
          highlight ? "text-[#059669]" : "text-[#081A59]"
        }`}
      >
        {value}
      </output>
    </div>
  );
}

export default function NewQuotation() {
  const navigate = useNavigate();
  const location = useLocation();
  const editingId = new URLSearchParams(location.search).get("edit");
  const editingIdNumber = editingId ? Number(editingId) : null;
  const editingQuotationState = location.state?.quotation || null;
  const [profile, setProfile] = useState(null);
  const [quotationForm, setQuotationForm] = useState(initialQuotation(null));
  const [itemDraft, setItemDraft] = useState(emptyItem);
  const [editingItemIndex, setEditingItemIndex] = useState(null);
  const [itemDraftError, setItemDraftError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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
  const [activeSystemTypeIndex, setActiveSystemTypeIndex] = useState(null);
  const [quotationProductSuggestions, setQuotationProductSuggestions] = useState([]);
  const [quotationProductSearchLoading, setQuotationProductSearchLoading] =
    useState(false);
  const [quotationProductSearchError, setQuotationProductSearchError] =
    useState("");
  const autoFilledCustomerRef = useRef(null);
  const activeSystemTypeIndexRef = useRef(null);
  const preselectedCustomerRef = useRef(location.state?.customer || null);
  const quotationPageLoadStartedRef = useRef(false);
  const activeSystemTypeQuery =
    activeSystemTypeIndex === null
      ? ""
      : itemDraft.systemType || "";

  const loadQuotationPage = useCallback(async () => {
    if (quotationPageLoadStartedRef.current) return;
    quotationPageLoadStartedRef.current = true;
    setLoading(true);
    setError("");
    try {
      const profileResponse = await api.get("/api/admin/document-profile");
      if (!profileResponse.data?.profile) {
        throw new Error("The business document profile response was invalid.");
      }
      const loadedProfile = profileResponse.data.profile;
      const initialForm = initialQuotation(loadedProfile);
      const customer = preselectedCustomerRef.current;
      if (customer && typeof customer === "object" && !Array.isArray(customer)) {
        const details = getCustomerQuotationDetails(customer);
        initialForm.customerName = details.customerName;
        initialForm.customerMobile = details.mobile;
        initialForm.customerAddress = details.customerAddress;
        initialForm.customerEmail = details.customerEmail;
        initialForm.customerGstNo = details.customerGstNo;
        autoFilledCustomerRef.current = details;
        preselectedCustomerRef.current = null;
        setCustomerLookup({
          mobile: details.mobile,
          status: "found",
          message: "Customer selected. Details filled from Customer Records.",
        });
        navigate("/admin/quote", { replace: true, state: null });
      }

      if (editingIdNumber) {
        let editingQuotation = editingQuotationState;
        if (!editingQuotation) {
          const { data } = await api.get(`/api/admin/saved-quotations/${editingIdNumber}`);
          editingQuotation = data?.quotation;
        }
        if (!editingQuotation) {
          throw new Error("The quotation could not be found.");
        }
        if (editingQuotation.status === "Completed") {
          throw new Error("Completed quotations cannot be edited.");
        }
        Object.assign(initialForm, {
          issueDate: editingQuotation.issueDate || initialForm.issueDate,
          validDays: String(editingQuotation.validDays ?? initialForm.validDays),
          customerName: editingQuotation.customerName || "",
          customerAddress: editingQuotation.customerAddress || "",
          customerMobile: editingQuotation.customerMobile || "",
          customerEmail: editingQuotation.customerEmail || "",
          customerGstNo: normalizeGstin(editingQuotation.customerGstNo || ""),
          technicianCharges: String(editingQuotation.technicianCharges ?? 0),
          cgstRate: String(editingQuotation.cgstRate ?? loadedProfile.cgstRate ?? 9),
          sgstRate: String(editingQuotation.sgstRate ?? loadedProfile.sgstRate ?? 9),
          items: Array.isArray(editingQuotation.items) && editingQuotation.items.length
            ? editingQuotation.items.map((item) => ({
                systemType: item.systemType || "",
                widthCm: String(item.widthCm ?? ""),
                heightCm: String(item.heightCm ?? ""),
                quantity: String(item.quantity ?? "1"),
                rate: String(item.rate ?? ""),
                remark: item.remark || "",
              }))
            : [],
          quotationImageUrls: Array.isArray(editingQuotation.quotationImageUrls)
            ? [...editingQuotation.quotationImageUrls]
            : editingQuotation.quotationImageUrl
              ? [editingQuotation.quotationImageUrl]
              : [],
        });
      }
      setProfile(loadedProfile);
      setQuotationForm(initialForm);
      setItemDraft(emptyItem());
      setEditingItemIndex(null);
    } catch (requestError) {
      quotationPageLoadStartedRef.current = false;
      setError(requestError.message || "Could not load the quotation form.");
    } finally {
      setLoading(false);
    }
  }, [editingIdNumber, editingQuotationState, navigate]);

  useEffect(() => {
    void Promise.resolve().then(loadQuotationPage);
  }, [loadQuotationPage]);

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
    let cancelled = false;
    const query = activeSystemTypeQuery.trim();
    if (activeSystemTypeIndex === null || !query) return undefined;

    const timer = window.setTimeout(async () => {
      setQuotationProductSearchLoading(true);
      setQuotationProductSuggestions([]);
      setQuotationProductSearchError("");
      try {
        const params = new URLSearchParams({
          search: query,
          sort: "newest",
          page: "1",
          pageSize: "20",
        });
        const { data } = await api.get(
          `/api/quotationproducts?${params.toString()}`,
        );
        if (!Array.isArray(data?.products)) {
          throw new Error("The quotation products response was invalid.");
        }
        if (!cancelled) setQuotationProductSuggestions(data.products);
      } catch (requestError) {
        if (!cancelled) {
          setQuotationProductSearchError(
            requestError.message || "Could not search quotation products.",
          );
        }
      } finally {
        if (!cancelled) setQuotationProductSearchLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [activeSystemTypeIndex, activeSystemTypeQuery]);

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
          customerGstNo: normalizeGstin(customer.gstNumber || ""),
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
  const itemDraftTotals = getQuotationTotals({ items: [itemDraft] }).items[0];

  const handleQuotationChange = (event) => {
    const { name } = event.target;
    const value = name === "customerGstNo"
      ? normalizeGstin(event.target.value)
      : event.target.value;
    if (name === "customerMobile") {
      const previousAutoFill = autoFilledCustomerRef.current;
      const clearAutoFilledCustomer =
        previousAutoFill && value.trim() !== previousAutoFill.mobile;
      if (clearAutoFilledCustomer) {
        autoFilledCustomerRef.current = null;
      }
      if (clearAutoFilledCustomer) {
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

  const selectCustomer = useCallback((customer) => {
    const details = getCustomerQuotationDetails(customer);
    autoFilledCustomerRef.current = details;
    setQuotationForm((current) => ({
      ...current,
      customerName: details.customerName,
      customerMobile: details.mobile,
      customerAddress: details.customerAddress,
      customerEmail: details.customerEmail,
      customerGstNo: details.customerGstNo,
    }));
    setCustomerLookup({
      mobile: details.mobile,
      status: "found",
      message: "Customer selected. Details filled from Customer Records.",
    });
    setCustomerSearch("");
    setCustomerResults([]);
    setCustomerSearchOpen(false);
  }, []);

  const handleItemChange = (index, event) => {
    const { name, value } = event.target;
    setItemDraft((current) => ({ ...current, [name]: value }));
    setItemDraftError("");
    if (name === "systemType") {
      activeSystemTypeIndexRef.current = index;
      setActiveSystemTypeIndex(index);
      setQuotationProductSuggestions([]);
      setQuotationProductSearchLoading(false);
      setQuotationProductSearchError("");
    }
  };

  const openSystemTypeSuggestions = (index) => {
    activeSystemTypeIndexRef.current = index;
    setActiveSystemTypeIndex(index);
    setQuotationProductSuggestions([]);
    setQuotationProductSearchLoading(false);
    setQuotationProductSearchError("");
  };

  const selectQuotationProduct = (index, product) => {
    setItemDraft((current) => ({
      ...current,
      systemType: product.productName,
      rate: String(product.squareFitPrice),
    }));
    setItemDraftError("");
    activeSystemTypeIndexRef.current = null;
    setActiveSystemTypeIndex(null);
    setQuotationProductSuggestions([]);
  };

  const closeSystemTypeSuggestions = (index) => {
    window.setTimeout(() => {
      if (activeSystemTypeIndexRef.current !== index) return;
      activeSystemTypeIndexRef.current = null;
      setActiveSystemTypeIndex(null);
      setQuotationProductSuggestions([]);
      setQuotationProductSearchLoading(false);
      setQuotationProductSearchError("");
    }, 120);
  };

  const addItem = () => {
    const widthCm = Number(itemDraft.widthCm);
    const heightCm = Number(itemDraft.heightCm);
    const quantity = Number(itemDraft.quantity);
    const rate = Number(itemDraft.rate);
    if (
      !itemDraft.systemType.trim() ||
      !itemDraft.widthCm.trim() ||
      !itemDraft.heightCm.trim() ||
      !itemDraft.quantity.trim() ||
      !itemDraft.rate.trim() ||
      !Number.isFinite(widthCm) ||
      widthCm <= 0 ||
      !Number.isFinite(heightCm) ||
      heightCm <= 0 ||
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      !Number.isFinite(rate) ||
      rate < 0
    ) {
      setItemDraftError(
        "Enter the product, width, height, quantity, and a valid rate before adding it.",
      );
      return;
    }

    setQuotationForm((current) => ({
      ...current,
      items: editingItemIndex === null
        ? [...current.items, itemDraft]
        : current.items.map((item, index) =>
            index === editingItemIndex ? itemDraft : item,
          ),
    }));
    setItemDraft(emptyItem());
    setEditingItemIndex(null);
    setItemDraftError("");
    setError("");
    activeSystemTypeIndexRef.current = null;
    setActiveSystemTypeIndex(null);
    setQuotationProductSuggestions([]);
  };

  const removeItem = (index) => {
    activeSystemTypeIndexRef.current = null;
    setActiveSystemTypeIndex(null);
    setQuotationForm((current) => ({
      ...current,
      items: current.items.filter((_, itemIndex) => itemIndex !== index),
    }));
    if (editingItemIndex === index) {
      setItemDraft(emptyItem());
      setEditingItemIndex(null);
    } else if (editingItemIndex !== null && editingItemIndex > index) {
      setEditingItemIndex(editingItemIndex - 1);
    }
  };

  const editItem = (index) => {
    setItemDraft({ ...quotationForm.items[index] });
    setEditingItemIndex(index);
    setItemDraftError("");
    activeSystemTypeIndexRef.current = null;
    setActiveSystemTypeIndex(null);
    setQuotationProductSuggestions([]);
  };

  const handleResetForm = () => {
    autoFilledCustomerRef.current = null;
    activeSystemTypeIndexRef.current = null;
    setActiveSystemTypeIndex(null);
    setQuotationProductSuggestions([]);
    setItemDraft(emptyItem());
    setEditingItemIndex(null);
    setItemDraftError("");
    setCustomerLookup({ mobile: "", status: "idle", message: "" });
    setCustomerSearch("");
    setCustomerResults([]);
    setCustomerSearchOpen(false);
    setError("");
    setQuotationForm(initialQuotation(profile));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!profile) return;
    const hasUnaddedItemDetails = [
      itemDraft.systemType,
      itemDraft.widthCm,
      itemDraft.heightCm,
      itemDraft.rate,
      itemDraft.remark,
    ].some((value) => value.trim()) || itemDraft.quantity !== "1";
    if (hasUnaddedItemDetails) {
      setError("Add or update the current product before saving the quotation.");
      return;
    }
    if (quotationForm.items.length === 0) {
      setError("Add at least one complete product before saving the quotation.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const payload = {
        ...quotationForm,
        quotationImageUrl: quotationForm.quotationImageUrls[0] || "",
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
      const { data } = editingIdNumber
        ? await api.put(`/api/admin/saved-quotations/${editingIdNumber}`, payload)
        : await api.post("/api/admin/saved-quotations", payload);
      if (!data?.quotation?.id || !data.quotation.quoteNumber) {
        throw new Error("The saved quotation response was invalid.");
      }

      if (editingIdNumber) {
        toast.success(`Quotation ${data.quotation.quoteNumber} updated.`);
      } else if (data.customerSyncStatus === "created") {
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
      navigate("/admin/quotations?status=All");
    } catch (requestError) {
      setError(requestError.message || "Could not save quotation.");
      toast.error(requestError.message || "Could not save quotation.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1500px] space-y-6 pb-32">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#07163F] via-[#0B3267] to-[#08775F] p-6 text-white shadow-[0_24px_70px_rgba(8,26,89,0.22)] sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-20 -z-10 h-72 w-72 rounded-full bg-emerald-300/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 -z-10 h-72 w-72 rounded-full bg-sky-300/15 blur-3xl"
        />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-emerald-100 backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_0_3px_rgba(110,231,183,0.16)]" />
              Sales workspace <span className="text-white/35">/</span> Quotations
            </span>
            <h1 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-4xl">
              {editingIdNumber ? "Edit Quotation" : "New Quotation"}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100/80">
              {editingIdNumber
                ? "Review the details below and update this quotation."
                : "Build a polished, itemised quotation with customer details, dimensions, and tax calculated as you go."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {profile && !loading && (
              <button
                type="button"
                onClick={handleResetForm}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-bold text-white backdrop-blur transition hover:bg-white/15"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset</span>
              </button>
            )}
            <Link
              to="/admin/quotations"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-extrabold text-[#081A59] shadow-lg shadow-slate-950/10 transition hover:-translate-y-0.5 hover:bg-emerald-50"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>View Quotations</span>
            </Link>
          </div>
        </div>

        <div className="relative mt-7 grid gap-3 border-t border-white/15 pt-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <nav aria-label="Quotation form sections" className="grid gap-2 sm:grid-cols-3">
            {[
              ["01", "Customer details", "#customer-details"],
              ["02", "Items & measurements", "#quotation-items"],
              ["03", "Charges & total", "#quotation-totals"],
            ].map(([number, label, href]) => (
              <a
                key={number}
                href={href}
                className="group flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.07] px-4 py-3 transition hover:border-white/25 hover:bg-white/[0.13]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-xs font-black text-emerald-700 shadow-sm transition group-hover:scale-105">
                  {number}
                </span>
                <span className="text-xs font-bold text-white/85 group-hover:text-white">{label}</span>
                <span aria-hidden="true" className="ml-auto text-white/35 transition group-hover:translate-x-0.5 group-hover:text-emerald-200">→</span>
              </a>
            ))}
          </nav>

          <aside className="rounded-2xl border border-white/15 bg-white/[0.09] p-4 backdrop-blur-md">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-emerald-100/80">
                <CircleDollarSign className="h-4 w-4 text-emerald-300" />
                Live estimate
              </span>
              <span className="rounded-full border border-white/10 bg-white/10 px-2.5 py-1 text-[10px] font-bold text-blue-100">
                {quotationForm.items.length} item{quotationForm.items.length === 1 ? "" : "s"}
              </span>
            </div>
            <p className="mt-2 text-2xl font-black tracking-tight tabular-nums">
              {formatMoney(quotationTotals.total)}
            </p>
            <p className="mt-1 text-[11px] font-medium text-blue-100/70">
              Includes charges, GST and round off
            </p>
          </aside>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200/80 bg-gradient-to-r from-rose-50 to-white px-5 py-4 text-sm font-semibold text-rose-700 shadow-[0_8px_24px_rgba(190,18,60,0.07)]"
        >
          <span className="inline-flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 shrink-0" />
            {error}
          </span>
          {!profile && (
            <button
              type="button"
              onClick={() => void loadQuotationPage()}
              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-rose-700"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div
          role="status"
          className="flex min-h-80 flex-col items-center justify-center gap-3 rounded-[2rem] border border-slate-200/80 bg-white text-sm font-semibold text-slate-500 shadow-[0_16px_45px_rgba(15,23,42,0.06)]"
        >
          <LoaderCircle className="h-7 w-7 animate-spin text-[#08C98B]" />
          <span>Loading quotation workspace...</span>
        </div>
      ) : !profile ? null : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Customer details */}
          <div className="grid items-stretch gap-6 lg:grid-cols-12">
            <section id="customer-details" className="scroll-mt-6 flex flex-col justify-between overflow-hidden rounded-[1.75rem] border border-slate-200/80 bg-white shadow-[0_14px_40px_rgba(15,23,42,0.06)] lg:col-span-12">
              <div>
                <div className="flex flex-col justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-white via-white to-emerald-50/70 px-5 py-5 sm:flex-row sm:items-center sm:px-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200/70">
                      <UserRound className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-base font-extrabold text-slate-900">
                        Consignee / Customer
                      </h2>
                      <p className="text-xs text-slate-500">
                        Search existing records or enter new customer details
                      </p>
                    </div>
                  </div>

                  <div className="relative w-full sm:w-72">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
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
                      className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-9 text-sm font-medium text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                    />
                    {customerSearch && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomerSearch("");
                          setCustomerResults([]);
                          setCustomerSearchOpen(false);
                        }}
                        aria-label="Clear customer search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}

                    {customerSearchOpen && customerSearch.trim().length >= 2 && (
                      <div className="hide-scrollbar absolute right-0 top-full z-30 mt-1.5 max-h-64 w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white py-1.5 shadow-xl">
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

                <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
                  <TextField
                    label="Quotation Date *"
                    name="issueDate"
                    type="date"
                    value={quotationForm.issueDate}
                    onChange={handleQuotationChange}
                    required
                  />
                  <TextField
                    label="Valid For (Days) *"
                    name="validDays"
                    type="number"
                    min="1"
                    step="1"
                    value={quotationForm.validDays}
                    onChange={handleQuotationChange}
                    required
                    placeholder="e.g., 15"
                  />
                  <TextField
                    label="Customer Name *"
                    name="customerName"
                    value={quotationForm.customerName}
                    onChange={handleQuotationChange}
                    required
                    maxLength={150}
                    placeholder="Enter customer full name"
                  />
                  <TextField
                    label="Mobile Number"
                    name="customerMobile"
                    value={quotationForm.customerMobile}
                    onChange={handleQuotationChange}
                    maxLength={32}
                    placeholder="10-digit mobile for auto-lookup"
                  />
                  <TextField
                    label="Email Address"
                    name="customerEmail"
                    type="email"
                    value={quotationForm.customerEmail}
                    onChange={handleQuotationChange}
                    maxLength={254}
                    placeholder="customer@example.com"
                  />
                  <TextField
                    label="Customer GST Number"
                    name="customerGstNo"
                    value={quotationForm.customerGstNo}
                    onChange={handleQuotationChange}
                    maxLength={15}
                    pattern={GSTIN_PATTERN}
                    title="Enter a valid 15-character GSTIN, or leave blank"
                    autoCapitalize="characters"
                    placeholder="Optional GSTIN"
                  />
                  <label className="block sm:col-span-2">
                    <span className="mb-1.5 block text-xs font-bold text-slate-600">
                      Customer Address
                    </span>
                    <textarea
                      name="customerAddress"
                      value={quotationForm.customerAddress}
                      onChange={handleQuotationChange}
                      rows={2}
                      maxLength={1000}
                      placeholder="Door no, street, locality, city, state"
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                    />
                  </label>
                </div>
              </div>

              {customerLookup.mobile === quotationForm.customerMobile.trim() &&
                customerLookup.status !== "idle" && (
                  <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-3 sm:px-6">
                    <p
                      aria-live="polite"
                      className={`text-xs font-semibold ${
                        customerLookup.status === "error"
                          ? "text-rose-600"
                          : customerLookup.status === "found"
                            ? "text-[#059669]"
                            : "text-slate-500"
                      }`}
                    >
                      {customerLookup.status === "loading"
                        ? "Looking up saved customer..."
                        : customerLookup.message}
                    </p>
                  </div>
                )}
            </section>

          </div>

          {/* Line Items */}
          <section id="quotation-items" className="scroll-mt-6 overflow-hidden rounded-[1.75rem] border border-slate-200/80 bg-white shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-white via-white to-violet-50/70 px-5 py-5 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700 ring-1 ring-violet-200/70">
                  <FileText className="h-5 w-5" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-extrabold text-slate-900">
                      Quotation Line Items
                    </h2>
                    <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-extrabold text-violet-700 ring-1 ring-violet-200 tabular-nums">
                      {quotationForm.items.length}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Add one product at a time. Added products appear in the quotation table below.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <div className="rounded-[1.5rem] border border-emerald-200/80 bg-gradient-to-br from-emerald-50/80 via-white to-sky-50/70 p-4 shadow-sm sm:p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      {editingItemIndex === null ? "Add product details" : `Update item #${editingItemIndex + 1}`}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Complete this form once, then add the product to the table.
                    </p>
                  </div>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-extrabold text-emerald-700 ring-1 ring-emerald-200 tabular-nums">
                    {formatMoney(itemDraftTotals.amount)}
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
                  <SystemTypeField
                    index={0}
                    value={itemDraft.systemType}
                    isOpen={activeSystemTypeIndex === 0}
                    products={quotationProductSuggestions}
                    loading={quotationProductSearchLoading}
                    error={quotationProductSearchError}
                    onFocus={openSystemTypeSuggestions}
                    onChange={handleItemChange}
                    onBlur={closeSystemTypeSuggestions}
                    onSelect={selectQuotationProduct}
                  />
                  <TextField
                    label="Width (cm) *"
                    name="widthCm"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={itemDraft.widthCm}
                    onChange={(event) => handleItemChange(0, event)}
                    placeholder="e.g., 120"
                    className="lg:col-span-2"
                  />
                  <TextField
                    label="Height (cm) *"
                    name="heightCm"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={itemDraft.heightCm}
                    onChange={(event) => handleItemChange(0, event)}
                    placeholder="e.g., 150"
                    className="lg:col-span-2"
                  />
                  <TextField
                    label="Quantity *"
                    name="quantity"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={itemDraft.quantity}
                    onChange={(event) => handleItemChange(0, event)}
                    placeholder="e.g., 1"
                    className="lg:col-span-2"
                  />
                  <TextField
                    label="Rate / sq.ft (₹) *"
                    name="rate"
                    type="number"
                    min="0"
                    step="0.01"
                    value={itemDraft.rate}
                    onChange={(event) => handleItemChange(0, event)}
                    placeholder="e.g., 250.00"
                    className="lg:col-span-2"
                  />
                  <TextField
                    label="Remark / Room"
                    name="remark"
                    value={itemDraft.remark}
                    onChange={(event) => handleItemChange(0, event)}
                    maxLength={500}
                    placeholder="Optional room or installation note"
                    className="sm:col-span-2 lg:col-span-5"
                  />

                  <div className="grid grid-cols-2 gap-3 rounded-xl border border-emerald-100 bg-white/80 px-3.5 py-3 sm:col-span-2 sm:grid-cols-5 lg:col-span-7">
                    <CalculatedField
                      label="Width (Ft)"
                      value={itemDraftTotals.widthFt?.toFixed(2) ?? "—"}
                    />
                    <CalculatedField
                      label="Height (Ft)"
                      value={itemDraftTotals.heightFt?.toFixed(2) ?? "—"}
                    />
                    <CalculatedField
                      label="Sq.ft"
                      value={itemDraftTotals.squareFeet?.toFixed(2) ?? "—"}
                    />
                    <CalculatedField
                      label="Total Sq.ft"
                      value={itemDraftTotals.totalSquareFeet?.toFixed(2) ?? "—"}
                    />
                    <CalculatedField
                      label="Amount"
                      value={formatMoney(itemDraftTotals.amount)}
                      highlight
                    />
                  </div>
                </div>

                {itemDraftError && (
                  <p role="alert" className="mt-3 text-xs font-semibold text-rose-600">
                    {itemDraftError}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap justify-end gap-2">
                  {editingItemIndex !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        setItemDraft(emptyItem());
                        setEditingItemIndex(null);
                        setItemDraftError("");
                      }}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
                    >
                      Cancel edit
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={addItem}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm shadow-emerald-900/15 transition hover:bg-emerald-700"
                  >
                    {editingItemIndex === null ? (
                      <Plus className="h-4 w-4" strokeWidth={2.5} />
                    ) : (
                      <Pencil className="h-3.5 w-3.5" />
                    )}
                    {editingItemIndex === null ? "Add Item to Table" : "Update Item"}
                  </button>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200/90 shadow-sm">
                {quotationForm.items.length === 0 ? (
                  <p className="px-4 py-8 text-center text-sm font-medium text-slate-500">
                    No products added yet. Complete the form above to add your first item.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-[900px] w-full divide-y divide-slate-200 text-left text-xs">
                      <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-3 py-3">#</th>
                          <th className="px-3 py-3">System Type</th>
                          <th className="px-3 py-3">Dimensions</th>
                          <th className="px-3 py-3">Qty</th>
                          <th className="px-3 py-3">Rate / sq.ft</th>
                          <th className="px-3 py-3">Total sq.ft</th>
                          <th className="px-3 py-3">Amount</th>
                          <th className="px-3 py-3">Remark / Room</th>
                          <th className="px-3 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {quotationForm.items.map((item, index) => {
                          const lineTotals = quotationTotals.items[index];
                          return (
                            <tr key={`${index}-${item.systemType}`} className="hover:bg-slate-50/70">
                              <td className="px-3 py-3 font-bold text-slate-500">{index + 1}</td>
                              <td className="max-w-56 px-3 py-3 font-bold text-slate-800">
                                <span className="block truncate">{item.systemType}</span>
                              </td>
                              <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                                {item.widthCm} × {item.heightCm} cm
                              </td>
                              <td className="px-3 py-3 text-slate-600">{item.quantity}</td>
                              <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                                {formatMoney(item.rate)}
                              </td>
                              <td className="px-3 py-3 font-semibold tabular-nums text-slate-700">
                                {lineTotals.totalSquareFeet?.toFixed(2) ?? "—"}
                              </td>
                              <td className="whitespace-nowrap px-3 py-3 font-extrabold tabular-nums text-emerald-700">
                                {formatMoney(lineTotals.amount)}
                              </td>
                              <td className="max-w-40 px-3 py-3 text-slate-500">
                                <span className="block truncate">{item.remark || "—"}</span>
                              </td>
                              <td className="px-3 py-3">
                                <div className="flex justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => editItem(index)}
                                    aria-label={`Edit item ${index + 1}`}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1.5 font-bold text-slate-600 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
                                  >
                                    <Pencil className="h-3 w-3" />
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => removeItem(index)}
                                    aria-label={`Remove item ${index + 1}`}
                                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2 py-1.5 font-bold text-rose-600 transition hover:bg-rose-50"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                    Remove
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
              </div>
            </div>
          </section>

          {/* Charges, GST & Quotation Summary */}
          <section id="quotation-totals" className="scroll-mt-6 grid gap-5 lg:grid-cols-12">
            <div className="overflow-hidden rounded-[1.75rem] border border-slate-200/80 bg-white shadow-[0_14px_40px_rgba(15,23,42,0.06)] lg:col-span-7">
              <div className="flex items-center gap-3 border-b border-slate-100 bg-gradient-to-r from-white to-amber-50/70 px-5 py-5 sm:px-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700 ring-1 ring-amber-200/70">
                  <Percent className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">Charges &amp; GST</h2>
                  <p className="text-xs text-slate-500">
                    Technician charges and applicable GST percentages
                  </p>
                </div>
              </div>

              <div className="grid gap-4 p-5 sm:grid-cols-3 sm:p-6">
                <TextField
                  label="Technician Charges (₹)"
                  name="technicianCharges"
                  type="number"
                  min="0"
                  step="0.01"
                  value={quotationForm.technicianCharges}
                  onChange={handleQuotationChange}
                  placeholder="e.g., 0.00"
                />
                <TextField
                  label="CGST (%)"
                  name="cgstRate"
                  type="number"
                  min="0"
                  step="0.01"
                  value={quotationForm.cgstRate}
                  onChange={handleQuotationChange}
                  placeholder="e.g., 9"
                />
                <TextField
                  label="SGST (%)"
                  name="sgstRate"
                  type="number"
                  min="0"
                  step="0.01"
                  value={quotationForm.sgstRate}
                  onChange={handleQuotationChange}
                  placeholder="e.g., 9"
                />
              </div>

              <div className="mx-5 mb-5 grid grid-cols-3 gap-3 rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50/70 to-white p-4 text-xs shadow-sm sm:mx-6 sm:mb-6">
                <div>
                  <span className="block font-semibold text-slate-500">Taxable Value</span>
                  <span className="mt-0.5 block font-extrabold text-[#081A59] tabular-nums">
                    {formatMoney(quotationTotals.taxableAmount)}
                  </span>
                </div>
                <div>
                  <span className="block font-semibold text-slate-500">
                    CGST ({quotationForm.cgstRate || 0}%)
                  </span>
                  <span className="mt-0.5 block font-extrabold text-[#081A59] tabular-nums">
                    {formatMoney(quotationTotals.cgst)}
                  </span>
                </div>
                <div>
                  <span className="block font-semibold text-slate-500">
                    SGST ({quotationForm.sgstRate || 0}%)
                  </span>
                  <span className="mt-0.5 block font-extrabold text-[#081A59] tabular-nums">
                    {formatMoney(quotationTotals.sgst)}
                  </span>
                </div>
              </div>
            </div>

            <div className="relative isolate flex flex-col justify-between overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-[#07163F] via-[#0B3267] to-[#08775F] p-6 text-white shadow-[0_20px_50px_rgba(8,26,89,0.22)] lg:col-span-5">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-10 -z-10 h-36 w-36 rounded-full bg-[#38B6FF]/25 blur-2xl"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-10 left-4 -z-10 h-32 w-32 rounded-full bg-[#08C98B]/20 blur-2xl"
              />

              <div>
                <div className="mb-4 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-emerald-300">
                    <CircleDollarSign className="h-4 w-4" />
                    Quotation Summary
                  </span>
                  <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-blue-100">
                    {quotationForm.items.length} item{quotationForm.items.length === 1 ? "" : "s"}
                  </span>
                </div>

                <div className="space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-blue-100/75">Items subtotal</span>
                    <span className="font-semibold tabular-nums">
                      {formatMoney(quotationTotals.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-100/75">Technician charges</span>
                    <span className="font-semibold tabular-nums">
                      {formatMoney(quotationTotals.technicianCharges)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-100/75">CGST</span>
                    <span className="font-semibold tabular-nums">
                      {formatMoney(quotationTotals.cgst)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-100/75">SGST</span>
                    <span className="font-semibold tabular-nums">
                      {formatMoney(quotationTotals.sgst)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-100/75">Round off</span>
                    <span className="font-semibold tabular-nums">
                      {formatMoney(quotationTotals.roundOff)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-baseline justify-between border-t border-white/20 pt-4">
                <span className="text-sm font-bold uppercase tracking-wider text-emerald-200">
                  Total Estimate
                </span>
                <span className="text-3xl font-black tracking-tight text-white tabular-nums">
                  {formatMoney(quotationTotals.total)}
                </span>
              </div>
            </div>
          </section>

          {/* Footer Submit Bar */}
          <div className="sticky bottom-3 z-20 flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white/95 px-5 py-4 shadow-[0_18px_50px_rgba(15,23,42,0.18)] backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs text-slate-500">
              Estimated Payable:{" "}
              <strong className="text-sm font-black text-[#081A59] tabular-nums">
                {formatMoney(quotationTotals.total)}
              </strong>{" "}
              <span className="text-slate-400">· Saved quotations start as Pending</span>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <Link
                to="/admin/quotations"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving || !profile}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-2.5 text-sm font-extrabold text-white shadow-lg shadow-emerald-900/20 transition hover:-translate-y-0.5 hover:from-emerald-700 hover:to-teal-700 disabled:cursor-wait disabled:opacity-60"
              >
                {saving ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <FileText className="h-4 w-4" />
                )}
                {saving
                  ? (editingIdNumber ? "Updating Quotation..." : "Saving Quotation...")
                  : (editingIdNumber ? "Update Quotation" : "Save Quotation")}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
