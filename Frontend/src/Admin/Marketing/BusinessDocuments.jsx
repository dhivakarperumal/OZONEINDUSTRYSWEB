import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  ChevronDown,
  CircleDollarSign,
  Eye,
  FileText,
  ImagePlus,
  IndianRupee,
  LayoutGrid,
  List,
  LoaderCircle,
  Maximize2,
  Pencil,
  Percent,
  Plus,
  Printer,
  Receipt,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  UploadCloud,
  UserRound,
  X,
} from "lucide-react";
import api, { getBackendAssetUrl } from "../../api";
import QuotationPrint from "../Quotation/QuotationPrint";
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
    items: [emptyItem()],
    quotationImageUrls: [],
  };
}

function initialReceipt() {
  return {
    receiptDate: today(),
    quotationId: "",
    customerName: "",
    customerAddress: "",
    customerMobile: "",
    customerEmail: "",
    amount: "",
    paymentMethod: "Cash",
    transactionReference: "",
    remarks: "",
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

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(date);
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
        pattern={pattern}
        title={title}
        autoCapitalize={autoCapitalize}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
      />
    </label>
  );
}

function BusinessProfileFields({
  profile,
  onChange,
  onLogoUpload,
  logoUploading,
}) {
  return (
    <details className="rounded-2xl border border-slate-200/80 bg-slate-50/60">
      <summary className="cursor-pointer list-none px-4 py-3.5 text-sm font-bold text-[#081A59] marker:hidden">
        <span className="inline-flex items-center gap-2">
          <Building2 className="h-4 w-4 text-[#059669]" />
          Business logo, tax and bank details
        </span>
        <span className="ml-2 text-xs font-medium text-slate-500">
          Saved for future documents; bank details are editable here.
        </span>
      </summary>
      <div className="grid gap-3 border-t border-slate-200/80 p-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-dashed border-slate-300 bg-white p-3 sm:col-span-2 lg:col-span-3">
          <img
            src={profile.logoUrl ? getBackendAssetUrl(profile.logoUrl) : "/icon.jpeg"}
            alt={`${profile.businessName || "Business"} logo`}
            className="h-16 w-28 rounded-lg border border-slate-200 bg-white object-contain p-1"
          />
          <label className="block min-w-0 flex-1">
            <span className="mb-1.5 block text-xs font-bold text-slate-700">
              <UploadCloud className="mr-1 inline h-3.5 w-3.5 text-[#059669]" />
              Business logo
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={onLogoUpload}
              disabled={logoUploading}
              className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-xs file:font-bold file:text-emerald-800 hover:file:bg-emerald-100 disabled:opacity-50"
            />
            <span className="mt-1 block text-[11px] text-slate-500">
              JPG, PNG or WebP · maximum 2 MB · saved to your business profile.
            </span>
          </label>
          {logoUploading && (
            <LoaderCircle className="h-5 w-5 animate-spin text-[#059669]" />
          )}
        </div>
        <TextField
          label="Business name"
          name="businessName"
          value={profile.businessName}
          onChange={onChange}
          required
        />
        <TextField label="Business email" name="email" type="email" value={profile.email} onChange={onChange} />
        <TextField label="Website" name="website" value={profile.website} onChange={onChange} />
        <TextField label="Primary mobile" name="phonePrimary" value={profile.phonePrimary} onChange={onChange} />
        <TextField label="Alternate mobile" name="phoneSecondary" value={profile.phoneSecondary} onChange={onChange} />
        <TextField
          label="GST number"
          name="gstNo"
          value={profile.gstNo}
          onChange={onChange}
          maxLength={15}
          pattern={GSTIN_PATTERN}
          title="Enter a valid 15-character GSTIN, or leave blank"
          autoCapitalize="characters"
        />
        <TextField label="TIN number" name="tinNo" value={profile.tinNo} onChange={onChange} />
        <TextField label="CST number" name="cstNo" value={profile.cstNo} onChange={onChange} />
        <TextField label="Bank account number" name="bankAccountNo" value={profile.bankAccountNo} onChange={onChange} />
        <TextField label="Bank name" name="bankName" value={profile.bankName} onChange={onChange} />
        <TextField label="Bank branch" name="bankBranch" value={profile.bankBranch} onChange={onChange} />
        <TextField label="IFSC code" name="bankIfsc" value={profile.bankIfsc} onChange={onChange} />
        <TextField label="Default quotation validity (days)" name="validityDays" type="number" min="1" step="1" value={profile.validityDays} onChange={onChange} />
        <TextField label="CGST (%)" name="cgstRate" type="number" min="0" step="0.01" value={profile.cgstRate} onChange={onChange} />
        <TextField label="SGST (%)" name="sgstRate" type="number" min="0" step="0.01" value={profile.sgstRate} onChange={onChange} />
        <label className="block sm:col-span-2 lg:col-span-3">
          <span className="mb-1.5 block text-xs font-bold text-slate-600">Business address</span>
          <textarea
            name="address"
            value={profile.address ?? ""}
            onChange={onChange}
            rows={2}
            maxLength={1000}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-[#08C98B] focus:ring-4 focus:ring-emerald-500/10"
          />
        </label>
        <label className="block sm:col-span-2 lg:col-span-3">
          <span className="mb-1.5 block text-xs font-bold text-slate-600">Quotation terms and conditions</span>
          <textarea
            name="termsAndConditions"
            value={profile.termsAndConditions ?? ""}
            onChange={onChange}
            rows={5}
            maxLength={5000}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-[#08C98B] focus:ring-4 focus:ring-emerald-500/10"
          />
        </label>
      </div>
    </details>
  );
}

function PrintBusinessHeader({ profile, documentTitle, number, date }) {
  return (
    <div className="grid grid-cols-[150px_1fr] border border-black text-[10px] text-black">
      <div className="flex items-center justify-center border-r border-black p-3">
        <img
          src={profile?.logoUrl ? getBackendAssetUrl(profile.logoUrl) : "/icon.jpeg"}
          alt={`${profile?.businessName || "Business"} logo`}
          className="max-h-20 max-w-full object-contain"
        />
      </div>
      <div>
        <div className="border-b border-black text-center text-sm font-bold uppercase">{documentTitle}</div>
        <div className="grid grid-cols-[1fr_1fr]">
          <div className="border-r border-black p-2">
            <p className="text-sm font-bold uppercase">{profile?.businessName || "Business name"}</p>
            <p className="mt-1 whitespace-pre-line">{profile?.address || "Business address"}</p>
            <p className="mt-1">{[profile?.phonePrimary, profile?.phoneSecondary].filter(Boolean).join(" / ")}</p>
            <p>{profile?.website}</p>
            <p>{profile?.email}</p>
          </div>
          <div className="divide-y divide-black">
            <p className="grid grid-cols-[90px_1fr] px-2 py-1"><strong>Reference</strong><span>{number || "—"}</span></p>
            <p className="grid grid-cols-[90px_1fr] px-2 py-1"><strong>Date</strong><span>{formatDate(date)}</span></p>
            <p className="grid grid-cols-[90px_1fr] px-2 py-1"><strong>GST No</strong><span>{profile?.gstNo || "—"}</span></p>
            <p className="grid grid-cols-[90px_1fr] px-2 py-1"><strong>TIN No</strong><span>{profile?.tinNo || "—"}</span></p>
            <p className="grid grid-cols-[90px_1fr] px-2 py-1"><strong>CST No</strong><span>{profile?.cstNo || "—"}</span></p>
          </div>
        </div>
      </div>
    </div>
  );
}

function ReceiptPrint({ receipt, preview = false }) {
  const profile = receipt.profileSnapshot || {};
  return (
    <article
      className={`document-print mx-auto ${
        preview ? "block border border-slate-300 shadow-sm" : "hidden print:block"
      } max-w-[190mm] bg-white p-5 text-black`}
    >
      <PrintBusinessHeader
        profile={profile}
        documentTitle="Payment Receipt"
        number={receipt.receiptNumber}
        date={receipt.receiptDate}
      />
      <div className="mt-8 border border-black p-5 text-sm">
        <h2 className="text-center text-xl font-bold uppercase">Payment Receipt</h2>
        <div className="mt-8 space-y-4">
          <p>Received with thanks from <strong>{receipt.customerName}</strong></p>
          {receipt.customerAddress && <p>Address: {receipt.customerAddress}</p>}
          <p>
            the sum of <strong>{formatMoney(receipt.amount)}</strong>
            {receipt.amountInWords && <> ({receipt.amountInWords})</>}
          </p>
          <p>by <strong>{receipt.paymentMethod}</strong>
            {receipt.transactionReference && <> — Reference: {receipt.transactionReference}</>}
          </p>
          {receipt.quoteNumber && <p>Against quotation: <strong>{receipt.quoteNumber}</strong></p>}
          {receipt.remarks && <p>Remarks: {receipt.remarks}</p>}
        </div>
        <div className="mt-20 flex justify-between text-xs">
          <span>Customer acknowledgement</span>
          <span className="w-56 border-t border-black pt-2 text-center">Authorised Signature</span>
        </div>
      </div>
      <p className="mt-2 text-center text-[10px]">This is a computer generated receipt.</p>
    </article>
  );
}

export default function BusinessDocuments({ startInCreate = false }) {
  const location = useLocation();
  const isReceipt = location.pathname.endsWith("/receipts");
  const isNewQuotation = location.pathname === "/admin/quote";
  const isPreviousQuotations = location.pathname === "/admin/marketing/quotations";
  const documentType = isReceipt ? "receipt" : "quotation";
  const [creationState, setCreationState] = useState(() => ({
    path: location.pathname,
    creating: startInCreate,
  }));
  const creating =
    creationState.path === location.pathname
      ? creationState.creating
      : startInCreate;
  const setCreating = (value) =>
    setCreationState({ path: location.pathname, creating: value });
  const [profile, setProfile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loadedDocumentType, setLoadedDocumentType] = useState(null);
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const [quotationImageUploading, setQuotationImageUploading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [periodFilter, setPeriodFilter] = useState("All");
  const [viewMode, setViewMode] = useState("table");
  const [printDocument, setPrintDocument] = useState(null);
  const [previewDocument, setPreviewDocument] = useState(null);
  const [editingQuotationId, setEditingQuotationId] = useState(null);
  const [quotationForm, setQuotationForm] = useState(initialQuotation(null));
  const [receiptForm, setReceiptForm] = useState(initialReceipt());
  const [customerLookup, setCustomerLookup] = useState({
    mobile: "",
    status: "idle",
    message: "",
  });
  const autoFilledCustomerRef = useRef(null);

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const documentPath = isReceipt
        ? "/api/admin/receipts"
        : isNewQuotation
          ? "/api/admin/saved-quotations"
          : "/api/admin/quotations";
      const [profileResponse, documentResponse, quoteResponse] = await Promise.all([
        api.get("/api/admin/document-profile"),
        api.get(documentPath),
        isReceipt
          ? api.get("/api/admin/quotations")
          : Promise.resolve({ data: { quotations: [] } }),
      ]);
      if (!profileResponse.data?.profile || !Array.isArray(
        isReceipt ? documentResponse.data?.receipts : documentResponse.data?.quotations,
      ) || !Array.isArray(quoteResponse.data?.quotations)) {
        throw new Error("The business documents response was invalid.");
      }
      const loadedProfile = {
        ...profileResponse.data.profile,
        gstNo: normalizeGstin(profileResponse.data.profile.gstNo || ""),
      };
      setProfile(loadedProfile);
      setDocuments(
        isReceipt
          ? documentResponse.data.receipts
          : documentResponse.data.quotations,
      );
      setLoadedDocumentType(documentType);
      setQuotations(quoteResponse.data.quotations);
      setQuotationForm(initialQuotation(loadedProfile));
    } catch (requestError) {
      setError(requestError.message || "Could not load business documents.");
      setLoadedDocumentType(documentType);
    } finally {
      setLoading(false);
    }
  }, [documentType, isNewQuotation, isReceipt]);

  useEffect(() => {
    void Promise.resolve().then(loadDocuments);
  }, [loadDocuments]);

  useEffect(() => {
    const mobile = quotationForm.customerMobile.trim();
    if (isReceipt || !/^\d{10}$/.test(mobile)) return undefined;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setCustomerLookup({ mobile, status: "loading", message: "" });
      try {
        const { data } = await api.get(
          `/api/admin/customers?search=${encodeURIComponent(mobile)}`,
        );
        if (!Array.isArray(data?.customers)) {
          throw new Error("The customer lookup response was invalid.");
        }
        const customer = data.customers.find(
          (item) => item.mobileNumber === mobile,
        );
        if (cancelled) return;

        if (!customer) {
          autoFilledCustomerRef.current = null;
          setCustomerLookup({
            mobile,
            status: "not-found",
            message: "No saved customer found. Enter the customer details manually.",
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
        const autoFilledDetails = {
          mobile,
          customerName: customer.customerName || "",
          customerAddress: address,
          customerEmail: customer.email || "",
        };
        autoFilledCustomerRef.current = autoFilledDetails;
        setQuotationForm((current) =>
          current.customerMobile.trim() === mobile
            ? {
                ...current,
                customerName: autoFilledDetails.customerName,
                customerAddress: autoFilledDetails.customerAddress,
                customerEmail: autoFilledDetails.customerEmail,
              }
            : current,
        );
        setCustomerLookup({
          mobile,
          status: "found",
          message: "Saved customer found. Details were filled from Customer Records.",
        });
      } catch (requestError) {
        if (cancelled) return;
        setCustomerLookup({
          mobile,
          status: "error",
          message: requestError.message || "Could not look up this customer.",
        });
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isReceipt, quotationForm.customerMobile]);

  useEffect(() => {
    if (!printDocument) return undefined;
    const timer = window.setTimeout(() => window.print(), 150);
    const finishPrint = () => setPrintDocument(null);
    window.addEventListener("afterprint", finishPrint);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("afterprint", finishPrint);
    };
  }, [printDocument]);

  const currentMonthPrefix = useMemo(() => new Date().toISOString().slice(0, 7), []);

  const filteredDocuments = useMemo(() => {
    const query = search.trim().toLowerCase();
    return documents.filter((document) => {
      const docDate = String(isReceipt ? document.receiptDate : document.issueDate || "");
      const matchesPeriod =
        periodFilter === "All" ||
        (periodFilter === "ThisMonth" && docDate.startsWith(currentMonthPrefix));
      const matchesQuery =
        !query ||
        [
          document.quoteNumber,
          document.receiptNumber,
          document.customerName,
          document.customerMobile,
          document.customerEmail,
          document.paymentMethod,
        ].some((value) => String(value || "").toLowerCase().includes(query));
      return matchesPeriod && matchesQuery;
    });
  }, [currentMonthPrefix, documents, isReceipt, periodFilter, search]);

  const totalValue = useMemo(
    () =>
      documents.reduce(
        (sum, document) => sum + (Number(isReceipt ? document.amount : document.totalAmount) || 0),
        0,
      ),
    [documents, isReceipt],
  );

  const thisMonthCount = useMemo(
    () =>
      documents.filter((document) =>
        String(isReceipt ? document.receiptDate : document.issueDate || "").startsWith(
          currentMonthPrefix,
        ),
      ).length,
    [currentMonthPrefix, documents, isReceipt],
  );

  const hasFilters = Boolean(search.trim() || periodFilter !== "All");

  const resetFilters = () => {
    setSearch("");
    setPeriodFilter("All");
  };

  const quotationTotals = useMemo(
    () => getQuotationTotals(quotationForm),
    [quotationForm],
  );

  const livePreviewQuotation = useMemo(() => {
    const editedDoc = editingQuotationId
      ? documents.find((item) => item.id === editingQuotationId)
      : null;
    return {
      quoteNumber: editedDoc?.quoteNumber || "DRAFT (Preview)",
      issueDate: quotationForm.issueDate || today(),
      validDays: Number(quotationForm.validDays) || 15,
      customerName: quotationForm.customerName || "Customer Name",
      customerAddress: quotationForm.customerAddress || "",
      customerMobile: quotationForm.customerMobile || "",
      customerEmail: quotationForm.customerEmail || "",
      customerGstNo: quotationForm.customerGstNo || "",
      technicianCharges: quotationTotals.technicianCharges,
      subtotal: quotationTotals.subtotal,
      cgstRate: Number(quotationForm.cgstRate) || 0,
      cgstAmount: quotationTotals.cgst,
      sgstRate: Number(quotationForm.sgstRate) || 0,
      sgstAmount: quotationTotals.sgst,
      roundOff: quotationTotals.roundOff,
      totalAmount: quotationTotals.total,
      amountInWords: "Generated automatically on save",
      quotationImageUrls: quotationForm.quotationImageUrls || [],
      quotationImageUrl: quotationForm.quotationImageUrls?.[0] || "",
      profileSnapshot: profile || {},
      items: quotationForm.items.map((item, index) => ({
        systemType: item.systemType || `System Item ${index + 1}`,
        widthCm: Number(item.widthCm) || 0,
        heightCm: Number(item.heightCm) || 0,
        widthFt: quotationTotals.items[index]?.widthFt || 0,
        heightFt: quotationTotals.items[index]?.heightFt || 0,
        squareFeet: quotationTotals.items[index]?.squareFeet || 0,
        quantity: Number(item.quantity) || 0,
        totalSquareFeet: quotationTotals.items[index]?.totalSquareFeet || 0,
        rate: Number(item.rate) || 0,
        amount: quotationTotals.items[index]?.amount || 0,
        remark: item.remark || "",
      })),
    };
  }, [documents, editingQuotationId, profile, quotationForm, quotationTotals]);

  const livePreviewReceipt = useMemo(() => {
    const linkedQuote = receiptForm.quotationId
      ? quotations.find((item) => String(item.id) === String(receiptForm.quotationId))
      : null;
    return {
      receiptNumber: "DRAFT (Preview)",
      receiptDate: receiptForm.receiptDate || today(),
      customerName: receiptForm.customerName || "Customer Name",
      customerAddress: receiptForm.customerAddress || "",
      customerMobile: receiptForm.customerMobile || "",
      customerEmail: receiptForm.customerEmail || "",
      amount: Number(receiptForm.amount) || 0,
      amountInWords: receiptForm.amount ? "Calculated on save" : "",
      paymentMethod: receiptForm.paymentMethod || "Cash",
      transactionReference: receiptForm.transactionReference || "",
      quoteNumber: linkedQuote?.quoteNumber || "",
      remarks: receiptForm.remarks || "",
      profileSnapshot: profile || {},
    };
  }, [profile, quotations, receiptForm]);

  const handleProfileChange = (event) => {
    const { name } = event.target;
    const value = name === "gstNo"
      ? normalizeGstin(event.target.value)
      : event.target.value;
    setProfile((current) => ({
      ...current,
      [name]: ["validityDays", "cgstRate", "sgstRate"].includes(name)
        ? Number(value)
        : value,
    }));
  };

  const handleEditQuotation = (quotation) => {
    setError("");
    setEditingQuotationId(quotation.id);
    setQuotationForm({
      issueDate: quotation.issueDate,
      validDays: String(quotation.validDays),
      customerName: quotation.customerName || "",
      customerAddress: quotation.customerAddress || "",
      customerMobile: quotation.customerMobile || "",
      customerEmail: quotation.customerEmail || "",
      customerGstNo: normalizeGstin(quotation.customerGstNo || ""),
      technicianCharges: String(quotation.technicianCharges ?? 0),
      cgstRate: String(quotation.cgstRate ?? 0),
      sgstRate: String(quotation.sgstRate ?? 0),
      quotationImageUrls: quotation.quotationImageUrls?.length
        ? quotation.quotationImageUrls
        : quotation.quotationImageUrl
          ? [quotation.quotationImageUrl]
          : [],
      items: quotation.items?.length
        ? quotation.items.map((item) => ({
            systemType: item.systemType || "",
            widthCm: String(item.widthCm ?? ""),
            heightCm: String(item.heightCm ?? ""),
            quantity: String(item.quantity ?? "1"),
            rate: String(item.rate ?? ""),
            remark: item.remark || "",
          }))
        : [emptyItem()],
    });
    autoFilledCustomerRef.current = null;
    setCustomerLookup({ mobile: "", status: "idle", message: "" });
    setCreating(true);
  };

  const handleLogoUpload = async (event) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG, or WebP logo image.");
      toast.error("Choose a JPG, PNG, or WebP logo image.");
      input.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("The business logo must be 2 MB or smaller.");
      toast.error("The business logo must be 2 MB or smaller.");
      input.value = "";
      return;
    }

    setLogoUploading(true);
    setError("");
    try {
      const upload = new FormData();
      upload.append("image", file);
      const { data } = await api.post("/api/admin/document-profile/logo", upload);
      if (typeof data?.url !== "string" || !data.url) {
        throw new Error("The logo upload response was invalid.");
      }
      setProfile((current) => ({ ...current, logoUrl: data.url }));
      toast.success("Business logo uploaded and saved.");
    } catch (requestError) {
      setError(requestError.message || "Could not upload business logo.");
      toast.error(requestError.message || "Could not upload business logo.");
    } finally {
      setLogoUploading(false);
      input.value = "";
    }
  };

  const handleQuotationImageUpload = async (event) => {
    const input = event.currentTarget;
    const files = Array.from(input.files || []);
    input.value = "";
    if (files.length === 0) return;

    const currentCount = quotationForm.quotationImageUrls?.length || 0;
    if (currentCount + files.length > 5) {
      const message = `A quotation can have up to 5 images. You can add ${5 - currentCount} more.`;
      setError(message);
      toast.error(message);
      return;
    }
    const invalidType = files.some(
      (file) => !["image/jpeg", "image/png", "image/webp"].includes(file.type),
    );
    if (invalidType) {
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

    setQuotationImageUploading(true);
    setError("");
    try {
      const upload = new FormData();
      files.forEach((file) => upload.append("images", file));
      const { data } = await api.post(
        "/api/admin/saved-quotations/upload-images",
        upload,
      );
      if (
        !Array.isArray(data?.urls) ||
        data.urls.length !== files.length ||
        data.urls.some((url) => typeof url !== "string" || !url)
      ) {
        throw new Error("The quotation images upload response was invalid.");
      }
      setQuotationForm((current) => ({
        ...current,
        quotationImageUrls: [...(current.quotationImageUrls || []), ...data.urls],
      }));
      toast.success(`${data.urls.length} quotation image${data.urls.length === 1 ? "" : "s"} uploaded.`);
    } catch (requestError) {
      setError(requestError.message || "Could not upload quotation images.");
      toast.error(requestError.message || "Could not upload quotation images.");
    } finally {
      setQuotationImageUploading(false);
    }
  };

  const saveProfile = async () => {
    const { data } = await api.put("/api/admin/document-profile", profile);
    setProfile(data.profile);
    return data.profile;
  };

  const handleQuotationChange = (event) => {
    const { name } = event.target;
    const value = name === "customerGstNo"
      ? normalizeGstin(event.target.value)
      : event.target.value;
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
        }));
        return;
      }
    }
    setQuotationForm((current) => ({ ...current, [name]: value }));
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

  const handleReceiptChange = (event) => {
    const { name, value } = event.target;
    setReceiptForm((current) => ({ ...current, [name]: value }));
  };

  const handleQuotationSelect = (event) => {
    const quotationId = event.target.value;
    const quotation = quotations.find((item) => String(item.id) === quotationId);
    if (!quotation) {
      setReceiptForm((current) => ({ ...current, quotationId: "" }));
      return;
    }
    setReceiptForm((current) => ({
      ...current,
      quotationId,
      customerName: quotation.customerName,
      customerAddress: quotation.customerAddress,
      customerMobile: quotation.customerMobile,
      customerEmail: quotation.customerEmail,
      amount: String(quotation.totalAmount),
    }));
  };

  const handleQuotationSubmit = async (event) => {
    event.preventDefault();
    if (logoUploading || quotationImageUploading) return;
    setSaving(true);
    setError("");
    try {
      await saveProfile();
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
      const requestPath = editingQuotationId
        ? `/api/admin/quotations/${editingQuotationId}`
        : isNewQuotation
          ? "/api/admin/saved-quotations"
          : "/api/admin/quotations";
      const { data } = editingQuotationId
        ? await api.put(requestPath, payload)
        : await api.post(requestPath, payload);
      setDocuments((current) =>
        editingQuotationId
          ? current.map((item) =>
              item.id === editingQuotationId ? data.quotation : item,
            )
          : [data.quotation, ...current],
      );
      setQuotations((current) =>
        editingQuotationId
          ? current.map((item) =>
              item.id === editingQuotationId ? data.quotation : item,
            )
          : [data.quotation, ...current],
      );
      setQuotationForm(initialQuotation(profile));
      setEditingQuotationId(null);
      setCreating(false);
      toast.success(
        `Quotation ${data.quotation.quoteNumber} ${editingQuotationId ? "updated" : "saved"}.`,
      );
    } catch (requestError) {
      setError(requestError.message || "Could not save quotation.");
      toast.error(requestError.message || "Could not save quotation.");
    } finally {
      setSaving(false);
    }
  };

  const handleReceiptSubmit = async (event) => {
    event.preventDefault();
    if (logoUploading) return;
    setSaving(true);
    setError("");
    try {
      await saveProfile();
      const payload = {
        ...receiptForm,
        quotationId: receiptForm.quotationId
          ? Number(receiptForm.quotationId)
          : null,
        amount: Number(receiptForm.amount),
      };
      const { data } = await api.post("/api/admin/receipts", payload);
      setDocuments((current) => [data.receipt, ...current]);
      setReceiptForm(initialReceipt());
      setCreating(false);
      toast.success(`Receipt ${data.receipt.receiptNumber} saved.`);
    } catch (requestError) {
      setError(requestError.message || "Could not save receipt.");
      toast.error(requestError.message || "Could not save receipt.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (document) => {
    const label = isReceipt ? document.receiptNumber : document.quoteNumber;
    if (!window.confirm(`Delete ${label}? This action cannot be undone.`)) return;
    try {
      const documentPath = isReceipt
        ? "receipts"
        : isNewQuotation
          ? "saved-quotations"
          : "quotations";
      await api.delete(`/api/admin/${documentPath}/${document.id}`);
      setDocuments((current) => current.filter((item) => item.id !== document.id));
      if (!isReceipt) {
        setQuotations((current) => current.filter((item) => item.id !== document.id));
      }
      toast.success(`${isReceipt ? "Receipt" : "Quotation"} deleted.`);
    } catch (requestError) {
      setError(requestError.message || "Could not delete document.");
      toast.error(requestError.message || "Could not delete document.");
    }
  };

  const openCreateView = () => {
    setError("");
    setEditingQuotationId(null);
    setQuotationForm(initialQuotation(profile));
    setReceiptForm(initialReceipt());
    setCreating(true);
  };

  const closeCreateView = () => {
    setEditingQuotationId(null);
    setCreating(false);
  };

  const summaryCards = [
    {
      label: isReceipt ? "Total Receipts" : "Total Quotations",
      value: documents.length.toLocaleString(),
      subtitle: `${filteredDocuments.length} matching current view`,
      badge: "Records",
      icon: isReceipt ? Receipt : FileText,
      cardBg: "from-[#081A59] via-[#102E7A] to-[#1D4ED8] border-[#38B6FF]/30 shadow-blue-950/20",
      glowClass: "bg-[#38B6FF]/35",
      dotClass: "bg-[#38B6FF]",
      onClick: () => setPeriodFilter("All"),
      selected: periodFilter === "All",
    },
    {
      label: "Combined Value",
      value: formatMoney(totalValue),
      subtitle: isReceipt ? "Total collected amount" : "Total quoted value",
      badge: "Total",
      icon: IndianRupee,
      cardBg: "from-[#064E3B] via-[#047857] to-[#08C98B] border-emerald-300/30 shadow-emerald-950/20",
      glowClass: "bg-emerald-200/30",
      dotClass: "bg-[#6EE7B7]",
      onClick: () => setPeriodFilter("All"),
      selected: false,
    },
    {
      label: "This Month",
      value: thisMonthCount.toLocaleString(),
      subtitle: "Issued in current month",
      badge: "Recent",
      icon: CalendarDays,
      cardBg: "from-[#78350F] via-[#B45309] to-[#F59E0B] border-amber-300/30 shadow-amber-950/20",
      glowClass: "bg-amber-200/30",
      dotClass: "bg-amber-200",
      onClick: () => setPeriodFilter("ThisMonth"),
      selected: periodFilter === "ThisMonth",
    },
  ];

  const pageHeading = isReceipt
    ? creating
      ? "New Payment Receipt"
      : "Payment Receipts"
    : creating && editingQuotationId
      ? "Edit Quotation"
      : creating
        ? isPreviousQuotations
          ? "Quotation PDF Preview"
          : "New Quotation"
        : isPreviousQuotations
          ? "Quotation PDF Preview"
          : "Quotations";

  if (loading || loadedDocumentType !== documentType) {
    return (
      <div
        role="status"
        className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-white text-sm font-semibold text-slate-500 shadow-sm"
      >
        <LoaderCircle className="h-7 w-7 animate-spin text-[#08C98B]" />
        <span>Loading business documents...</span>
      </div>
    );
  }

  if (!profile) {
    return (
      <section
        role="alert"
        className="flex flex-col items-center rounded-2xl border border-rose-100 bg-white px-6 py-16 text-center shadow-sm"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h2 className="mt-4 text-base font-bold text-slate-800">
          Could not load business document profile
        </h2>
        <p className="mt-1 max-w-md text-sm text-slate-500">
          {error || "Business document profile could not be loaded."}
        </p>
        <button
          type="button"
          onClick={() => void loadDocuments()}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#081A59] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#102E7A]"
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      </section>
    );
  }

  return (
    <>
      <style>{`
        @page { size: A4; margin: 10mm; }
        @media print {
          body * { visibility: hidden !important; }
          .document-print, .document-print *, .quotation-print, .quotation-print * { visibility: visible !important; }
          .document-print, .quotation-print { display: block !important; position: absolute; inset: 0; width: 100%; max-width: none !important; margin: 0 !important; padding: 0 !important; }
        }
      `}</style>

      <div className="space-y-6 pb-6 print:hidden">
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
                Marketing · Business Documents
              </span>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                {pageHeading}
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm text-blue-100/80">
                {isReceipt
                  ? "Record payments, link them to quotations, and print Ozone Enterprises customer receipts."
                  : isPreviousQuotations
                    ? "Review saved quotations, preview the document, and print customer copies."
                    : "Prepare, manage, and print itemised customer quotations with dimensions, GST, charges, and terms."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {creating ? (
                <button
                  type="button"
                  onClick={closeCreateView}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to List</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => void loadDocuments()}
                    disabled={loading}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:opacity-60"
                  >
                    <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                    <span>Refresh</span>
                  </button>
                  <button
                    type="button"
                    onClick={openCreateView}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] shadow-lg shadow-emerald-950/25 transition hover:-translate-y-0.5 hover:bg-[#34D399]"
                  >
                    <Plus className="h-4 w-4" strokeWidth={2.5} />
                    <span>
                      {isPreviousQuotations
                        ? "New Quotation"
                        : `Create ${isReceipt ? "Receipt" : "Quotation"}`}
                    </span>
                  </button>
                </>
              )}
            </div>
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm font-medium text-rose-700"
          >
            <ShieldAlert className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {creating ? (
          <div className="grid items-start gap-6 xl:grid-cols-12">
            {/* Left Side: Form */}
            <form
              onSubmit={isReceipt ? handleReceiptSubmit : handleQuotationSubmit}
              className="space-y-5 xl:col-span-6"
            >
              {!startInCreate && (
                <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:p-6">
                  <div className="mb-4 flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-[#059669] ring-1 ring-emerald-200/70">
                      <Building2 className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="text-base font-extrabold text-[#081A59]">
                        Business Information
                      </h2>
                      <p className="text-xs text-slate-500">
                        Header logo, GST/tax IDs, bank details &amp; terms
                      </p>
                    </div>
                  </div>
                  <BusinessProfileFields
                    profile={profile}
                    onChange={handleProfileChange}
                    onLogoUpload={handleLogoUpload}
                    logoUploading={logoUploading}
                  />
                </section>
              )}

              {isReceipt ? (
                <section className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:p-6">
                  <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-[#059669] ring-1 ring-emerald-200/70">
                      <Receipt className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="text-base font-extrabold text-[#081A59]">
                        Receipt Details
                      </h2>
                      <p className="text-xs text-slate-500">
                        Live preview updates on the right as you type
                      </p>
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <TextField label="Receipt date" name="receiptDate" type="date" value={receiptForm.receiptDate} onChange={handleReceiptChange} required />
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-bold text-slate-600">Link quotation (optional)</span>
                      <div className="relative">
                        <select
                          name="quotationId"
                          value={receiptForm.quotationId}
                          onChange={handleQuotationSelect}
                          className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-3.5 pr-9 text-sm text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                        >
                          <option value="">No linked quotation</option>
                          {quotations.map((quotation) => (
                            <option key={quotation.id} value={quotation.id}>
                              {quotation.quoteNumber} · {quotation.customerName} · {formatMoney(quotation.totalAmount)}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      </div>
                    </label>
                    <TextField label="Amount received (₹)" name="amount" type="number" min="0.01" step="0.01" value={receiptForm.amount} onChange={handleReceiptChange} required />
                    <TextField label="Customer name" name="customerName" value={receiptForm.customerName} onChange={handleReceiptChange} required maxLength={150} />
                    <TextField label="Mobile number" name="customerMobile" value={receiptForm.customerMobile} onChange={handleReceiptChange} maxLength={32} />
                    <TextField label="Email address" name="customerEmail" type="email" value={receiptForm.customerEmail} onChange={handleReceiptChange} maxLength={254} />
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-bold text-slate-600">Payment method</span>
                      <div className="relative">
                        <select
                          name="paymentMethod"
                          value={receiptForm.paymentMethod}
                          onChange={handleReceiptChange}
                          className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-3.5 pr-9 text-sm text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                        >
                          {["Cash", "UPI", "Bank Transfer", "Card", "Cheque", "Other"].map((method) => (
                            <option key={method} value={method}>{method}</option>
                          ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      </div>
                    </label>
                    <TextField label="Transaction / cheque reference" name="transactionReference" value={receiptForm.transactionReference} onChange={handleReceiptChange} maxLength={150} />
                    <label className="block sm:col-span-2">
                      <span className="mb-1.5 block text-xs font-bold text-slate-600">Customer address</span>
                      <textarea name="customerAddress" value={receiptForm.customerAddress} onChange={handleReceiptChange} rows={2} maxLength={1000} className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10" />
                    </label>
                    <label className="block sm:col-span-2">
                      <span className="mb-1.5 block text-xs font-bold text-slate-600">Remarks</span>
                      <textarea name="remarks" value={receiptForm.remarks} onChange={handleReceiptChange} rows={2} maxLength={1000} className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10" />
                    </label>
                  </div>
                  <p className="rounded-xl border border-emerald-200/80 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
                    Amount in words: {receiptForm.amount ? formatMoney(receiptForm.amount) : "₹0.00"} — generated on save.
                  </p>
                </section>
              ) : (
                <>
                  <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:p-6">
                    <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-[#059669] ring-1 ring-emerald-200/70">
                        <UserRound className="h-4 w-4" />
                      </span>
                      <div>
                        <h2 className="text-base font-extrabold text-[#081A59]">
                          Consignee / Customer
                        </h2>
                        <p className="text-xs text-slate-500">
                          Customer details reflect live on the quotation preview
                        </p>
                      </div>
                    </div>
                    <div className="grid gap-3.5 sm:grid-cols-2">
                      <TextField label="Quotation date" name="issueDate" type="date" value={quotationForm.issueDate} onChange={handleQuotationChange} required />
                      <TextField label="Valid for (days)" name="validDays" type="number" min="1" step="1" value={quotationForm.validDays} onChange={handleQuotationChange} required />
                      <TextField label="Customer name" name="customerName" value={quotationForm.customerName} onChange={handleQuotationChange} required maxLength={150} placeholder="Customer full name" />
                      <TextField label="Mobile number" name="customerMobile" value={quotationForm.customerMobile} onChange={handleQuotationChange} maxLength={32} placeholder="10-digit mobile" />
                      <TextField label="Email address" name="customerEmail" type="email" value={quotationForm.customerEmail} onChange={handleQuotationChange} maxLength={254} placeholder="customer@example.com" />
                      <TextField
                        label="Customer GST number"
                        name="customerGstNo"
                        value={quotationForm.customerGstNo}
                        onChange={handleQuotationChange}
                        maxLength={15}
                        pattern={GSTIN_PATTERN}
                        title="Enter a valid 15-character GSTIN, or leave blank"
                        autoCapitalize="characters"
                        placeholder="Optional GSTIN"
                      />
                      {customerLookup.mobile === quotationForm.customerMobile.trim() &&
                        customerLookup.status !== "idle" && (
                          <p
                            aria-live="polite"
                            className={`text-xs font-semibold sm:col-span-2 ${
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
                        )}
                      <label className="block sm:col-span-2">
                        <span className="mb-1.5 block text-xs font-bold text-slate-600">Customer address</span>
                        <textarea name="customerAddress" value={quotationForm.customerAddress} onChange={handleQuotationChange} rows={2} maxLength={1000} placeholder="Full customer address" className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10" />
                      </label>
                    </div>
                  </section>

                  <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:p-6">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-[#081A59] ring-1 ring-indigo-200/70">
                          <FileText className="h-4 w-4" />
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-base font-extrabold text-[#081A59]">
                              Quotation Line Items
                            </h2>
                            <span className="rounded-full bg-[#081A59]/10 px-2 py-0.5 text-[11px] font-bold text-[#081A59] tabular-nums">
                              {quotationForm.items.length}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            Feet, area, and line amounts calculate live as you type.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={addItem}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#08C98B] px-3.5 py-2 text-xs font-bold text-[#04241C] shadow-xs transition hover:bg-[#34D399]"
                      >
                        <Plus className="h-3.5 w-3.5" strokeWidth={2.5} /> Add Item
                      </button>
                    </div>

                    <div className="space-y-3.5">
                      {quotationForm.items.map((item, index) => {
                        const lineTotals = quotationTotals.items[index];
                        return (
                          <div
                            key={index}
                            className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5 transition hover:border-slate-300/80"
                          >
                            <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-200/70 pb-2.5">
                              <div className="flex items-center gap-2">
                                <span className="rounded-lg bg-[#081A59] px-2 py-0.5 text-[11px] font-black text-white">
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
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Remove
                              </button>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                              <TextField
                                label="System type"
                                name="systemType"
                                value={item.systemType}
                                onChange={(event) => handleItemChange(index, event)}
                                required
                                maxLength={255}
                                placeholder="e.g., Pleated Mosquito Door"
                                wide
                              />
                              <TextField
                                label="Width (cm)"
                                name="widthCm"
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={item.widthCm}
                                onChange={(event) => handleItemChange(index, event)}
                                required
                              />
                              <TextField
                                label="Height (cm)"
                                name="heightCm"
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={item.heightCm}
                                onChange={(event) => handleItemChange(index, event)}
                                required
                              />
                              <TextField
                                label="Quantity"
                                name="quantity"
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={item.quantity}
                                onChange={(event) => handleItemChange(index, event)}
                                required
                              />
                              <TextField
                                label="Rate / sq.ft (₹)"
                                name="rate"
                                type="number"
                                min="0"
                                step="0.01"
                                value={item.rate}
                                onChange={(event) => handleItemChange(index, event)}
                                required
                              />
                              <TextField
                                label="Remark / room"
                                name="remark"
                                value={item.remark}
                                onChange={(event) => handleItemChange(index, event)}
                                maxLength={500}
                                placeholder="Optional installation note"
                                wide
                              />
                            </div>

                            <div className="mt-3 grid grid-cols-2 gap-2.5 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 sm:grid-cols-5">
                              <CalculatedField
                                label="Width (ft)"
                                value={lineTotals.widthFt?.toFixed(2) ?? "—"}
                              />
                              <CalculatedField
                                label="Height (ft)"
                                value={lineTotals.heightFt?.toFixed(2) ?? "—"}
                              />
                              <CalculatedField
                                label="Sq.ft"
                                value={lineTotals.squareFeet?.toFixed(2) ?? "—"}
                              />
                              <CalculatedField
                                label="Total sq.ft"
                                value={lineTotals.totalSquareFeet?.toFixed(2) ?? "—"}
                              />
                              <CalculatedField
                                label="Amount"
                                value={formatMoney(lineTotals.amount)}
                                highlight
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:p-6">
                    <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-200/70">
                        <Percent className="h-4 w-4" />
                      </span>
                      <div>
                        <h2 className="text-base font-extrabold text-[#081A59]">
                          Charges &amp; GST
                        </h2>
                        <p className="text-xs text-slate-500">
                          Additional charges and tax rates applied to the quotation
                        </p>
                      </div>
                    </div>
                    <div className="grid gap-3.5 sm:grid-cols-3">
                      <TextField label="Technician charges (₹)" name="technicianCharges" type="number" min="0" step="0.01" value={quotationForm.technicianCharges} onChange={handleQuotationChange} />
                      <TextField label="CGST (%)" name="cgstRate" type="number" min="0" step="0.01" value={quotationForm.cgstRate} onChange={handleQuotationChange} />
                      <TextField label="SGST (%)" name="sgstRate" type="number" min="0" step="0.01" value={quotationForm.sgstRate} onChange={handleQuotationChange} />
                    </div>
                  </section>

                  <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:p-6">
                    <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-[#059669] ring-1 ring-emerald-200/70">
                        <ImagePlus className="h-4 w-4" />
                      </span>
                      <div>
                        <h2 className="text-base font-extrabold text-[#081A59]">
                          Quotation Images
                        </h2>
                        <p className="text-xs text-slate-500">
                          Add up to 5 images to the quotation · JPG, PNG, or WebP · max 5 MB each
                        </p>
                      </div>
                    </div>

                    <p className="mb-3 text-xs font-semibold text-slate-500">
                      {quotationForm.quotationImageUrls.length} of 5 images attached
                    </p>
                    {quotationForm.quotationImageUrls.length > 0 && (
                      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {quotationForm.quotationImageUrls.map((imageUrl, index) => (
                          <div
                            key={imageUrl}
                            className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                          >
                            <img
                              src={getBackendAssetUrl(imageUrl)}
                              alt={`Quotation attachment ${index + 1}`}
                              className="h-32 w-full object-contain p-1"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setQuotationForm((current) => ({
                                  ...current,
                                  quotationImageUrls: current.quotationImageUrls.filter(
                                    (_url, imageIndex) => imageIndex !== index,
                                  ),
                                }))
                              }
                              disabled={quotationImageUploading}
                              aria-label={`Remove quotation image ${index + 1}`}
                              className="absolute right-2 top-2 rounded-lg border border-white/30 bg-slate-950/70 px-2 py-1 text-[11px] font-bold text-white backdrop-blur-sm transition hover:bg-rose-600 disabled:opacity-50"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    {quotationForm.quotationImageUrls.length < 5 && (
                      <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-5 text-center transition hover:border-[#08C98B] hover:bg-emerald-50/30">
                        {quotationImageUploading ? (
                          <LoaderCircle className="h-6 w-6 animate-spin text-[#059669]" />
                        ) : (
                          <UploadCloud className="h-6 w-6 text-[#059669]" />
                        )}
                        <span className="mt-2 text-sm font-bold text-[#081A59]">
                          {quotationImageUploading ? "Uploading images..." : "Choose images"}
                        </span>
                        <span className="mt-1 text-xs text-slate-500">
                          Select multiple JPG, PNG, or WebP files
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          onChange={handleQuotationImageUpload}
                          disabled={quotationImageUploading}
                          className="sr-only"
                        />
                      </label>
                    )}
                  </section>
                </>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
                <div className="text-xs text-slate-500">
                  {isReceipt ? "Amount:" : "Grand Total:"}{" "}
                  <strong className="text-sm font-black text-[#081A59] tabular-nums">
                    {isReceipt
                      ? formatMoney(receiptForm.amount)
                      : formatMoney(quotationTotals.total)}
                  </strong>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={closeCreateView}
                    disabled={saving || logoUploading || quotationImageUploading}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving || logoUploading || quotationImageUploading}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#081A59] to-[#0B3B8C] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:shadow-md disabled:cursor-wait disabled:opacity-60"
                  >
                    {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                    {editingQuotationId
                      ? "Update Quotation"
                      : `Save ${isReceipt ? "Receipt" : "Quotation"}`}
                  </button>
                </div>
              </div>
            </form>

            {/* Right Side: Live Document Preview */}
            <aside
              aria-label="Live document preview"
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_20px_rgba(8,26,89,0.08)] xl:sticky xl:top-20 xl:col-span-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-3.5 text-white">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-emerald-300">
                    <Eye className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-sm font-extrabold">Live Document Preview</h2>
                    <p className="text-[11px] text-blue-100/80">
                      Updates automatically as you fill the form
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-2.5 py-1 text-[11px] font-extrabold text-emerald-200 tabular-nums">
                    <CircleDollarSign className="h-3.5 w-3.5" />
                    {isReceipt
                      ? formatMoney(receiptForm.amount)
                      : formatMoney(quotationTotals.total)}
                  </span>
                  {!isReceipt && (
                    <button
                      type="button"
                      onClick={() => setPreviewDocument(livePreviewQuotation)}
                      title="Expand full-page preview"
                      className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-white/20"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                      Expand
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-[78vh] overflow-auto bg-slate-100/90 p-3 sm:p-4">
                {isReceipt ? (
                  <ReceiptPrint receipt={livePreviewReceipt} preview />
                ) : (
                  <div className="min-w-[660px]">
                    <QuotationPrint quotation={livePreviewQuotation} preview />
                  </div>
                )}
              </div>

              {!isReceipt && (
                <div className="grid grid-cols-3 gap-2 border-t border-slate-100 bg-slate-50/80 px-4 py-3 text-center text-xs">
                  <div className="rounded-xl bg-white px-2.5 py-2 ring-1 ring-slate-200/70">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">
                      Subtotal
                    </span>
                    <span className="mt-0.5 block font-extrabold text-[#081A59] tabular-nums">
                      {formatMoney(quotationTotals.subtotal)}
                    </span>
                  </div>
                  <div className="rounded-xl bg-white px-2.5 py-2 ring-1 ring-slate-200/70">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">
                      CGST + SGST
                    </span>
                    <span className="mt-0.5 block font-extrabold text-[#081A59] tabular-nums">
                      {formatMoney(quotationTotals.cgst + quotationTotals.sgst)}
                    </span>
                  </div>
                  <div className="rounded-xl bg-emerald-50 px-2.5 py-2 ring-1 ring-emerald-200/80">
                    <span className="block text-[10px] font-bold uppercase text-emerald-700">
                      Total
                    </span>
                    <span className="mt-0.5 block font-black text-[#059669] tabular-nums">
                      {formatMoney(quotationTotals.total)}
                    </span>
                  </div>
                </div>
              )}
            </aside>
          </div>
        ) : (
          <>
            {!isPreviousQuotations && (
              <section
                aria-label="Document summary"
                className="grid grid-cols-1 gap-4 sm:grid-cols-3"
              >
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
                        <p className="mt-1 text-2xl font-black tracking-tight text-white tabular-nums sm:text-3xl">
                          {card.value}
                        </p>
                        <p className="mt-1 text-xs font-medium text-white/75">{card.subtitle}</p>
                      </div>
                    </button>
                  );
                })}
              </section>
            )}

            {/* Standalone Filter & Search Bar */}
            <section
              aria-label="Search and filter documents"
              className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center sm:justify-between"
            >
              {/* Left: Search */}
              <label className="relative block w-full sm:w-80">
                <span className="sr-only">Search documents</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={`Search ${isReceipt ? "receipt" : "quote"} no., customer, mobile...`}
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

              {/* Right: Period Select, Reset & View Switch */}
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
                  <span className="sr-only">Filter by period</span>
                  <select
                    value={periodFilter}
                    onChange={(event) => setPeriodFilter(event.target.value)}
                    aria-label="Filter by period"
                    className="appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-3 pr-8 text-xs font-bold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                  >
                    <option value="All">All Time</option>
                    <option value="ThisMonth">This Month</option>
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
            {filteredDocuments.length === 0 ? (
              <section className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center shadow-sm">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  {isReceipt ? (
                    <Receipt className="h-7 w-7" />
                  ) : (
                    <FileText className="h-7 w-7" />
                  )}
                </span>
                <h2 className="mt-4 text-base font-bold text-[#081A59]">
                  {hasFilters
                    ? `No matching ${isReceipt ? "receipts" : "quotations"}`
                    : isPreviousQuotations
                      ? "No saved quotations yet"
                      : `No ${isReceipt ? "receipts" : "quotations"} created yet`}
                </h2>
                <p className="mt-1 max-w-sm text-sm text-slate-500">
                  {hasFilters
                    ? "Try adjusting your search or resetting the period filter."
                    : isPreviousQuotations
                      ? "Saved quotations will appear here."
                      : `Create your first ${isReceipt ? "payment receipt" : "quotation"} to generate printable documents.`}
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
                    onClick={openCreateView}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#08C98B] px-4 py-2.5 text-sm font-bold text-[#04241C] shadow-sm transition hover:bg-[#34D399]"
                  >
                    <Plus className="h-4 w-4" />
                    {isPreviousQuotations ? "New Quotation" : "Create the First One"}
                  </button>
                )}
              </section>
            ) : viewMode === "grid" ? (
              <section
                aria-label="Document cards"
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
              >
                {filteredDocuments.map((document, index) => {
                  const docNumber = isReceipt ? document.receiptNumber : document.quoteNumber;
                  const docDate = isReceipt ? document.receiptDate : document.issueDate;
                  const docAmount = isReceipt ? document.amount : document.totalAmount;
                  const itemCount = (document.items || []).length;
                  return (
                    <article
                      key={document.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="inline-block rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-bold text-[#081A59]">
                              S No. {index + 1} · {docNumber}
                            </span>
                            <h3 className="mt-2 truncate text-base font-extrabold text-[#081A59]">
                              {document.customerName}
                            </h3>
                            <p className="mt-0.5 truncate text-xs text-slate-500">
                              {document.customerMobile || document.customerEmail || "No contact"}
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-2">
                            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-extrabold text-[#059669] ring-1 ring-emerald-200/80 tabular-nums">
                              {formatMoney(docAmount)}
                            </span>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1 font-medium">
                            <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                            {formatDate(docDate)}
                          </span>
                          <span className="font-semibold text-[#081A59]">
                            {isReceipt
                              ? `${document.paymentMethod}${document.quoteNumber ? ` · ${document.quoteNumber}` : ""}`
                              : `${itemCount} line item${itemCount === 1 ? "" : "s"}`}
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-end gap-1.5 border-t border-slate-100 pt-3">
                        {!isReceipt && (
                          <button
                            type="button"
                            onClick={() => setPreviewDocument(document)}
                            aria-label={`Preview ${document.quoteNumber}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-sky-300 hover:bg-sky-50"
                          >
                            <Eye className="h-3.5 w-3.5 text-[#38B6FF]" />
                            Preview
                          </button>
                        )}
                        {!isReceipt && !isNewQuotation && (
                          <button
                            type="button"
                            onClick={() => handleEditQuotation(document)}
                            aria-label={`Edit ${document.quoteNumber}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-emerald-300 hover:bg-emerald-50"
                          >
                            <Pencil className="h-3.5 w-3.5 text-[#059669]" />
                            Edit
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setPrintDocument({ type: documentType, document })}
                          aria-label={`Print ${isReceipt ? "receipt" : "quotation"}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-sky-300 hover:bg-sky-50"
                        >
                          <Printer className="h-3.5 w-3.5 text-[#38B6FF]" />
                          Print
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(document)}
                          aria-label={`Delete ${isReceipt ? "receipt" : "quotation"}`}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </section>
            ) : (
              <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
                {!isPreviousQuotations && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-base font-extrabold tracking-tight text-[#081A59] sm:text-lg">
                        {isReceipt ? "Payment Receipt Records" : "Quotation Records"}
                      </h2>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600 tabular-nums">
                        {filteredDocuments.length}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-500">
                      Preview, edit, or print A4 customer copies.
                    </p>
                  </div>
                )}
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[820px] border-collapse text-left">
                    <thead>
                      <tr className="border-b-2 border-[#08C98B]/40 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] text-[11px] font-bold uppercase tracking-wider text-sky-100">
                        <th scope="col" className="w-16 px-4 py-4 text-center text-white">
                          S No
                        </th>
                        <th scope="col" className="px-4 py-4 text-white">
                          {isReceipt ? "Receipt No." : "Quotation No."}
                        </th>
                        <th scope="col" className="px-4 py-4">
                          Date
                        </th>
                        <th scope="col" className="px-4 py-4">
                          Customer
                        </th>
                        <th scope="col" className="px-4 py-4">
                          {isReceipt ? "Payment" : "Items"}
                        </th>
                        <th scope="col" className="px-4 py-4 text-right">
                          Amount
                        </th>
                        <th scope="col" className="px-5 py-4 text-right text-white">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredDocuments.map((document, index) => (
                        <tr
                          key={document.id}
                          className="text-sm text-slate-700 transition hover:bg-slate-50/80"
                        >
                          <td className="whitespace-nowrap px-4 py-4 text-center text-xs font-bold text-slate-500 tabular-nums">
                            {index + 1}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4">
                            <span className="inline-block rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-[#081A59]">
                              {isReceipt ? document.receiptNumber : document.quoteNumber}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-xs font-medium text-slate-600">
                            <CalendarDays className="mr-1 inline h-3.5 w-3.5 text-slate-400" />
                            {formatDate(isReceipt ? document.receiptDate : document.issueDate)}
                          </td>
                          <td className="px-4 py-4">
                            <p className="font-bold text-[#081A59]">{document.customerName}</p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {document.customerMobile || document.customerEmail || "—"}
                            </p>
                          </td>
                          <td className="px-4 py-4 text-xs font-semibold text-slate-600">
                            {isReceipt ? (
                              <span>
                                {document.paymentMethod}
                                {document.quoteNumber ? ` · ${document.quoteNumber}` : ""}
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                                {(document.items || []).length} line item
                                {(document.items || []).length === 1 ? "" : "s"}
                              </span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-right font-extrabold text-[#081A59] tabular-nums">
                            {formatMoney(isReceipt ? document.amount : document.totalAmount)}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="flex justify-end gap-1.5">
                              {!isReceipt && (
                                <button
                                  type="button"
                                  onClick={() => setPreviewDocument(document)}
                                  title="Preview quotation"
                                  aria-label={`Preview ${document.quoteNumber}`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-sky-300 hover:bg-sky-50"
                                >
                                  <Eye className="h-3.5 w-3.5 text-[#38B6FF]" />
                                  Preview
                                </button>
                              )}
                              {!isReceipt && !isNewQuotation && (
                                <button
                                  type="button"
                                  onClick={() => handleEditQuotation(document)}
                                  title="Edit quotation"
                                  aria-label={`Edit ${document.quoteNumber}`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-emerald-300 hover:bg-emerald-50"
                                >
                                  <Pencil className="h-3.5 w-3.5 text-[#059669]" />
                                  Edit
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setPrintDocument({ type: documentType, document })}
                                title="Print or save as PDF"
                                aria-label={`Print ${isReceipt ? "receipt" : "quotation"}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-sky-300 hover:bg-sky-50"
                              >
                                <Printer className="h-3.5 w-3.5 text-[#38B6FF]" />
                                Print
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDelete(document)}
                                title="Delete document"
                                aria-label={`Delete ${isReceipt ? "receipt" : "quotation"}`}
                                className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}
      </div>

      {previewDocument && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-6 print:hidden"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPreviewDocument(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="previous-quotation-preview-title"
            className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl"
          >
            <header className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:px-7">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-300">
                  <FileText className="h-3.5 w-3.5" />
                  {previewDocument.quoteNumber}
                </p>
                <h2
                  id="previous-quotation-preview-title"
                  className="mt-0.5 text-lg font-extrabold"
                >
                  Quotation Preview · {previewDocument.customerName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDocument(null)}
                aria-label="Close quotation preview"
                className="shrink-0 rounded-xl border border-white/15 bg-white/10 p-2 text-white/85 transition hover:bg-white/20 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </header>
            <div className="overflow-auto bg-slate-100 p-3 sm:p-6">
              <QuotationPrint quotation={previewDocument} preview />
            </div>
            <footer className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/80 px-5 py-3.5 sm:px-6">
              <button
                type="button"
                onClick={() => setPreviewDocument(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setPrintDocument({ type: "quotation", document: previewDocument });
                  setPreviewDocument(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#081A59] to-[#0B3B8C] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:shadow-md"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
            </footer>
          </section>
        </div>
      )}

      {printDocument?.type === "quotation" && (
        <QuotationPrint quotation={printDocument.document} />
      )}
      {printDocument?.type === "receipt" && (
        <ReceiptPrint receipt={printDocument.document} />
      )}
    </>
  );
}
