import { useState, useRef, useEffect, useMemo } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import {
  Menu,
  Search,
  Bell,
  LogOut,
  ChevronDown,
  Package,
  X,
  Maximize,
  Images,
  Sparkles,
  User,
} from "lucide-react";

import { useAuth } from "../PrivateRouter/authContext";
import api, { getBackendAssetUrl } from "../api";
import usePublicGallery from "../utils/usePublicGallery";

const pageTitles = {
  "/admin": "Dashboard Overview",
  "/admin/reports": "Reports",
  "/admin/profile": "Account Profile",
  "/admin/gallery": "Gallery Management",
  "/admin/customers": "Customers",
  "/admin/contact": "Quick Enquiries",
  "/admin/marketing/banners": "Banner Management",
  "/admin/marketing/videos": "Video Management",
  "/admin/marketing/quotations": "Quotation PDF Preview",
  "/admin/marketing/code-settings": "Code Generation",
  "/admin/quotations": "Quotations",
  "/admin/quote": "New Quotation",
  "/admin/reviews": "Reviews & Ratings",
  "/admin/products": "Product Management",
  "/admin/quotation-products": "Quotation Price List",
  "/admin/products/new": "Add New Product",
  "/admin/categories": "Category Management",
  "/admin/services": "Service Management",
  "/products": "All Products",
  "/fitment-systems": "Fitment Systems",
  "/balcony-screens": "Balcony Screens",
  "/services": "Services",
  "/care-maintenance": "Care & Maintenance",
  "/gallery": "Project Gallery",
  "/quote": "Request a Quote",
  "/contact": "Contact & Enquiries",
  "/downloads": "Downloads & Brochures",
  "/warranty": "Warranty Policy",
  "/faq": "FAQ",
  "/about": "About Ozone",
  "/why-ozone": "Why Ozone",
};

const quickPages = [
  { type: "page", id: "p-products", title: "All Products", subtitle: "Catalog & Specifications", path: "/products" },
  { type: "page", id: "p-fitment", title: "Fitment Systems", subtitle: "Custom window & door frames", path: "/fitment-systems" },
  { type: "page", id: "p-balcony", title: "Balcony Screens", subtitle: "Balcony mesh enclosures", path: "/balcony-screens" },
  { type: "page", id: "p-quote", title: "New Quotation", subtitle: "Customer estimate form", path: "/admin/quote" },
  { type: "page", id: "p-gallery", title: "Project Gallery", subtitle: "Completed installations", path: "/gallery" },
  { type: "page", id: "p-downloads", title: "Downloads", subtitle: "Brochures & guides", path: "/downloads" },
];

