import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  FileText,
  Film,
  Eye,
  Images,
  Layers,
  LoaderCircle,
  Package,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Users,
  Wrench,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../PrivateRouter/authContext";
import api, { getBackendAssetUrl } from "../api";
import DateFilter from "./DateFilter/DateFilter.jsx";
import { DEFAULT_DATE_RANGE, withDateRange } from "./DateFilter/dateFilterUtils.js";
import {
  formatCurrency,
  getMonthlyQuotationData,
  getQuotationAmount,
} from "./Quotation/QuotationChartUtils.js";
import { MonthlyQuotationChart } from "./Quotation/QuotationCharts.jsx";
import QuotationPrint from "./Quotation/QuotationPrint.jsx";

const categoryMeta = {
  "Mosquito Nets": {
    color: "bg-[#08C98B]",
    softBg: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    barColor: "#08C98B",
  },
  "Window Blinds": {
    color: "bg-[#38B6FF]",
    softBg: "bg-sky-50 text-sky-700 ring-sky-200/80",
    barColor: "#38B6FF",
  },
  "UPVC Systems": {
    color: "bg-[#081A59]",
    softBg: "bg-indigo-50 text-[#081A59] ring-indigo-200/80",
    barColor: "#081A59",
  },
  "Mosquito Doors": {
    color: "bg-amber-500",
    softBg: "bg-amber-50 text-amber-700 ring-amber-200/80",
    barColor: "#F59E0B",
  },
};

const fallbackCategoryColors = [
  { color: "bg-[#08C98B]", softBg: "bg-emerald-50 text-emerald-700 ring-emerald-200/80", barColor: "#08C98B" },
  { color: "bg-[#38B6FF]", softBg: "bg-sky-50 text-sky-700 ring-sky-200/80", barColor: "#38B6FF" },
  { color: "bg-[#081A59]", softBg: "bg-indigo-50 text-[#081A59] ring-indigo-200/80", barColor: "#081A59" },
  { color: "bg-amber-500", softBg: "bg-amber-50 text-amber-700 ring-amber-200/80", barColor: "#F59E0B" },
  { color: "bg-violet-500", softBg: "bg-violet-50 text-violet-700 ring-violet-200/80", barColor: "#8B5CF6" },
  { color: "bg-rose-500", softBg: "bg-rose-50 text-rose-700 ring-rose-200/80", barColor: "#F43F5E" },
  { color: "bg-teal-500", softBg: "bg-teal-50 text-teal-700 ring-teal-200/80", barColor: "#14B8A6" },
  { color: "bg-orange-500", softBg: "bg-orange-50 text-orange-700 ring-orange-200/80", barColor: "#F97316" },
];

const quickActions = [
  {
    label: "All Products",
    description: "Full catalog & specs",
    icon: Package,
    path: "/products",
    cardClass:
      "border-sky-200/80 bg-gradient-to-br from-sky-50/90 via-white to-blue-50/70 hover:border-sky-400 hover:shadow-sky-900/10",
    iconClass:
      "bg-gradient-to-br from-[#0284C7] to-[#38B6FF] text-white shadow-sky-500/25",
    arrowClass: "text-sky-600 group-hover:bg-[#0284C7] group-hover:text-white",
  },
  {
    label: "Fitment Systems",
    description: "Frames & hardware",
    icon: Layers,
    path: "/fitment-systems",
    cardClass:
      "border-emerald-200/80 bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/70 hover:border-emerald-400 hover:shadow-emerald-900/10",
    iconClass:
      "bg-gradient-to-br from-[#059669] to-[#08C98B] text-white shadow-emerald-500/25",
    arrowClass: "text-emerald-600 group-hover:bg-[#059669] group-hover:text-white",
  },
  {
    label: "Balcony Screens",
    description: "Outdoor enclosures",
    icon: ShieldCheck,
    path: "/balcony-screens",
    cardClass:
      "border-indigo-200/80 bg-gradient-to-br from-indigo-50/90 via-white to-violet-50/70 hover:border-indigo-400 hover:shadow-indigo-900/10",
    iconClass:
      "bg-gradient-to-br from-[#4338CA] to-[#6366F1] text-white shadow-indigo-500/25",
    arrowClass: "text-indigo-600 group-hover:bg-[#4338CA] group-hover:text-white",
  },
  {
    label: "Request Quote",
    description: "Customer estimate",
    icon: ShoppingCart,
    path: "/admin/quote",
    cardClass:
      "border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-white to-orange-50/70 hover:border-amber-400 hover:shadow-amber-900/10",
    iconClass:
      "bg-gradient-to-br from-[#D97706] to-[#F59E0B] text-white shadow-amber-500/25",
    arrowClass: "text-amber-600 group-hover:bg-[#D97706] group-hover:text-white",
  },
  {
    label: "Downloads",
    description: "Brochures & guides",
    icon: FileText,
    path: "/downloads",
    cardClass:
      "border-purple-200/80 bg-gradient-to-br from-purple-50/90 via-white to-fuchsia-50/70 hover:border-purple-400 hover:shadow-purple-900/10",
    iconClass:
      "bg-gradient-to-br from-[#7E22CE] to-[#A855F7] text-white shadow-purple-500/25",
    arrowClass: "text-purple-600 group-hover:bg-[#7E22CE] group-hover:text-white",
  },
  {
    label: "Care & Service",
    description: "Maintenance guides",
    icon: Wrench,
    path: "/care-maintenance",
    cardClass:
      "border-rose-200/80 bg-gradient-to-br from-rose-50/90 via-white to-pink-50/70 hover:border-rose-400 hover:shadow-rose-900/10",
    iconClass:
      "bg-gradient-to-br from-[#E11D48] to-[#FB7185] text-white shadow-rose-500/25",
    arrowClass: "text-rose-600 group-hover:bg-[#E11D48] group-hover:text-white",
  },
];

