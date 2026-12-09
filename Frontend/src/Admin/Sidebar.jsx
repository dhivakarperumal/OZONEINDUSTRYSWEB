import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  BriefcaseBusiness,
  Images,
  BarChart3,
  ExternalLink,
  X,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  ShieldCheck,
  Tags,
  FileText,
  Phone,
  List,
  Clock3,
  ArrowLeftRight,
  CheckCircle2,
  XCircle,
  Users,
  Star,
  Megaphone,
  Video,
  CircleDollarSign,
  Hash,
} from "lucide-react";

const navSections = [
  {
    title: "Overview",
    items: [
      { path: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { path: "/admin/reports", label: "Reports", icon: BarChart3 },
    ],
  },
   {
    title: "Sales & Support",
    items: [
      {
        label: "Sales & Quotes",
        icon: ShoppingCart,
        children: [
          { path: "/admin/quote", label: "Add Quotation", icon: FileText },
          { path: "/admin/quotations?status=All", label: "Quotation List All", icon: List },
          { path: "/admin/quotations?status=Pending", label: "Pending Quotations", icon: Clock3 },
          { path: "/admin/quotations?status=Converted", label: "Converted Quotations", icon: ArrowLeftRight },
          { path: "/admin/quotations?status=Completed", label: "Completed Quotations", icon: CheckCircle2 },
          { path: "/admin/quotations?status=Cancelled", label: "Cancelled Quotations", icon: XCircle },
          
          // { path: "/admin/contact?from=sales", label: "Contact Sales", icon: Phone },
        ],
      },
      { path: "/admin/customers", label: "Customers", icon: Users },

      // { path: "/admin/contact", label: "Quick Enquiry", icon: Mail },
    ],
  },
  {
    title: "Catalog & Solutions",
    items: [
      {
        label: "Products",
        icon: Package,
        children: [
          { path: "/admin/products", label: "All Products", icon: Package },
          { path: "/admin/quotation-products", label: "QutationPro Price", icon: CircleDollarSign },
          { path: "/admin/categories", label: "Categories", icon: Tags },
        ],
      },
      {
        path: "/admin/services",
        label: "Services",
        icon: BriefcaseBusiness,
      },
      {
        path: "/admin/gallery",
        label: "Gallery & Media",
        icon: Images,
      },
    ],
  },
  {
    title: "Marketing",
    items: [
      {
        label: "Marketing",
        icon: Megaphone,
        children: [
          { path: "/admin/marketing/banners", label: "Banners", icon: Images },
          { path: "/admin/marketing/videos", label: "Videos", icon: Video },
          { path: "/admin/marketing/quotations", label: "Quotation PDF Preview", icon: FileText },
          { path: "/admin/marketing/code-settings", label: "Code Settings", icon: Hash },
          { path: "/admin/reviews", label: "Reviews & Ratings", icon: Star },
        ],
      },
    ],
  },
 
];

const normalizePath = (value) => value.replace(/\/+$/, "") || "/";

const Sidebar = ({ isOpen, onClose, collapsed, onToggleCollapse }) => {
  const location = useLocation();

  const isPathActive = (path) => {
    const [rawPathname, query = ""] = path.split("?");
    const currentPathname = normalizePath(location.pathname);
    const targetPathname = normalizePath(rawPathname);

    if (query) {
      if (targetPathname === "/admin/quotations" && query === "status=All") {
        return (
          currentPathname === targetPathname &&
          (!location.search || location.search === `?${query}`)
        );
      }
      return currentPathname === targetPathname && location.search === `?${query}`;
    }
    if (targetPathname.startsWith("/admin/")) {
      return (
        currentPathname === targetPathname ||
        currentPathname.startsWith(`${targetPathname}/`)
      );
    }
    return currentPathname === targetPathname && !location.search;
  };

  const activeMenu = (() => {
    for (const section of navSections) {
      const match = section.items.find((item) =>
        item.children?.some((child) => isPathActive(child.path))
      );
      if (match) return match.label;
    }
    return null;
  })();
  const routeKey = `${location.pathname}${location.search}`;
  const [menuOverride, setMenuOverride] = useState(null);
  const openMenu = menuOverride?.routeKey === routeKey ? menuOverride.label : activeMenu;

  return (
    <>
      {/* Mobile Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm transition-opacity lg:hidden ${isOpen ? "visible opacity-100" : "invisible opacity-0"
          }`}
      />

      {/* Sidebar Shell */}
      <aside
        className={`fixed left-0 top-0 z-50 flex h-full flex-col border-r border-white/10 bg-gradient-to-b from-[#061844] via-[#082558] to-[#041536] font-sans shadow-[12px_0_40px_rgba(4,18,48,0.28)] transition-all duration-300 lg:translate-x-0 ${isOpen ? "translate-x-0" : "-translate-x-full"
          } ${collapsed
            ? "w-[min(86vw,19.5rem)] lg:w-20"
            : "w-[min(86vw,19.5rem)] lg:w-72"
          }`}
      >
        {/* Brand Header */}
        <div className="relative flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-white/[0.04] to-transparent px-4 py-4">
          <Link
            to="/admin"
            onClick={() => isOpen && onClose()}
            className={`group flex items-center transition-all ${collapsed ? "mx-auto justify-center" : "min-w-0 flex-1 gap-3.5"
              }`}
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1 shadow-[0_6px_18px_rgba(0,0,0,0.28)] ring-2 ring-[#38B6FF]/35 transition-transform duration-200 group-hover:scale-105 group-hover:ring-[#08C98B]/60">
              <img
                src="/icon.jpeg"
                alt="Ozone Enterprises"
                className="h-full w-full rounded-lg object-contain"
              />
            </div>

            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-[17px] font-black leading-none tracking-[0.14em] text-white">
                  OZONE
                </p>
                <p className="mt-1.5 truncate text-[10px] font-bold uppercase leading-none tracking-[0.26em] text-[#08C98B]">
                  Enterprises
                </p>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="ml-2 shrink-0 rounded-lg border border-white/15 bg-white/10 p-2 text-white/80 transition hover:bg-white/20 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav
          aria-label="Admin navigation"
          className="hide-scrollbar flex-1 space-y-5 overflow-y-auto px-3 py-5"
        >
          {navSections.map((section) => (
            <div key={section.title} className="space-y-1.5">
              {!collapsed && (
                <p className="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-sky-200/45">
                  {section.title}
                </p>
              )}

              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isOpenMenu = openMenu === item.label;
                  const isActive = item.children
                    ? item.children.some((child) => isPathActive(child.path))
                    : isPathActive(item.path);

                  if (item.children) {
                    return (
                      <div key={item.label} className="space-y-1">
                        <button
                          type="button"
                          title={collapsed ? item.label : undefined}
                          aria-expanded={isOpenMenu}
                          onClick={() => {
                            if (collapsed) onToggleCollapse();
                            setMenuOverride({
                              routeKey,
                              label: isOpenMenu ? null : item.label,
                            });
                          }}
                          className={`group relative flex w-full items-center rounded-xl border py-2.5 text-left transition-all duration-200 ${collapsed ? "justify-center px-2" : "gap-3 px-3"
                            } ${isActive
                              ? "border-[#08C98B]/40 bg-gradient-to-r from-[#08C98B]/20 via-[#08C98B]/10 to-white/[0.04] text-white shadow-[0_6px_18px_rgba(8,201,139,0.14)]"
                              : isOpenMenu
                                ? "border-white/10 bg-white/[0.07] text-white"
                                : "border-transparent text-blue-100/75 hover:border-white/[0.06] hover:bg-white/[0.05] hover:text-white"
                            }`}
                        >
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-[#08C98B] shadow-[0_0_10px_#08C98B]"
                            />
                          )}

                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all duration-200 ${isActive
                                ? "bg-[#08C98B] text-[#04241C] shadow-sm shadow-emerald-950/30"
                                : isOpenMenu
                                  ? "bg-white/10 text-white"
                                  : "bg-white/[0.04] text-blue-200/75 group-hover:bg-white/10 group-hover:text-white"
                              }`}
                          >
                            <Icon className="h-[17px] w-[17px]" />
                          </span>

                          {!collapsed && (
                            <>
                              <span className="flex-1 text-[13px] font-semibold tracking-wide">
                                {item.label}
                              </span>
                              {isOpenMenu ? (
                                <ChevronDown className="h-4 w-4 shrink-0 text-blue-200/70" />
                              ) : (
                                <ChevronRight className="h-4 w-4 shrink-0 text-blue-200/50 transition-transform group-hover:translate-x-0.5" />
                              )}
                            </>
                          )}
                        </button>

                        {!collapsed && (
                          <div
                            className={`ml-5 mr-3 space-y-1 overflow-hidden pl-3 transition-all duration-300 ${isOpenMenu
                                ? "max-h-72 py-1 opacity-100"
                                : "max-h-0 opacity-0"
                              }`}
                          >
                            {item.children.map((child) => {
                              const isChildActive = isPathActive(child.path);
                              const ChildIcon = child.icon;
                              return (
                                <Link
                                  key={child.path}
                                  to={child.path}
                                  aria-current={isChildActive ? "page" : undefined}
                                  onClick={() => isOpen && onClose()}
                                  className={`flex min-h-11 items-center gap-2.5 rounded-lg px-4 py-2.5 text-xs transition-all ${isChildActive
                                      ? "bg-[#08C98B]/20 font-semibold text-white ring-1 ring-[#08C98B]/40"
                                      : "font-medium text-blue-100/70 hover:bg-white/[0.06] hover:text-white"
                                    }`}
                                >
                                    {ChildIcon && (
                                      <ChildIcon
                                        aria-hidden="true"
                                        className={`h-3.5 w-3.5 shrink-0 ${
                                          isChildActive ? "text-[#08C98B]" : "text-blue-200/55"
                                        }`}
                                      />
                                    )}
                                  {child.label}
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  }

                  return (
                    <Link
                      key={item.label}
                      to={item.path}
                      title={collapsed ? item.label : undefined}
                      aria-current={isActive ? "page" : undefined}
                      onClick={() => isOpen && onClose()}
                      className={`group relative flex items-center rounded-xl border py-2.5 transition-all duration-200 ${collapsed ? "justify-center px-2" : "gap-3 px-3"
                        } ${isActive
                          ? "border-[#08C98B]/45 bg-gradient-to-r from-[#08C98B]/25 via-[#08C98B]/12 to-white/[0.05] text-white shadow-[0_8px_22px_rgba(8,201,139,0.18)]"
                          : "border-transparent text-blue-100/75 hover:border-white/[0.06] hover:bg-white/[0.05] hover:text-white"
                        }`}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-[#08C98B] shadow-[0_0_12px_#08C98B]"
                        />
                      )}

                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all duration-200 ${isActive
                            ? "bg-[#08C98B] text-[#04241C] shadow-md shadow-emerald-950/30"
                            : "bg-white/[0.04] text-blue-200/75 group-hover:bg-white/10 group-hover:text-white"
                          }`}
                      >
                        <Icon className="h-[17px] w-[17px]" />
                      </span>

                      {!collapsed && (
                        <>
                          <span className="flex-1 text-[13px] font-semibold tracking-wide">
                            {item.label}
                          </span>
                          {isActive && (
                            <span className="h-2 w-2 rounded-full bg-[#08C98B] shadow-[0_0_8px_#08C98B]" />
                          )}
                        </>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom Workspace Card */}
        <div className="border-t border-white/10 p-3">
          {!collapsed ? (
            <div className="rounded-xl border border-white/10 bg-white/[0.05] p-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#08C98B]/20 text-[#34D399]">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-white">
                    Ozone Admin Portal
                  </p>
                  <p className="truncate text-[10px] text-blue-200/65">
                    Tirupathur · Fitment Systems
                  </p>
                </div>
              </div>
              <Link
                to="/"
                onClick={() => isOpen && onClose()}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
              >
                <span>Open Public Website</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <Link
              to="/"
              title="Open Public Website"
              className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-[#08C98B]"
            >
              <ExternalLink className="h-4 w-4" />
            </Link>
          )}
        </div>

        {/* Desktop Collapse Toggle */}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute -right-3 top-1/2 z-50 hidden h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-[#082B59] shadow-md transition hover:scale-110 hover:text-[#059669] lg:flex"
        >
          <ChevronLeft
            className={`h-3.5 w-3.5 transition-transform ${collapsed ? "rotate-180" : ""
              }`}
          />
        </button>
      </aside>
    </>
  );
};

export default Sidebar;