const Header = ({ onMenuClick }) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [products, setProducts] = useState([]);
  const [productsError, setProductsError] = useState("");

  const searchInputRef = useRef(null);
  const searchWrapperRef = useRef(null);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const { profileName, role, email, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { gallery } = usePublicGallery();

  useEffect(() => {
    let active = true;
    api.get("/api/products", { auth: false })
      .then(({ data }) => {
        if (!Array.isArray(data?.products)) {
          throw new Error("The products response is invalid.");
        }
        if (active) {
          setProducts(data.products);
          setProductsError("");
        }
      })
      .catch((error) => {
        if (active) {
          setProductsError(error.message || "Unable to load catalog products.");
          console.error("Unable to load products for header search:", error);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const searchableItems = useMemo(() => {
    const productItems = products.map((product) => ({
      type: "product",
      id: `product-${product.productId || product.id}`,
      title: product.name,
      subtitle: product.category,
      meta: product.warranty || product.specification?.Warranty || "Ozone",
      image: getBackendAssetUrl(product.coverImage || product.image?.[0]),
      path: "/products",
      state: { category: product.category },
    }));

    const mediaItems = gallery.map((item) => ({
      type: "gallery",
      id: `gallery-${item.id}`,
      title: item.title,
      subtitle: `${item.category} · Gallery`,
      meta: item.featured ? "Featured" : "Gallery",
      image: getBackendAssetUrl(item.image),
      path: "/gallery",
    }));

    return [...productItems, ...quickPages, ...mediaItems];
  }, [gallery, products]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return searchableItems
      .filter(
        (item) =>
          item.title?.toLowerCase().includes(q) ||
          item.subtitle?.toLowerCase().includes(q) ||
          item.type?.toLowerCase().includes(q)
      )
      .slice(0, 7);
  }, [searchQuery, searchableItems]);

  useEffect(() => {
    if (showSearch && searchInputRef.current) {
      const timer = setTimeout(() => searchInputRef.current?.focus(), 200);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [showSearch]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchWrapperRef.current && !searchWrapperRef.current.contains(event.target)) {
        setShowSearchResults(false);
        if (showSearch && !searchQuery.trim()) {
          setShowSearch(false);
        }
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showSearch, searchQuery]);

  const getPageTitle = () => {
    if (/^\/admin\/products\/[^/]+\/edit$/.test(location.pathname)) {
      return "Edit Product";
    }
    if (pageTitles[location.pathname]) return pageTitles[location.pathname];
    for (const [path, title] of Object.entries(pageTitles)) {
      if (path !== "/admin" && location.pathname.startsWith(`${path}/`)) return title;
    }
    return "Dashboard Overview";
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const handleSearchResultClick = (item) => {
    navigate(item.path, item.state ? { state: item.state } : undefined);
    setSearchQuery("");
    setShowSearchResults(false);
    setShowSearch(false);
  };

  const clearSearch = () => {
    setSearchQuery("");
    setShowSearchResults(false);
  };

  const userName = profileName || "Admin";
  const userRole = role ? role.charAt(0).toUpperCase() + role.slice(1) : "Administrator";

  const statusUpdates = [
    {
      id: "catalog",
      title: productsError ? "Catalog unavailable" : `${products.length} Active Catalog Products`,
      description: productsError || "Mosquito Nets, Doors, Blinds & UPVC Systems",
      to: "/products",
    },
    {
      id: "gallery",
      title: `${gallery.length} Installation Photos`,
      description: "Live showcase items in project gallery",
      to: "/gallery",
    },
    {
      id: "quote",
      title: "Create a New Quotation",
      description: "Open the separated quotation document form",
      to: "/admin/quote",
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 shadow-[0_1px_10px_rgba(8,26,89,0.04)] backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: Mobile Trigger + Title */}
        <div className="flex min-w-0 items-center gap-3.5">
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Open admin navigation"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#081A59] shadow-xs transition hover:border-[#08C98B] hover:text-[#059669] active:scale-95 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-base font-extrabold tracking-tight text-[#081A59] sm:text-xl">
                {getPageTitle()}
              </h1>
              <span className="hidden rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200/80 sm:inline-flex">
                Live
              </span>
            </div>
            <p className="hidden truncate text-xs font-medium text-slate-500 sm:block">
              Ozone Enterprises · Welcome back, <span className="font-semibold text-slate-700">{userName}</span>
            </p>
          </div>
        </div>

        {/* Right: Search & Utility Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Search */}
          <div className="relative flex items-center" ref={searchWrapperRef}>
            <div
              className={`flex items-center transition-all duration-300 ${
                showSearch
                  ? "absolute right-0 top-full z-[100] mt-2 w-[calc(100vw-2rem)] max-w-72 rounded-2xl border border-slate-200 bg-white p-2 opacity-100 shadow-xl md:static md:mr-2 md:mt-0 md:w-72 md:max-w-none md:rounded-none md:border-0 md:bg-transparent md:p-0 md:shadow-none"
                  : "pointer-events-none w-0 overflow-hidden opacity-0"
              }`}
            >
              <div className="relative w-full">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(event) => {
                    setSearchQuery(event.target.value);
                    setShowSearchResults(Boolean(event.target.value.trim()));
                  }}
                  onFocus={() => searchQuery.trim() && setShowSearchResults(true)}
                  placeholder="Search products, gallery, pages..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2 pl-9 pr-8 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={clearSearch}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}

                {showSearchResults && (
                  <div className="absolute left-0 right-0 top-full z-[200] mt-2 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xl">
                    {searchResults.length > 0 ? (
                      <div className="hide-scrollbar max-h-[340px] divide-y divide-slate-100 overflow-y-auto">
                        <div className="bg-slate-50 px-4 py-2">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                            {searchResults.length} Result{searchResults.length > 1 ? "s" : ""}
                          </p>
                        </div>
                        {searchResults.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleSearchResultClick(item)}
                            className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-emerald-50/50"
                          >
                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.title}
                                className="h-9 w-9 shrink-0 rounded-lg border border-slate-100 object-cover bg-slate-50"
                                onError={(e) => {
                                  e.currentTarget.style.display = "none";
                                }}
                              />
                            ) : (
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                                <Package className="h-4 w-4" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <p className="truncate text-xs font-bold text-slate-800">
                                  {item.title}
                                </p>
                                <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-600">
                                  {item.type}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500">
                                {item.subtitle}
                                {item.meta ? ` · ${item.meta}` : ""}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="px-4 py-6 text-center">
                        <Search className="mx-auto mb-2 h-5 w-5 text-slate-300" />
                        <p className="text-xs font-semibold text-slate-500">
                          No matching items found
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowSearch((prev) => !prev);
                if (showSearch) clearSearch();
              }}
              aria-label="Toggle search"
              className={`flex h-10 w-10 items-center justify-center rounded-xl border transition active:scale-95 ${
                showSearch
                  ? "border-[#08C98B] bg-[#08C98B] text-white shadow-sm shadow-emerald-500/20"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-[#081A59]"
              }`}
            >
              <Search className="h-[18px] w-[18px]" />
            </button>
          </div>

          {/* Workspace Updates */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setShowNotifications((prev) => !prev)}
              aria-label="Workspace summary"
              className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition active:scale-95 ${
                showNotifications
                  ? "border-[#081A59] bg-[#081A59] text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-[#081A59]"
              }`}
            >
              <Bell className="h-[18px] w-[18px]" />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#08C98B] ring-2 ring-white" />
            </button>

            {showNotifications && (
              <div className="absolute right-0 z-50 mt-3 w-80 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#08C98B]" />
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#081A59]">
                      Workspace Status
                    </h3>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    Active
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {statusUpdates.map((item) => (
                    <Link
                      key={item.id}
                      to={item.to}
                      onClick={() => setShowNotifications(false)}
                      className="block px-4 py-3 transition hover:bg-slate-50"
                    >
                      <p className="text-xs font-bold text-slate-800">{item.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {item.description}
                      </p>
                    </Link>
                  ))}
                </div>

                <Link
                  to="/gallery"
                  onClick={() => setShowNotifications(false)}
                  className="flex items-center justify-center gap-1.5 border-t border-slate-100 bg-slate-50/70 py-2.5 text-[11px] font-bold text-[#081A59] transition hover:bg-slate-100"
                >
                  <Images className="h-3.5 w-3.5 text-[#08C98B]" />
                  <span>Browse Project Gallery</span>
                </Link>
              </div>
            )}
          </div>

          {/* Fullscreen Toggle */}
          <button
            type="button"
            onClick={() => {
              if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(() => {});
              } else {
                document.exitFullscreen().catch(() => {});
              }
            }}
            title="Toggle Fullscreen"
            aria-label="Toggle fullscreen"
            className="hidden h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-[#081A59] active:scale-95 sm:flex"
          >
            <Maximize className="h-[18px] w-[18px]" />
          </button>

          {/* Profile Menu */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setShowDropdown((prev) => !prev)}
              className={`flex items-center gap-2.5 rounded-xl border px-2.5 py-1.5 transition active:scale-95 ${
                showDropdown
                  ? "border-[#081A59] bg-[#081A59] text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#08C98B] to-[#059669] text-xs font-black text-white shadow-xs">
                {userName.charAt(0).toUpperCase()}
              </div>

              <div className="hidden text-left leading-tight md:block">
                <p
                  className={`text-xs font-bold ${
                    showDropdown ? "text-white" : "text-[#081A59]"
                  }`}
                >
                  {userName}
                </p>
                <p
                  className={`text-[10px] font-semibold uppercase tracking-wider ${
                    showDropdown ? "text-emerald-300" : "text-[#059669]"
                  }`}
                >
                  {userRole}
                </p>
              </div>

              <ChevronDown
                className={`hidden h-3.5 w-3.5 transition-transform duration-200 sm:block ${
                  showDropdown ? "rotate-180 text-white" : "text-slate-400"
                }`}
              />
            </button>

            {showDropdown && (
              <div className="absolute right-0 z-50 mt-3 w-56 overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-2xl">
                <div className="mb-1 border-b border-slate-100 px-3 py-2.5">
                  <p className="truncate text-sm font-bold text-[#081A59]">
                    {userName}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {email || "Administrator Account"}
                  </p>
                </div>

                <Link
                  to="/admin/profile"
                  onClick={() => setShowDropdown(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-emerald-50/70 hover:text-[#081A59]"
                >
                  <User className="h-4 w-4 text-[#08C98B]" />
                  Profile
                </Link>

                <div className="my-1 border-t border-slate-100" />

                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