function getQuotationMonthlyDataInRange(quotations, startDate, endDate) {
  const [startYear, startMonth] = startDate.slice(0, 7).split("-").map(Number);
  const endMonth = endDate.slice(0, 7);
  const months = [];
  let year = startYear;
  let month = startMonth;

  while (`${year}-${String(month).padStart(2, "0")}` <= endMonth) {
    const key = `${year}-${String(month).padStart(2, "0")}`;
    months.push({
      key,
      label: new Intl.DateTimeFormat("en-IN", {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(`${key}-01T00:00:00.000Z`)),
      quotationCount: 0,
      amount: 0,
    });
    month += 1;
    if (month > 12) {
      year += 1;
      month = 1;
    }
  }

  const monthMap = new Map(months.map((item) => [item.key, item]));
  for (const quotation of quotations) {
    const key =
      typeof quotation.issueDate === "string" ? quotation.issueDate.slice(0, 7) : "";
    const monthData = monthMap.get(key);
    if (!monthData) continue;
    monthData.quotationCount += 1;
    monthData.amount += getQuotationAmount(quotation);
  }
  return months;
}

function AdminHome() {
  const { profileName, email, role } = useAuth();
  const navigate = useNavigate();

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogData, setCatalogData] = useState({
    products: [],
    categories: [],
    loading: true,
    error: "",
  });
  const [catalogRetry, setCatalogRetry] = useState(0);
  const [showcaseData, setShowcaseData] = useState({
    gallery: [],
    videos: [],
    loading: true,
    error: "",
  });
  const [showcaseRetry, setShowcaseRetry] = useState(0);
  const [customerData, setCustomerData] = useState({
    count: 0,
    loading: true,
    error: "",
  });
  const [serviceData, setServiceData] = useState({
    count: 0,
    loading: true,
    error: "",
  });
  const [quotationData, setQuotationData] = useState({
    quotations: [],
    loading: true,
    error: "",
  });
  const [quotationRetry, setQuotationRetry] = useState(0);
  const [performanceDateRange, setPerformanceDateRange] = useState(DEFAULT_DATE_RANGE);
  const [performanceRetry, setPerformanceRetry] = useState(0);
  const [performanceData, setPerformanceData] = useState({
    rangeKey: "",
    quotations: [],
    loading: false,
    error: "",
  });
  const [viewingQuotation, setViewingQuotation] = useState(null);
  const [printQuotation, setPrintQuotation] = useState(null);
  const performanceStartDate = performanceDateRange.startDate;
  const performanceEndDate = performanceDateRange.endDate;

  useEffect(() => {
    let active = true;

    async function loadCatalog() {
      setCatalogData((current) => ({ ...current, loading: true, error: "" }));
      try {
        const [productResponse, categoryResponse] = await Promise.all([
          api.get("/api/admin/products?status=All"),
          api.get("/api/admin/categories?status=All"),
        ]);
        const products = productResponse.data?.products;
        const categories = categoryResponse.data?.categories;

        if (!Array.isArray(products) || !Array.isArray(categories)) {
          throw new Error("The product catalog response was invalid.");
        }

        if (active) {
          setCatalogData({
            products,
            categories: [...new Set(categories.map((category) => category.name).filter(Boolean))],
            loading: false,
            error: "",
          });
        }
      } catch (requestError) {
        if (active) {
          setCatalogData((current) => ({
            ...current,
            loading: false,
            error: requestError.message || "Could not load the product catalog.",
          }));
        }
      }
    }

    void loadCatalog();
    return () => {
      active = false;
    };
  }, [catalogRetry]);

  useEffect(() => {
    let active = true;

    async function loadShowcase() {
      setShowcaseData((current) => ({ ...current, loading: true, error: "" }));
      try {
        const [galleryResponse, videoResponse] = await Promise.all([
          api.get("/api/admin/gallery?status=All"),
          api.get("/videos/manage"),
        ]);
        const gallery = galleryResponse.data?.gallery;
        const videos = videoResponse.data;

        if (!Array.isArray(gallery) || !Array.isArray(videos)) {
          throw new Error("The gallery or video response was invalid.");
        }

        if (active) {
          setShowcaseData({ gallery, videos, loading: false, error: "" });
        }
      } catch (requestError) {
        if (active) {
          setShowcaseData((current) => ({
            ...current,
            loading: false,
            error: requestError.message || "Could not load gallery and video data.",
          }));
        }
      }
    }

    void loadShowcase();
    return () => {
      active = false;
    };
  }, [showcaseRetry]);

  useEffect(() => {
    let active = true;

    async function loadCustomers() {
      setCustomerData((current) => ({ ...current, loading: true, error: "" }));
      try {
        const { data } = await api.get("/api/admin/customers");
        if (!Array.isArray(data?.customers)) {
          throw new Error("The customer list response was invalid.");
        }

        if (active) {
          setCustomerData({ count: data.customers.length, loading: false, error: "" });
        }
      } catch (requestError) {
        if (active) {
          setCustomerData((current) => ({
            ...current,
            loading: false,
            error: requestError.message || "Could not load customer data.",
          }));
        }
      }
    }

    void loadCustomers();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadServices() {
      setServiceData((current) => ({ ...current, loading: true, error: "" }));
      try {
        const { data } = await api.get("/api/admin/services?status=All");
        if (!Array.isArray(data?.services)) {
          throw new Error("The service list response was invalid.");
        }

        if (active) {
          setServiceData({ count: data.services.length, loading: false, error: "" });
        }
      } catch (requestError) {
        if (active) {
          setServiceData((current) => ({
            ...current,
            loading: false,
            error: requestError.message || "Could not load service data.",
          }));
        }
      }
    }

    void loadServices();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadQuotations() {
      setQuotationData((current) => ({ ...current, loading: true, error: "" }));
      try {
        const { data } = await api.get("/api/admin/saved-quotations");
        if (!Array.isArray(data?.quotations)) {
          throw new Error("The quotations response was invalid.");
        }
        if (active) {
          setQuotationData({ quotations: data.quotations, loading: false, error: "" });
        }
      } catch (requestError) {
        if (active) {
          setQuotationData((current) => ({
            ...current,
            loading: false,
            error: requestError.message || "Could not load quotation totals.",
          }));
        }
      }
    }

    void loadQuotations();
    return () => {
      active = false;
    };
  }, [quotationRetry]);

  useEffect(() => {
    if (!performanceStartDate || !performanceEndDate) return undefined;

    let active = true;
    const rangeKey = `${performanceStartDate}:${performanceEndDate}`;

    async function loadPerformanceQuotations() {
      setPerformanceData({
        rangeKey,
        quotations: [],
        loading: true,
        error: "",
      });
      try {
        const { data } = await api.get(
          withDateRange("/api/admin/saved-quotations", {
            startDate: performanceStartDate,
            endDate: performanceEndDate,
          }),
        );
        if (!Array.isArray(data?.quotations)) {
          throw new Error("The quotations response was invalid.");
        }
        if (active) {
          setPerformanceData({
            rangeKey,
            quotations: data.quotations,
            loading: false,
            error: "",
          });
        }
      } catch (requestError) {
        if (active) {
          setPerformanceData({
            rangeKey,
            quotations: [],
            loading: false,
            error: requestError.message || "Could not load quotation performance.",
          });
        }
      }
    }

    void Promise.resolve().then(loadPerformanceQuotations);
    return () => {
      active = false;
    };
  }, [
    performanceEndDate,
    performanceStartDate,
    performanceRetry,
  ]);

  useEffect(() => {
    if (!printQuotation) return undefined;
    const timer = window.setTimeout(() => window.print(), 150);
    const finishPrint = () => setPrintQuotation(null);
    window.addEventListener("afterprint", finishPrint);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("afterprint", finishPrint);
    };
  }, [printQuotation]);

  const name = profileName || "Admin";
  const formattedRole = role
    ? role.charAt(0).toUpperCase() + role.slice(1)
    : "Administrator";

  const todayLabel = useMemo(
    () =>
      new Intl.DateTimeFormat("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(new Date()),
    []
  );

  const categoryBreakdown = useMemo(() => {
    const counts = catalogData.products.reduce((acc, product) => {
      if (product.category) {
        acc[product.category] = (acc[product.category] || 0) + 1;
      }
      return acc;
    }, {});
    const categories = [...new Set([
      ...catalogData.categories,
      ...Object.keys(counts),
    ])];

    return categories
      .map((category, index) => {
        const count = counts[category] || 0;
        return {
          category,
          count,
          pct: catalogData.products.length
            ? Math.round((count / catalogData.products.length) * 100)
            : 0,
          meta:
            categoryMeta[category] ||
            fallbackCategoryColors[index % fallbackCategoryColors.length],
        };
      })
      .sort((a, b) => b.count - a.count);
  }, [catalogData.categories, catalogData.products]);

  const featuredProducts = useMemo(
    () => catalogData.products.filter((product) => Boolean(product.badge)).slice(0, 4),
    [catalogData.products]
  );

  const filteredProducts = useMemo(() => {
    const query = catalogSearch.trim().toLowerCase();
    return catalogData.products
      .filter((product) => {
        const matchesCategory =
          selectedCategory === "All" || product.category === selectedCategory;
        const matchesQuery =
          !query ||
          String(product.name || "").toLowerCase().includes(query) ||
          String(product.category || "").toLowerCase().includes(query) ||
          product.shortDescription?.toLowerCase().includes(query);
        return matchesCategory && matchesQuery;
      })
      .slice(0, 6);
  }, [catalogData.products, selectedCategory, catalogSearch]);

  const activeGallery = useMemo(
    () => showcaseData.gallery.filter((item) => item.status === "Active"),
    [showcaseData.gallery],
  );
  const activeVideos = useMemo(
    () => showcaseData.videos.filter((video) => video.active !== false),
    [showcaseData.videos],
  );
  const galleryPreview = useMemo(() => {
    const sorted = [...activeGallery].sort(
      (a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured))
    );
    return sorted.slice(0, 6);
  }, [activeGallery]);

  const performanceRangeKey =
    `${performanceDateRange.startDate}:${performanceDateRange.endDate}`;
  const hasPerformanceDateRange =
    Boolean(performanceDateRange.startDate && performanceDateRange.endDate);
  const isPerformanceRangeLoaded =
    hasPerformanceDateRange && performanceData.rangeKey === performanceRangeKey;
  const dashboardQuotations = useMemo(() => {
    if (!hasPerformanceDateRange) return quotationData.quotations;
    return isPerformanceRangeLoaded ? performanceData.quotations : [];
  }, [
    hasPerformanceDateRange,
    isPerformanceRangeLoaded,
    performanceData.quotations,
    quotationData.quotations,
  ]);
  const performanceLoading =
    hasPerformanceDateRange &&
    (!isPerformanceRangeLoaded || performanceData.loading);
  const performanceError =
    hasPerformanceDateRange && isPerformanceRangeLoaded ? performanceData.error : "";
  const totalQuotationAmount = useMemo(
    () =>
      dashboardQuotations.reduce(
        (sum, quotation) => sum + getQuotationAmount(quotation),
        0,
      ),
    [dashboardQuotations],
  );
  const pendingQuotationCount = dashboardQuotations.filter(
    (quotation) => (quotation.status || "Pending") === "Pending",
  ).length;
  const handlePrintQuotation = async (quotation) => {
    try {
      const { data } = await api.get("/api/admin/document-profile");
      if (!data?.profile || typeof data.profile !== "object") {
        throw new Error("The business document profile response was invalid.");
      }

      setPrintQuotation({
        ...quotation,
        profileSnapshot: {
          ...quotation.profileSnapshot,
          logoUrl: data.profile.logoUrl || "",
        },
      });
    } catch (requestError) {
      toast.error(requestError.message || "Could not load the business logo.");
    }
  };
  const todayQuotations = useMemo(() => {
    const today = new Date();
    return quotationData.quotations
      .filter((quotation) => {
        const createdAt = new Date(quotation.createdAt);
        return (
          Number.isFinite(createdAt.getTime()) &&
          createdAt.getFullYear() === today.getFullYear() &&
          createdAt.getMonth() === today.getMonth() &&
          createdAt.getDate() === today.getDate()
        );
      })
      .sort((first, second) => new Date(second.createdAt) - new Date(first.createdAt));
  }, [quotationData.quotations]);
  const todayQuotationAmount = useMemo(
    () => todayQuotations.reduce((sum, quotation) => sum + getQuotationAmount(quotation), 0),
    [todayQuotations],
  );
  const completedQuotations = useMemo(
    () => dashboardQuotations.filter((quotation) => quotation.status === "Completed"),
    [dashboardQuotations],
  );
  const completedQuotationAmount = useMemo(
    () => completedQuotations.reduce((sum, quotation) => sum + getQuotationAmount(quotation), 0),
    [completedQuotations],
  );
  const monthlyQuotationData = useMemo(
    () => hasPerformanceDateRange
      ? getQuotationMonthlyDataInRange(
        dashboardQuotations,
        performanceDateRange.startDate,
        performanceDateRange.endDate,
      )
      : getMonthlyQuotationData(dashboardQuotations),
    [
      dashboardQuotations,
      hasPerformanceDateRange,
      performanceDateRange.endDate,
      performanceDateRange.startDate,
    ],
  );

  const kpiCards = [
    {
      label: "Today's Quotation Amount",
      value: quotationData.loading
        ? "..."
        : quotationData.error
          ? "—"
          : formatCurrency(todayQuotationAmount),
      valueIsAmount: true,
      detail: quotationData.loading
        ? "Loading quotation data"
        : quotationData.error
          ? "Unable to load quotations"
          : `${todayQuotations.length} quotations created today`,
      badge: "Today",
      icon: CircleDollarSign,
      cardBg: "from-[#92400E] via-[#D97706] to-[#FBBF24] border-amber-300/30 shadow-amber-950/20 hover:shadow-amber-900/30",
      glowClass: "bg-amber-200/30",
      dotClass: "bg-amber-200",
      bars: [44, 58, 70, 63, 88, 100],
      to: "/admin/quotations?status=All",
    },
    {
      label: "Completed Quotation Amount",
      value: quotationData.loading
        ? "..."
        : quotationData.error
          ? "—"
          : formatCurrency(completedQuotationAmount),
      valueIsAmount: true,
      detail: quotationData.loading
        ? "Loading quotation data"
        : quotationData.error
          ? "Unable to load quotations"
          : `${completedQuotations.length} completed quotations`,
      badge: "Completed",
      icon: CircleDollarSign,
      cardBg: "from-[#064E3B] via-[#059669] to-[#10B981] border-emerald-300/30 shadow-emerald-950/20 hover:shadow-emerald-900/30",
      glowClass: "bg-emerald-200/30",
      dotClass: "bg-[#6EE7B7]",
      bars: [52, 64, 58, 82, 91, 100],
      to: "/admin/quotations?status=Completed",
    },
    {
      label: "Customers",
      value: customerData.loading ? "..." : customerData.error ? "—" : customerData.count,
      detail: customerData.loading
        ? "Loading customer data"
        : customerData.error
          ? "Unable to load customers"
          : "Registered customer records",
      badge: "Customer Base",
      icon: Users,
      cardBg: "from-[#581C87] via-[#7E22CE] to-[#A855F7] border-purple-300/30 shadow-purple-950/20 hover:shadow-purple-900/30",
      glowClass: "bg-purple-200/30",
      dotClass: "bg-purple-200",
      bars: [42, 60, 55, 74, 88, 100],
      to: "/admin/customers",
    },
    {
      label: "Services",
      value: serviceData.loading ? "..." : serviceData.error ? "—" : serviceData.count,
      detail: serviceData.loading
        ? "Loading service data"
        : serviceData.error
          ? "Unable to load services"
          : "Available service records",
      badge: "Services",
      icon: Wrench,
      cardBg: "from-[#881337] via-[#E11D48] to-[#FB7185] border-rose-300/30 shadow-rose-950/20 hover:shadow-rose-900/30",
      glowClass: "bg-rose-200/30",
      dotClass: "bg-rose-200",
      bars: [46, 64, 56, 76, 86, 100],
      to: "/admin/services",
    },
    {
      label: "Catalog Products",
      value: catalogData.products.length,
      detail: `Across ${categoryBreakdown.length} product lines`,
      badge: "Active Catalog",
      icon: Package,
      cardBg: "from-[#061844] via-[#102E7A] to-[#2563EB] border-[#38B6FF]/30 shadow-blue-950/20 hover:shadow-blue-900/30",
      glowClass: "bg-[#38B6FF]/35",
      dotClass: "bg-[#38B6FF]",
      bars: [42, 68, 55, 86, 74, 100],
      to: "/products",
    },
    {
      label: "Featured Solutions",
      value: catalogData.products.filter((product) => Boolean(product.badge)).length,
      detail: "Best sellers & popular models",
      badge: "Top Picks",
      icon: Award,
      cardBg: "from-[#9A3412] via-[#EA580C] to-[#FB923C] border-orange-300/35 shadow-orange-950/20 hover:shadow-orange-900/30",
      glowClass: "bg-orange-200/30",
      dotClass: "bg-orange-200",
      bars: [50, 62, 78, 66, 90, 100],
      to: "/products",
    },
    {
      label: "Gallery & Reels",
      value: showcaseData.loading ? "..." : showcaseData.error ? "—" : activeGallery.length + activeVideos.length,
      detail: showcaseData.loading
        ? "Loading live media"
        : showcaseData.error
          ? "Unable to load media"
          : `${activeGallery.length} photos · ${activeVideos.length} reels`,
      badge: "Media Assets",
      icon: Images,
      cardBg: "from-[#155E75] via-[#0891B2] to-[#22D3EE] border-cyan-200/35 shadow-cyan-950/20 hover:shadow-cyan-900/30",
      glowClass: "bg-cyan-200/30",
      dotClass: "bg-cyan-200",
      bars: [38, 56, 72, 84, 65, 95],
      to: "/admin/gallery",
    },
    {
      label: "System Categories",
      value: categoryBreakdown.length,
      detail: "Nets, Doors, Blinds & UPVC",
      badge: "Core Lines",
      icon: Layers,
      cardBg: "from-[#0F172A] via-[#334155] to-[#64748B] border-slate-300/30 shadow-slate-950/20 hover:shadow-slate-900/30",
      glowClass: "bg-slate-200/25",
      dotClass: "bg-slate-200",
      bars: [60, 80, 52, 92, 76, 88],
      to: "/fitment-systems",
    },
  ];

  return (
    <>
    <div className="space-y-6 pb-4 print:hidden">
      {/* Hero Overview Banner */}
      <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[#061844] via-[#082558] to-[#0A5253] p-6 text-white shadow-[0_20px_50px_rgba(8,26,89,0.18)] sm:p-8">
        <img
          src="/PageHeaderIMG/3.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 -z-10 hidden h-full w-1/2 object-cover object-right opacity-25 mix-blend-luminosity md:block"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 -z-10 h-64 w-64 rounded-full bg-[#38B6FF]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 -z-10 h-64 w-64 rounded-full bg-[#08C98B]/20 blur-3xl"
        />

        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-emerald-200">
                <Sparkles className="h-3.5 w-3.5" />
                Ozone Enterprises
              </span>
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-blue-100">
                {formattedRole} · {todayLabel}
              </span>
            </div>

            <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
              Welcome back, {name}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-blue-100/85 sm:text-base">
              Monitor your mosquito net, UPVC, balcony screen, and window blind
              catalog, explore installation showcases, and jump straight into
              customer workflows.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/admin/products"
                className="inline-flex items-center gap-2 rounded-xl bg-[#08C98B] px-4 py-2.5 text-sm font-bold text-[#04241C] shadow-lg shadow-emerald-950/25 transition hover:-translate-y-0.5 hover:bg-[#34D399]"
              >
                <span>Browse Catalog</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/admin/quote"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                <span>Request a Quote</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link
                to="/admin/gallery"
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-sky-200 transition hover:bg-white/10 hover:text-white"
              >
                <Images className="h-4 w-4" />
                <span>Gallery</span>
              </Link>
            </div>
          </div>

          {/* Verified Company Highlights */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:w-[360px] lg:shrink-0">
            {[
              { value: "10+", label: "Years Exp." },
              { value: "5,000+", label: "Installations" },
              { value: "100%", label: "Quality Check" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/15 bg-white/[0.08] p-3.5 text-center backdrop-blur-md"
              >
                <p className="text-lg font-black tracking-tight text-white tabular-nums sm:text-xl">
                  {stat.value}
                </p>
                <p className="mt-1 text-[11px] font-medium text-sky-100/80">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* KPI Summary Grid */}
      <section
        aria-label="Dashboard overview"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => navigate(card.to)}
              className={`group relative isolate flex flex-col justify-between overflow-hidden rounded-2xl border bg-gradient-to-br ${card.cardBg} p-5 text-left text-white shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl`}
            >
              {/* Decorative Ambient Glow & Watermark */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -right-8 -top-8 -z-10 h-32 w-32 rounded-full blur-2xl ${card.glowClass}`}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-10 -left-10 -z-10 h-28 w-28 rounded-full bg-white/10 blur-2xl"
              />
              <Icon
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-3 right-3 -z-10 h-24 w-24 text-white/[0.08] transition-transform duration-300 group-hover:scale-110"
              />

              {/* Card Header */}
              <div className="flex w-full items-center justify-between gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/25 bg-white/15 text-white shadow-inner backdrop-blur-md transition-transform duration-300 group-hover:scale-105">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white/95 backdrop-blur-sm">
                  <span className={`h-1.5 w-1.5 rounded-full ${card.dotClass}`} />
                  {card.badge}
                </span>
              </div>

              {/* Metric & Mini Visual Bars */}
              <div className="mt-5 flex items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/75">
                    {card.label}
                  </p>
                  <p className={`mt-1 font-black tracking-tight text-white tabular-nums ${
                    card.valueIsAmount
                      ? "text-xl sm:text-2xl"
                      : "text-3xl sm:text-[34px]"
                  }`}>
                    {card.value}
                  </p>
                </div>

                <div
                  aria-hidden="true"
                  className="flex h-10 items-end gap-1 pb-1"
                >
                  {card.bars.map((height, idx) => (
                    <span
                      key={idx}
                      style={{ height: `${height}%` }}
                      className="w-1.5 rounded-full bg-white/35 transition-colors duration-300 group-hover:bg-white/80"
                    />
                  ))}
                </div>
              </div>

              {/* Footer Strip */}
              <div className="mt-4 flex w-full items-center justify-between border-t border-white/15 pt-3 text-xs">
                <span className="truncate font-medium text-white/80">
                  {card.detail}
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 font-bold text-white transition-transform duration-200 group-hover:translate-x-0.5">
                  View
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </button>
          );
        })}
      </section>

      <section aria-label="Quotation performance" className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center xl:col-span-12">
          <h3 className="px-1 text-sm font-extrabold text-[#081A59]">
            Quotation Performance
          </h3>
          <DateFilter
            value={performanceDateRange}
            onChange={setPerformanceDateRange}
          />
        </div>

        {quotationData.loading || performanceLoading ? (
          <div
            role="status"
            className="flex min-h-64 items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white text-sm font-medium text-slate-500 xl:col-span-12"
          >
            <LoaderCircle className="h-5 w-5 animate-spin text-[#059669]" />
            Loading quotation chart...
          </div>
        ) : quotationData.error || performanceError ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center xl:col-span-12"
          >
            <p className="text-sm font-semibold text-rose-800">
              {performanceError || quotationData.error}
            </p>
            <button
              type="button"
              onClick={() => {
                if (performanceError) {
                  setPerformanceRetry((current) => current + 1);
                } else {
                  setQuotationRetry((current) => current + 1);
                }
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#081A59] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#102E7A]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry quotation data
            </button>
          </div>
        ) : (
          <>
            <div className="xl:col-span-8">
              <MonthlyQuotationChart
                months={monthlyQuotationData}
                rangeLabel={
                  hasPerformanceDateRange ? performanceDateRange.label : ""
                }
              />
            </div>
            <article className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.04)] xl:col-span-4">
              <div>
                <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-emerald-300 backdrop-blur-sm">
                      <FileText className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-extrabold tracking-tight text-white sm:text-base">
                        Quotation Summary
                      </h3>
                      <p className="text-[11px] text-blue-100/80">
                        Saved quotation performance
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full border border-emerald-400/30 bg-emerald-400/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                    {dashboardQuotations.length} Saved
                  </span>
                </div>

                <div className="space-y-3 p-5">
                  <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/70 p-4 shadow-2xs">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                          Total Quoted Amount
                        </p>
                        <p className="mt-1 text-2xl font-black tracking-tight text-[#081A59] tabular-nums">
                          {formatCurrency(totalQuotationAmount)}
                        </p>
                        <p className="mt-1 text-[11px] font-medium text-slate-500">
                          Completed: {completedQuotations.length} ({formatCurrency(completedQuotationAmount)})
                        </p>
                      </div>
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#059669] to-[#08C98B] text-white shadow-sm shadow-emerald-500/25">
                        <CircleDollarSign className="h-5 w-5" />
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Link
                      to="/admin/quotations?status=All"
                      className="group rounded-2xl border border-sky-200/80 bg-gradient-to-br from-sky-50/90 via-white to-blue-50/70 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-md"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0284C7] to-[#38B6FF] text-white shadow-xs shadow-sky-500/25">
                          <FileText className="h-4 w-4" />
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-sky-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                      <p className="mt-3 text-xl font-black text-[#081A59] tabular-nums">
                        {dashboardQuotations.length.toLocaleString("en-IN")}
                      </p>
                      <p className="mt-0.5 text-[11px] font-bold text-slate-600">
                        Total Quotations
                      </p>
                    </Link>

                    <Link
                      to="/admin/quotations?status=Pending"
                      className="group rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-white to-orange-50/70 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#D97706] to-[#F59E0B] text-white shadow-xs shadow-amber-500/25">
                          <Clock3 className="h-4 w-4" />
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-amber-600 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                      <p className="mt-3 text-xl font-black text-[#081A59] tabular-nums">
                        {pendingQuotationCount.toLocaleString("en-IN")}
                      </p>
                      <p className="mt-0.5 text-[11px] font-bold text-slate-600">
                        Pending Quotes
                      </p>
                    </Link>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 border-t border-slate-100 bg-slate-50/60 px-5 py-4">
                <Link
                  to="/admin/quotations?status=All"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-[#081A59] transition hover:border-[#081A59] hover:bg-slate-50"
                >
                  <Eye className="h-3.5 w-3.5 text-[#38B6FF]" />
                  View Quotations
                </Link>
                <Link
                  to="/admin/quote"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#08C98B] px-3 py-2.5 text-xs font-bold text-[#04241C] shadow-sm shadow-emerald-900/15 transition hover:-translate-y-0.5 hover:bg-[#34D399]"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                  New Quotation
                </Link>
              </div>
            </article>
          </>
        )}
      </section>

      <section
        aria-labelledby="today-quotations-heading"
        className="space-y-3"
      >
        <div className="flex flex-col justify-between gap-3 px-1 sm:flex-row sm:items-center">
          <div>
            <h3 id="today-quotations-heading" className="text-base font-extrabold text-[#081A59]">
              Today&apos;s Added Quotations
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Quotations created today · {todayLabel}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {!quotationData.loading && !quotationData.error && (
              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-[#081A59]">
                {todayQuotations.length} total
              </span>
            )}
            <Link
              to="/admin/quotations?status=All"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#059669] hover:underline"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.10)]">
          <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] table-fixed text-left">
            <colgroup>
              <col style={{ width: "7%" }} />
              <col style={{ width: "15%" }} />
              <col style={{ width: "16%" }} />
              <col style={{ width: "15%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "23%" }} />
            </colgroup>
            <thead className="bg-[#081A59] text-[11px] font-bold uppercase tracking-wide text-white">
              <tr>
                <th scope="col" className="px-4 py-4 text-center">S No</th>
                <th scope="col" className="px-4 py-4">Quotation</th>
                <th scope="col" className="px-4 py-4">Customer</th>
                <th scope="col" className="px-4 py-4">Contact</th>
                <th scope="col" className="px-4 py-4 text-right">Amount</th>
                <th scope="col" className="px-4 py-4">Status</th>
                <th scope="col" className="px-4 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
              {quotationData.loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-4 text-center text-sm text-slate-500">
                    Loading today&apos;s quotations...
                  </td>
                </tr>
              ) : quotationData.error ? (
                <tr>
                  <td colSpan={7} className="px-4 py-4 text-center">
                    <p role="alert" className="text-sm font-medium text-rose-700">
                      {quotationData.error}
                    </p>
                    <button
                      type="button"
                      onClick={() => setQuotationRetry((current) => current + 1)}
                      className="mt-2 text-xs font-bold text-[#081A59] hover:underline"
                    >
                      Retry
                    </button>
                  </td>
                </tr>
              ) : todayQuotations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-4 text-center text-sm text-slate-500">
                    No quotations were added today.
                  </td>
                </tr>
              ) : (
                todayQuotations.map((quotation, index) => (
                  <tr key={quotation.id} className="transition hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-4 py-4 text-center text-xs font-bold text-slate-500 tabular-nums">
                      {index + 1}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-[#081A59]">
                        {quotation.quoteNumber || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-4 font-semibold text-[#081A59]">
                      {quotation.customerName || "Unnamed customer"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-500">
                      {quotation.customerMobile || quotation.customerEmail || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right font-bold tabular-nums text-[#081A59]">
                      {formatCurrency(quotation.totalAmount)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800">
                        {quotation.status || "Pending"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingQuotation(quotation)}
                          aria-label={`View ${quotation.quoteNumber}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-sky-300 hover:bg-sky-50"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#38B6FF]" />
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => void handlePrintQuotation(quotation)}
                          aria-label={`Print ${quotation.quoteNumber}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#081A59] transition hover:border-emerald-300 hover:bg-emerald-50"
                        >
                          <Printer className="h-3.5 w-3.5 text-[#059669]" />
                          Print
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>
        </div>
      </section>

      {/* Main Bento Section: Portfolio Explorer + Quick Actions */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Product Portfolio & Explorer */}
        <article className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:p-6 xl:col-span-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-lg font-extrabold tracking-tight text-[#081A59]">
                Product Portfolio &amp; Catalog
              </h3>
              <p className="mt-0.5 text-xs font-medium text-slate-500">
                Live breakdown of Ozone Enterprises systems from catalog data
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Filter products..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-xs font-medium text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
              />
            </div>
          </div>

          {catalogData.loading ? (
            <div
              role="status"
              className="flex min-h-56 items-center justify-center gap-2 text-sm font-medium text-slate-500"
            >
              <LoaderCircle className="h-5 w-5 animate-spin text-[#059669]" />
              Loading live product catalog...
            </div>
          ) : catalogData.error ? (
            <div
              role="alert"
              className="mt-5 flex flex-col items-center justify-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center"
            >
              <p className="text-sm font-semibold text-rose-800">{catalogData.error}</p>
              <button
                type="button"
                onClick={() => setCatalogRetry((current) => current + 1)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#081A59] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#102E7A]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry catalog
              </button>
            </div>
          ) : (
            <>
          {/* Round Portfolio Distribution Chart */}
          <div className="mt-5 rounded-2xl border border-slate-200/70 bg-slate-50/70 p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-600">
              <span>Category Share ({catalogData.products.length} Total)</span>
              <div className="flex items-center gap-2">
                {selectedCategory !== "All" && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory("All")}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-bold text-[#081A59] transition hover:border-[#08C98B] hover:bg-emerald-50"
                  >
                    Show All
                  </button>
                )}
                <span className="font-medium text-slate-400">Click slice or category to filter</span>
              </div>
            </div>

            {(() => {
              const totalCount = catalogData.products.length;
              const radius = 52;
              const circumference = 2 * Math.PI * radius;
              let runningOffset = 0;
              const slices = categoryBreakdown
                .filter((item) => item.count > 0 && totalCount > 0)
                .map((item) => {
                  const length = (item.count / totalCount) * circumference;
                  const slice = { ...item, length, offset: runningOffset };
                  runningOffset += length;
                  return slice;
                });
              const activeItem =
                selectedCategory === "All"
                  ? null
                  : categoryBreakdown.find((item) => item.category === selectedCategory) || null;

              return (
                <div className="flex flex-col items-center gap-5 md:flex-row">
                  <div
                    className="relative flex h-40 w-40 shrink-0 items-center justify-center"
                    role="img"
                    aria-label={`Product category distribution: ${totalCount} total products`}
                  >
                    <svg viewBox="0 0 140 140" className="h-full w-full">
                      <circle
                        cx="70"
                        cy="70"
                        r={radius}
                        fill="none"
                        stroke="#E2E8F0"
                        strokeWidth="18"
                      />
                      {slices.map((slice) => {
                        const isSelected = selectedCategory === slice.category;
                        const isDimmed = selectedCategory !== "All" && !isSelected;
                        return (
                          <circle
                            key={slice.category}
                            cx="70"
                            cy="70"
                            r={radius}
                            fill="none"
                            stroke={slice.meta.barColor}
                            strokeWidth={isSelected ? "21" : "18"}
                            strokeDasharray={`${slice.length} ${circumference}`}
                            strokeDashoffset={-slice.offset}
                            transform="rotate(-90 70 70)"
                            opacity={isDimmed ? 0.35 : 1}
                            onClick={() =>
                              setSelectedCategory((prev) =>
                                prev === slice.category ? "All" : slice.category
                              )
                            }
                            className="cursor-pointer transition-all duration-300 hover:opacity-90"
                          >
                            <title>{`${slice.category}: ${slice.count} (${slice.pct}%)`}</title>
                          </circle>
                        );
                      })}
                    </svg>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                      <span className="text-2xl font-black leading-none text-[#081A59] tabular-nums">
                        {activeItem ? `${activeItem.pct}%` : totalCount}
                      </span>
                      <span className="mt-1 max-w-[78px] truncate text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        {activeItem ? activeItem.category : "Products"}
                      </span>
                    </div>
                  </div>

                  <div className="grid w-full min-w-0 flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {categoryBreakdown.map((item) => {
                      const isSelected = selectedCategory === item.category;
                      return (
                        <button
                          key={item.category}
                          type="button"
                          onClick={() =>
                            setSelectedCategory((prev) =>
                              prev === item.category ? "All" : item.category
                            )
                          }
                          className={`rounded-xl border p-3 text-left transition ${
                            isSelected
                              ? "border-[#081A59] bg-white shadow-sm ring-2 ring-[#081A59]/10"
                              : "border-slate-200/80 bg-white/85 hover:border-slate-300 hover:bg-white hover:shadow-xs"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: item.meta.barColor }}
                              />
                              <p className="truncate text-xs font-bold text-[#081A59]">
                                {item.category}
                              </p>
                            </div>
                            <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-extrabold text-[#081A59] tabular-nums">
                              {item.pct}%
                            </span>
                          </div>
                          <p className="mt-1.5 pl-4.5 text-[11px] font-medium text-slate-500 tabular-nums">
                            {item.count} product{item.count === 1 ? "" : "s"}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Filter Pills */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {["All", ...categoryBreakdown.map((c) => c.category)].map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-[#081A59] text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <Link
              to="/products"
              state={selectedCategory !== "All" ? { category: selectedCategory } : undefined}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#059669] hover:text-[#047857]"
            >
              <span>Open Full Catalog</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Product Preview List */}
          <div className="mt-4 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100">
            {filteredProducts.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <Package className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-2 text-sm font-semibold text-slate-600">
                  No products match &ldquo;{catalogSearch}&rdquo;
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCatalogSearch("");
                    setSelectedCategory("All");
                  }}
                  className="mt-2 text-xs font-bold text-[#059669] hover:underline"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              filteredProducts.map((product) => {
                const thumb = product.coverImage || product.image?.[0];
                const meta = categoryMeta[product.category];
                const warranty = product.warranty || product.specification?.Warranty || "Standard";
                const material =
                  product.specification?.MeshMaterial ||
                  product.specification?.FrameMaterial ||
                  product.specification?.ProductType ||
                  product.sizes;

                return (
                  <div
                    key={product.id}
                    onClick={() =>
                      navigate("/products", { state: { category: product.category } })
                    }
                    className="group flex cursor-pointer items-center justify-between gap-3 bg-white px-4 py-3 transition hover:bg-slate-50/90"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <img
                        src={thumb ? getBackendAssetUrl(thumb) : "/logo1.jpeg"}
                        alt={product.name}
                        className="h-11 w-11 shrink-0 rounded-xl border border-slate-200/80 bg-slate-50 object-cover"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = "/logo1.jpeg";
                        }}
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-bold text-[#081A59] group-hover:text-[#059669]">
                            {product.name}
                          </p>
                          {product.badge && (
                            <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200/70">
                              {product.badge}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {product.shortDescription}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <div className="hidden text-right sm:block">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ring-1 ${
                            meta?.softBg || "bg-slate-100 text-slate-600 ring-slate-200"
                          }`}
                        >
                          {product.category}
                        </span>
                        <p className="mt-1 text-[11px] font-medium text-slate-400">
                          {material} · {warranty}
                        </p>
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-slate-300 transition group-hover:text-[#081A59]" />
                    </div>
                  </div>
                );
              })
            )}
          </div>
            </>
          )}
        </article>

        {/* Right Column: Quick Actions + Session Card */}
        <div className="flex flex-col gap-6 xl:col-span-4">
          {/* Quick Actions */}
          <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-emerald-300 backdrop-blur-sm">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold tracking-tight text-white sm:text-base">
                    Quick Shortcuts
                  </h3>
                  <p className="text-[11px] text-blue-100/80">
                    Direct access to key pages
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-emerald-400/30 bg-emerald-400/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                6 Tools
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 p-4 sm:p-5">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.label}
                    to={action.path}
                    className={`group flex flex-col justify-between rounded-2xl border p-3.5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${action.cardClass}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-xl shadow-sm transition-transform duration-200 group-hover:scale-105 ${action.iconClass}`}
                      >
                        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                      </span>
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-lg bg-white/90 shadow-2xs ring-1 ring-slate-200/70 transition-colors ${action.arrowClass}`}
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    <div className="mt-3.5">
                      <p className="truncate text-xs font-extrabold text-[#081A59]">
                        {action.label}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500">
                        {action.description}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </article>

          {/* Admin Session & Support */}
          <article className="flex flex-1 flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:p-6">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold tracking-tight text-[#081A59]">
                  Account &amp; Workspace
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200/80">
                  <CheckCircle2 className="h-3 w-3" />
                  Authenticated
                </span>
              </div>

              <div className="mt-4 flex items-center gap-3.5 rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#081A59] to-[#0B3B8C] text-sm font-black text-white shadow-sm">
                  {name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#081A59]">
                    {name}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {email || "Signed-in administrator"}
                  </p>
                  <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-[#059669]">
                    Role: {formattedRole}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 pt-2">
              <Link
                to="/warranty"
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-[#081A59] hover:text-[#081A59]"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#08C98B]" />
                Warranty
              </Link>
              <Link
                to="/faq"
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-[#081A59] hover:text-[#081A59]"
              >
                <FileText className="h-3.5 w-3.5 text-[#38B6FF]" />
                FAQ Guide
              </Link>
            </div>
          </article>
        </div>
      </section>

      {/* Bottom Bento: Featured Products & Installation Gallery */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Highlighted Products */}
        <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:p-6 xl:col-span-7">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-extrabold tracking-tight text-[#081A59]">
                Featured &amp; Best-Selling Products
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Top highlighted systems across the Ozone range
              </p>
            </div>
            <Link
              to="/products"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#059669] hover:underline"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {catalogData.loading ? (
              <p role="status" className="col-span-full py-8 text-center text-sm text-slate-500">
                Loading featured products...
              </p>
            ) : catalogData.error ? (
              <p role="alert" className="col-span-full py-8 text-center text-sm text-rose-700">
                Featured products are unavailable because the catalog could not be loaded.
              </p>
            ) : featuredProducts.length === 0 ? (
              <p className="col-span-full py-8 text-center text-sm text-slate-500">
                No featured products are marked in the catalog.
              </p>
            ) : featuredProducts.map((product) => (
              <div
                key={product.id}
                onClick={() =>
                  navigate("/products", { state: { category: product.category } })
                }
                className="group flex cursor-pointer gap-3.5 rounded-2xl border border-slate-200/75 bg-slate-50/40 p-3.5 transition hover:border-slate-300 hover:bg-white hover:shadow-md"
              >
                <img
                  src={
                    product.coverImage || product.image?.[0]
                      ? getBackendAssetUrl(product.coverImage || product.image?.[0])
                      : "/logo1.jpeg"
                  }
                  alt={product.name}
                  className="h-20 w-20 shrink-0 rounded-xl border border-slate-200/80 bg-white object-cover"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "/logo1.jpeg";
                  }}
                />
                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {product.category}
                      </span>
                      <span className="shrink-0 rounded-full bg-[#081A59] px-2 py-0.5 text-[10px] font-bold text-white">
                        {product.badge}
                      </span>
                    </div>
                    <h4 className="mt-1 truncate text-sm font-bold text-[#081A59] group-hover:text-[#059669]">
                      {product.name}
                    </h4>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {(product.availableColors || []).slice(0, 3).map((color) => (
                      <span
                        key={color}
                        className="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200"
                      >
                        {color}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </article>

        {/* Gallery & Reels Preview */}
        <article className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:p-6 xl:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold tracking-tight text-[#081A59]">
                  Installation Showcase
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {showcaseData.loading
                    ? "Loading live gallery and video data..."
                    : showcaseData.error
                      ? "Gallery and video data unavailable"
                      : `${activeGallery.length} completed photos & ${activeVideos.length} video reels`}
                </p>
              </div>
              <Link
                to="/admin/gallery"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#059669] hover:underline"
              >
                <span>Open Gallery</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {showcaseData.loading ? (
                <div role="status" className="col-span-3 flex items-center justify-center gap-2 py-10 text-xs font-medium text-slate-500">
                  <LoaderCircle className="h-4 w-4 animate-spin text-[#059669]" />
                  Loading gallery...
                </div>
              ) : showcaseData.error ? (
                <div className="col-span-3 flex flex-col items-center justify-center gap-2 py-8 text-center">
                  <p role="alert" className="text-xs font-medium text-rose-700">
                    {showcaseData.error}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowcaseRetry((current) => current + 1)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#081A59] hover:bg-slate-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry
                  </button>
                </div>
              ) : galleryPreview.length === 0 ? (
                <p className="col-span-3 py-10 text-center text-xs text-slate-500">
                  No active gallery photos.
                </p>
              ) : (
                galleryPreview.map((item) => (
                  <Link
                    key={item.id}
                    to="/admin/gallery"
                    className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200/70 bg-slate-100"
                  >
                    <img
                      src={getBackendAssetUrl(item.image)}
                      alt={item.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "/logo1.jpeg";
                      }}
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent p-2 opacity-90 transition group-hover:opacity-100">
                      <p className="truncate text-[10px] font-bold text-white">
                        {item.title}
                      </p>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-2 font-semibold text-slate-600">
              <Film className="h-4 w-4 text-[#38B6FF]" />
              <span>
                {showcaseData.loading
                  ? "Loading video reels..."
                  : showcaseData.error
                    ? "Video reel count unavailable"
                    : `${activeVideos.length} active video reels`}
              </span>
            </div>
            <Link
              to="/"
              className="font-bold text-[#081A59] hover:text-[#059669]"
            >
              View Home →
            </Link>
          </div>
        </article>
      </section>
    </div>
    {viewingQuotation && (
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-3 sm:p-6 print:hidden"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) setViewingQuotation(null);
        }}
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="today-quotation-preview-title"
          className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        >
          <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div>
              <h2
                id="today-quotation-preview-title"
                className="text-lg font-extrabold text-[#081A59]"
              >
                Quotation Preview
              </h2>
              <p className="mt-1 font-mono text-xs font-bold text-slate-500">
                {viewingQuotation.quoteNumber}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setViewingQuotation(null)}
              aria-label="Close quotation preview"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50"
            >
              <X className="h-5 w-5" />
            </button>
          </header>
          <div className="overflow-auto bg-slate-100 p-3 sm:p-6">
            <QuotationPrint quotation={viewingQuotation} preview />
          </div>
          <footer className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4">
            <button
              type="button"
              onClick={() => setViewingQuotation(null)}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                void handlePrintQuotation(viewingQuotation);
                setViewingQuotation(null);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#081A59] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#102E7A]"
            >
              <Printer className="h-4 w-4" />
              Print
            </button>
          </footer>
        </section>
      </div>
    )}
    {printQuotation && <QuotationPrint quotation={printQuotation} />}
    </>
  );
}

export default AdminHome;
