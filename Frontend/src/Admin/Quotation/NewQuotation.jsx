import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  CircleDollarSign,
  FileText,
  ImagePlus,
  LoaderCircle,
  Percent,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  UploadCloud,
  UserRound,
  X,
} from "lucide-react";
import api, { getBackendAssetUrl } from "../../api";
import {
  findLatestQuotationImages,
  getQuotationImageLibrary,
  normalizeCustomerEmail,
  normalizeCustomerName,
  normalizeQuotationMobile as normalizeMobile,
} from "./quotationImageUtils.js";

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
    customerGstNo: customer.gstNumber || "",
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
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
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
        required
        maxLength={255}
        placeholder="Type to search quotation products..."
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls={isOpen ? optionsId : undefined}
        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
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
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [quotationImageLibrary, setQuotationImageLibrary] = useState([]);
  const [quotationImageLibraryLoading, setQuotationImageLibraryLoading] =
    useState(true);
  const [quotationImageLibraryError, setQuotationImageLibraryError] =
    useState("");
  const [error, setError] = useState("");
  const [quotationImageLookup, setQuotationImageLookup] = useState({
    mobile: "",
    status: "idle",
    message: "",
  });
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
  const autoAttachedImagesRef = useRef(null);
  const activeSystemTypeIndexRef = useRef(null);
  const preselectedCustomerRef = useRef(location.state?.customer || null);
  const quotationPageLoadStartedRef = useRef(false);
  const activeSystemTypeQuery =
    activeSystemTypeIndex === null
      ? ""
      : quotationForm.items[activeSystemTypeIndex]?.systemType || "";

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
        Object.assign(initialForm, {
          issueDate: editingQuotation.issueDate || initialForm.issueDate,
          validDays: String(editingQuotation.validDays ?? initialForm.validDays),
          customerName: editingQuotation.customerName || "",
          customerAddress: editingQuotation.customerAddress || "",
          customerMobile: editingQuotation.customerMobile || "",
          customerEmail: editingQuotation.customerEmail || "",
          customerGstNo: editingQuotation.customerGstNo || "",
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
            : [emptyItem(), emptyItem()],
          quotationImageUrls: Array.isArray(editingQuotation.quotationImageUrls)
            ? [...editingQuotation.quotationImageUrls]
            : editingQuotation.quotationImageUrl
              ? [editingQuotation.quotationImageUrl]
              : [],
        });
      }
      setProfile(loadedProfile);
      setQuotationForm(initialForm);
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
    let cancelled = false;
    const loadQuotationImageLibrary = async () => {
      setQuotationImageLibraryLoading(true);
      setQuotationImageLibraryError("");
      try {
        const { data } = await api.get("/api/admin/quotations");
        if (!Array.isArray(data?.quotations)) {
          throw new Error("The quotation image library response was invalid.");
        }
        if (!cancelled) {
          setQuotationImageLibrary(getQuotationImageLibrary(data.quotations));
        }
      } catch (requestError) {
        if (!cancelled) {
          setQuotationImageLibraryError(
            requestError.message || "Could not load previously uploaded images.",
          );
        }
      } finally {
        if (!cancelled) setQuotationImageLibraryLoading(false);
      }
    };

    void loadQuotationImageLibrary();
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

  useEffect(() => {
    const rawMobile = quotationForm.customerMobile.trim();
    const digits = normalizeMobile(rawMobile);
    const lookupMobile =
      digits.length === 11 && digits.startsWith("0")
        ? digits.slice(1)
        : digits;
    const hasValidMobile = /^\d{10}$/.test(lookupMobile);
    const customerName = quotationForm.customerName.trim();
    const customerEmail = quotationForm.customerEmail.trim();
    const normalizedName = normalizeCustomerName(customerName);
    const canMatchByName = !digits && normalizedName.length > 1;
    if (!hasValidMobile && !canMatchByName) {
      return undefined;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setQuotationImageLookup({
        mobile: rawMobile,
        status: "loading",
        message: "Checking uploaded quotation images for this customer...",
      });
      try {
        const { data } = await api.get("/api/admin/quotations");
        if (!Array.isArray(data?.quotations)) {
          throw new Error("The quotation response was invalid.");
        }
        if (cancelled) return;

        const imageMatch = findLatestQuotationImages(
          data.quotations,
          hasValidMobile ? lookupMobile : "",
          customerName,
          customerEmail,
        );
        if (!imageMatch) {
          setQuotationImageLookup({
            mobile: rawMobile,
            status: "not-found",
            message: "No uploaded quotation images found for this customer.",
          });
          return;
        }

        const { imageUrls, matchType } = imageMatch;
        autoAttachedImagesRef.current = {
          mobile: hasValidMobile ? lookupMobile : "",
          name: normalizedName,
          matchType,
          urls: imageUrls,
        };
        setQuotationForm((current) => {
          if (
            normalizeMobile(current.customerMobile) !== normalizeMobile(rawMobile) ||
            ((matchType === "name" || matchType === "email") &&
              (normalizeCustomerName(current.customerName) !== normalizedName ||
                (matchType === "email" &&
                  normalizeCustomerEmail(current.customerEmail) !==
                    normalizeCustomerEmail(customerEmail)))) ||
            current.quotationImageUrls.length > 0
          ) {
            return current;
          }
          return { ...current, quotationImageUrls: imageUrls };
        });
        setQuotationImageLookup({
          mobile: rawMobile,
          status: "found",
          message: `${imageUrls.length} saved image${imageUrls.length === 1 ? "" : "s"} attached automatically.`,
        });
      } catch (requestError) {
        if (!cancelled) {
          setQuotationImageLookup({
            mobile: rawMobile,
            status: "error",
            message:
              requestError.message ||
              "Could not check for saved quotation images.",
          });
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    quotationForm.customerMobile,
    quotationForm.customerName,
    quotationForm.customerEmail,
  ]);

  const quotationTotals = useMemo(
    () => getQuotationTotals(quotationForm),
    [quotationForm],
  );

  const handleQuotationChange = (event) => {
    const { name, value } = event.target;
    if (name === "customerMobile") {
      setQuotationImageLookup({
        mobile: value.trim(),
        status: "idle",
        message: "",
      });
      const previousAutoImages = autoAttachedImagesRef.current;
      const nextMobile = normalizeMobile(value);
      const clearAutoImages =
        previousAutoImages && nextMobile !== previousAutoImages.mobile;
      if (clearAutoImages) {
        autoAttachedImagesRef.current = null;
      }
      const previousAutoFill = autoFilledCustomerRef.current;
      const clearAutoFilledCustomer =
        previousAutoFill && value.trim() !== previousAutoFill.mobile;
      if (clearAutoFilledCustomer) {
        autoFilledCustomerRef.current = null;
      }
      if (clearAutoImages || clearAutoFilledCustomer) {
        setQuotationForm((current) => ({
          ...current,
          customerMobile: value,
          quotationImageUrls: clearAutoImages
            ? current.quotationImageUrls.filter(
                (url) => !previousAutoImages.urls.includes(url),
              )
            : current.quotationImageUrls,
          customerName:
            clearAutoFilledCustomer &&
            current.customerName === previousAutoFill.customerName
              ? ""
              : current.customerName,
          customerAddress:
            clearAutoFilledCustomer &&
            current.customerAddress === previousAutoFill.customerAddress
              ? ""
              : current.customerAddress,
          customerEmail:
            clearAutoFilledCustomer &&
            current.customerEmail === previousAutoFill.customerEmail
              ? ""
              : current.customerEmail,
          customerGstNo:
            clearAutoFilledCustomer &&
            current.customerGstNo === previousAutoFill.customerGstNo
              ? ""
              : current.customerGstNo,
        }));
        return;
      }
    }
    if (name === "customerName") {
      const previousAutoImages = autoAttachedImagesRef.current;
      if (
        (previousAutoImages?.matchType === "name" ||
          previousAutoImages?.matchType === "email") &&
        normalizeCustomerName(value) !== previousAutoImages.name
      ) {
        autoAttachedImagesRef.current = null;
        setQuotationImageLookup({
          mobile: quotationForm.customerMobile.trim(),
          status: "idle",
          message: "",
        });
        setQuotationForm((current) => ({
          ...current,
          customerName: value,
          quotationImageUrls: current.quotationImageUrls.filter(
            (url) => !previousAutoImages.urls.includes(url),
          ),
        }));
        return;
      }
    }
    if (
      name === "customerEmail" &&
      autoAttachedImagesRef.current?.matchType === "email" &&
      normalizeCustomerEmail(value) !==
        normalizeCustomerEmail(quotationForm.customerEmail)
    ) {
      const previousAutoImages = autoAttachedImagesRef.current;
      autoAttachedImagesRef.current = null;
      setQuotationImageLookup({
        mobile: quotationForm.customerMobile.trim(),
        status: "idle",
        message: "",
      });
      setQuotationForm((current) => ({
        ...current,
        customerEmail: value,
        quotationImageUrls: current.quotationImageUrls.filter(
          (url) => !previousAutoImages.urls.includes(url),
        ),
      }));
      return;
    }
    setQuotationForm((current) => ({ ...current, [name]: value }));
  };

  const selectCustomer = useCallback((customer) => {
    const details = getCustomerQuotationDetails(customer);
    const previousAutoImages = autoAttachedImagesRef.current;
    autoAttachedImagesRef.current = null;
    setQuotationImageLookup({
      mobile: details.mobile,
      status: "idle",
      message: "",
    });

    autoFilledCustomerRef.current = details;
    setQuotationForm((current) => ({
      ...current,
      quotationImageUrls: previousAutoImages
        ? current.quotationImageUrls.filter(
            (url) => !previousAutoImages.urls.includes(url),
          )
        : current.quotationImageUrls,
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
    setQuotationForm((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [name]: value } : item,
      ),
    }));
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
    setQuotationForm((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              systemType: product.productName,
              rate: String(product.squareFitPrice),
            }
          : item,
      ),
    }));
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
    setQuotationForm((current) => ({
      ...current,
      items: [...current.items, emptyItem()],
    }));
  };

  const removeItem = (index) => {
    activeSystemTypeIndexRef.current = null;
    setActiveSystemTypeIndex(null);
    setQuotationForm((current) => ({
      ...current,
      items: current.items.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const handleResetForm = () => {
    autoFilledCustomerRef.current = null;
    autoAttachedImagesRef.current = null;
    activeSystemTypeIndexRef.current = null;
    setActiveSystemTypeIndex(null);
    setQuotationProductSuggestions([]);
    setCustomerLookup({ mobile: "", status: "idle", message: "" });
    setCustomerSearch("");
    setCustomerResults([]);
    setCustomerSearchOpen(false);
    setError("");
    setQuotationImageLookup({ mobile: "", status: "idle", message: "" });
    setQuotationForm(initialQuotation(profile));
  };

  const handleQuotationImageUpload = async (event) => {
    const input = event.currentTarget;
    const files = Array.from(input.files || []);
    input.value = "";
    if (files.length === 0) return;

    const currentCount = quotationForm.quotationImageUrls.length;
    if (currentCount + files.length > 5) {
      const message = `A quotation can have up to 5 images. You can add ${5 - currentCount} more.`;
      setError(message);
      toast.error(message);
      return;
    }
    if (
      files.some(
        (file) =>
          !["image/jpeg", "image/png", "image/webp"].includes(file.type),
      )
    ) {
      const message = "Choose JPG, PNG, or WebP quotation images.";
      setError(message);
      toast.error(message);
      return;
    }
    if (files.some((file) => file.size > 5 * 1024 * 1024)) {
      const message = "Each quotation image must be 5 MB or smaller.";
      setError(message);
      toast.error(message);
      return;
    }

    setUploadingImage(true);
    setError("");
    try {
      const formData = new FormData();
      files.forEach((file) => formData.append("images", file));
      const { data } = await api.post(
        "/api/admin/saved-quotations/upload-images",
        formData,
      );
      if (
        !Array.isArray(data?.urls) ||
        data.urls.length !== files.length ||
        data.urls.some((url) => typeof url !== "string" || !url)
      ) {
        throw new Error("The quotation image upload response was invalid.");
      }
      setQuotationForm((current) => ({
        ...current,
        quotationImageUrls: [...current.quotationImageUrls, ...data.urls],
      }));
      toast.success(
        `${data.urls.length} quotation image${data.urls.length === 1 ? "" : "s"} uploaded.`,
      );
    } catch (requestError) {
      const message = requestError.message || "Could not upload quotation image.";
      setError(message);
      toast.error(message);
    } finally {
      setUploadingImage(false);
    }
  };

  const attachSavedQuotationImage = (image) => {
    const hasConflictingName =
      quotationForm.customerName.trim() &&
      image.customerName &&
      normalizeCustomerName(quotationForm.customerName) !==
        normalizeCustomerName(image.customerName);
    const currentMobile = normalizeMobile(quotationForm.customerMobile);
    const imageMobile = normalizeMobile(image.customerMobile);
    const hasConflictingMobile =
      currentMobile && imageMobile && currentMobile !== imageMobile;

    if (hasConflictingName || hasConflictingMobile) {
      toast.error(
        "This image belongs to a different customer. Clear or match the customer details first.",
      );
      return;
    }
    if (
      quotationForm.quotationImageUrls.includes(image.imageUrl) ||
      quotationForm.quotationImageUrls.length >= 5
    ) {
      return;
    }

    setQuotationForm((current) => ({
      ...current,
      customerName: current.customerName || image.customerName,
      customerMobile: current.customerMobile || image.customerMobile,
      customerEmail: current.customerEmail || image.customerEmail,
      customerAddress: current.customerAddress || image.customerAddress,
      customerGstNo: current.customerGstNo || image.customerGstNo,
      quotationImageUrls: [...current.quotationImageUrls, image.imageUrl],
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!profile) return;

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
              Sales · Quotations
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {editingIdNumber ? "Edit Quotation" : "New Quotation"}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-blue-100/80">
              {editingIdNumber
                ? "Update this quotation's customer, items, dimensions, GST, charges, and images."
                : "Create an Ozone Enterprises quotation with itemised dimensions, GST, and charges. New quotations start as Pending."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {profile && !loading && (
              <button
                type="button"
                onClick={handleResetForm}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset</span>
              </button>
            )}
            <Link
              to="/admin/quotations"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] shadow-lg shadow-emerald-950/25 transition hover:-translate-y-0.5 hover:bg-[#34D399]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>View Quotations</span>
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-sm font-medium text-rose-700"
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
          className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-white text-sm font-semibold text-slate-500 shadow-sm"
        >
          <LoaderCircle className="h-7 w-7 animate-spin text-[#08C98B]" />
          <span>Loading quotation workspace...</span>
        </div>
      ) : !profile ? null : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Top Row: Consignee / Customer + Quotation Image */}
          <div className="grid items-stretch gap-6 lg:grid-cols-12">
            {/* Consignee / Customer */}
            <section className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.03)] lg:col-span-8">
              <div>
                <div className="flex flex-col justify-between gap-3 border-b border-[#08C98B]/30 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:flex-row sm:items-center sm:px-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-emerald-200">
                      <UserRound className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-base font-extrabold text-white">
                        Consignee / Customer
                      </h2>
                      <p className="text-xs text-blue-100/80">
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
                      className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-xs font-medium text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#08C98B] focus:ring-4 focus:ring-emerald-500/10"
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
                    maxLength={40}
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
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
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

            {/* Quotation Image Card */}
            <section className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.03)] lg:col-span-4">
              <div>
                <div className="flex items-center gap-3 border-b border-[#08C98B]/30 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:px-6">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-emerald-200">
                    <ImagePlus className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="text-base font-extrabold text-white">Quotation Images</h2>
                    <p className="text-xs text-blue-100/80">Up to 5 images · 5 MB each</p>
                  </div>
                </div>

                <div className="p-5 sm:p-6">
                  <div className="mb-5 border-b border-slate-100 pb-4">
                    <h3 className="text-xs font-extrabold text-[#081A59]">
                      Previously uploaded images
                    </h3>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Select an image to attach it and fill its customer details.
                    </p>
                    {quotationImageLibraryLoading ? (
                      <p role="status" className="mt-3 text-xs text-slate-500">
                        Loading saved images...
                      </p>
                    ) : quotationImageLibraryError ? (
                      <p role="alert" className="mt-3 text-xs text-rose-600">
                        {quotationImageLibraryError}
                      </p>
                    ) : quotationImageLibrary.length === 0 ? (
                      <p className="mt-3 text-xs text-slate-500">
                        No previously uploaded quotation images found.
                      </p>
                    ) : (
                      <div className="mt-3 grid max-h-64 grid-cols-2 gap-2 overflow-y-auto pr-1">
                        {quotationImageLibrary.map((image) => {
                          const isAttached =
                            quotationForm.quotationImageUrls.includes(
                              image.imageUrl,
                            );
                          const isAtImageLimit =
                            quotationForm.quotationImageUrls.length >= 5;
                          return (
                            <button
                              key={image.imageUrl}
                              type="button"
                              disabled={isAttached || isAtImageLimit}
                              onClick={() => attachSavedQuotationImage(image)}
                              aria-label={`Attach saved image${image.customerName ? ` for ${image.customerName}` : ""}`}
                              className="overflow-hidden rounded-xl border border-slate-200 text-left transition hover:border-[#08C98B] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              <img
                                src={getBackendAssetUrl(image.imageUrl)}
                                alt={`Previously uploaded quotation image${image.customerName ? ` for ${image.customerName}` : ""}`}
                                className="aspect-[4/3] w-full bg-slate-100 object-cover"
                              />
                              <span className="block truncate px-2 py-1.5 text-[10px] font-semibold text-slate-700">
                                {image.customerName ||
                                  image.quoteNumber ||
                                  "Saved quotation image"}
                                {isAttached ? " · Attached" : " · Use"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {quotationForm.quotationImageUrls.length > 0 ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        {quotationForm.quotationImageUrls.map((imageUrl, index) => (
                          <div
                            key={imageUrl}
                            className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100"
                          >
                            <img
                              src={getBackendAssetUrl(imageUrl)}
                              alt={`Quotation attachment ${index + 1}`}
                              className="aspect-[4/3] w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setQuotationForm((current) => ({
                                  ...current,
                                  quotationImageUrls:
                                    current.quotationImageUrls.filter(
                                      (url) => url !== imageUrl,
                                    ),
                                }))
                              }
                              aria-label={`Remove quotation image ${index + 1}`}
                              className="absolute right-2.5 top-2.5 rounded-xl border border-white/20 bg-slate-950/70 p-2 text-white backdrop-blur-sm transition hover:bg-rose-600"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                      <p
                        aria-live="polite"
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                          quotationImageLookup.status === "found"
                            ? "border-emerald-200/80 bg-emerald-50/70 text-emerald-800"
                            : "border-slate-200 bg-slate-50 text-slate-600"
                        }`}
                      >
                        {quotationImageLookup.message ||
                          `${quotationForm.quotationImageUrls.length} image${quotationForm.quotationImageUrls.length === 1 ? "" : "s"} attached and ready for quotation.`}
                      </p>
                    </div>
                  ) : (
                    <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-6 text-center transition hover:border-[#08C98B] hover:bg-emerald-50/30">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#059669] shadow-sm ring-1 ring-slate-200/80">
                        {uploadingImage ? (
                          <LoaderCircle className="h-6 w-6 animate-spin" />
                        ) : (
                          <UploadCloud className="h-6 w-6" />
                        )}
                      </span>
                      <span className="mt-3 text-sm font-bold text-[#081A59]">
                        {uploadingImage ? "Uploading images..." : "Click to upload image"}
                      </span>
                      <span className="mt-1 text-xs text-slate-400">
                        {quotationImageLookup.message ||
                          "Enter a customer's mobile number to auto-load their saved images, or upload images here."}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        onChange={handleQuotationImageUpload}
                        disabled={uploadingImage}
                        className="sr-only"
                      />
                    </label>
                  )}
                </div>
              </div>

              {quotationForm.quotationImageUrls.length > 0 && (
                <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-3.5 sm:px-6">
                  <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#081A59] transition hover:border-[#08C98B] hover:bg-emerald-50">
                    {uploadingImage ? (
                      <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <UploadCloud className="h-3.5 w-3.5 text-[#059669]" />
                    )}
                    {uploadingImage ? "Uploading..." : "Add More Images"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={handleQuotationImageUpload}
                      disabled={uploadingImage}
                      className="sr-only"
                    />
                  </label>
                </div>
              )}
            </section>
          </div>

          {/* Line Items */}
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#08C98B]/30 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:px-6">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-emerald-200">
                  <FileText className="h-5 w-5" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-extrabold text-white">
                      Quotation Line Items
                    </h2>
                    <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-xs font-bold text-white tabular-nums">
                      {quotationForm.items.length}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-blue-100/80">
                    Square feet are converted from centimetres automatically; final totals and GST are verified on save.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={addItem}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#08C98B] px-4 py-2 text-xs font-bold text-[#04241C] shadow-xs transition hover:bg-[#34D399]"
              >
                <Plus className="h-4 w-4" strokeWidth={2.5} />
                Add Item
              </button>
            </div>

            <div className="space-y-4 p-5 sm:p-6">
              {quotationForm.items.map((item, index) => {
                const lineTotals = quotationTotals.items[index];
                return (
                  <div
                    key={index}
                    className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 transition hover:border-slate-300/80"
                  >
                    <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-6 min-w-6 items-center justify-center rounded-lg bg-[#081A59] px-2 text-[11px] font-black text-white">
                          Item #{index + 1}
                        </span>
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold text-[#059669] ring-1 ring-emerald-200/80 tabular-nums">
                          {formatMoney(lineTotals.amount)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(index)}
                        disabled={quotationForm.items.length === 1}
                        aria-label={`Remove item ${index + 1}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
                      <SystemTypeField
                        index={index}
                        value={item.systemType}
                        isOpen={activeSystemTypeIndex === index}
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
                        value={item.widthCm}
                        onChange={(event) => handleItemChange(index, event)}
                        required
                        placeholder="e.g., 120"
                        className="lg:col-span-2"
                      />
                      <TextField
                        label="Height (cm) *"
                        name="heightCm"
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={item.heightCm}
                        onChange={(event) => handleItemChange(index, event)}
                        required
                        placeholder="e.g., 150"
                        className="lg:col-span-2"
                      />
                      <TextField
                        label="Quantity *"
                        name="quantity"
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={item.quantity}
                        onChange={(event) => handleItemChange(index, event)}
                        required
                        placeholder="e.g., 1"
                        className="lg:col-span-2"
                      />
                      <TextField
                        label="Rate / sq.ft (₹) *"
                        name="rate"
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.rate}
                        onChange={(event) => handleItemChange(index, event)}
                        required
                        placeholder="e.g., 250.00"
                        className="lg:col-span-2"
                      />
                      <TextField
                        label="Remark / Room"
                        name="remark"
                        value={item.remark}
                        onChange={(event) => handleItemChange(index, event)}
                        maxLength={500}
                        placeholder="Optional room or installation note"
                        className="sm:col-span-2 lg:col-span-5"
                      />

                      <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 sm:col-span-2 sm:grid-cols-5 lg:col-span-7">
                        <CalculatedField
                          label="Width (Ft)"
                          value={lineTotals.widthFt?.toFixed(2) ?? "—"}
                        />
                        <CalculatedField
                          label="Height (Ft)"
                          value={lineTotals.heightFt?.toFixed(2) ?? "—"}
                        />
                        <CalculatedField
                          label="Sq.ft"
                          value={lineTotals.squareFeet?.toFixed(2) ?? "—"}
                        />
                        <CalculatedField
                          label="Total Sq.ft"
                          value={lineTotals.totalSquareFeet?.toFixed(2) ?? "—"}
                        />
                        <CalculatedField
                          label="Amount"
                          value={formatMoney(lineTotals.amount)}
                          highlight
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Charges, GST & Quotation Summary */}
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.03)] lg:col-span-7">
              <div className="flex items-center gap-3 border-b border-[#08C98B]/30 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:px-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-emerald-200">
                  <Percent className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-white">Charges &amp; GST</h2>
                  <p className="text-xs text-blue-100/80">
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

              <div className="mx-5 mb-5 grid grid-cols-3 gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 text-xs sm:mx-6 sm:mb-6">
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

            <div className="relative isolate flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#061844] via-[#082558] to-[#0A5253] p-6 text-white shadow-lg lg:col-span-5">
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
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-300">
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
                <span className="text-2xl font-black tracking-tight text-white tabular-nums">
                  {formatMoney(quotationTotals.total)}
                </span>
              </div>
            </div>
          </section>

          {/* Footer Submit Bar */}
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center sm:justify-between">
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
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving || uploadingImage || !profile}
                className="inline-flex items-center gap-2 rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-extrabold text-[#04241C] shadow-md shadow-emerald-950/15 transition hover:-translate-y-0.5 hover:bg-[#34D399] disabled:cursor-wait disabled:opacity-60"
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
