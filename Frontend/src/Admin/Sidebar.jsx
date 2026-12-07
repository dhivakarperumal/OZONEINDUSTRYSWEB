import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  UsersRound,
  BriefcaseBusiness,
  Images,
  Mail,
  BarChart3,
  ExternalLink,
  X,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  ShieldCheck,
} from "lucide-react";

const navSections = [
  {
    title: "Overview",
    items: [
      { path: "/admin", label: "Dashboard", icon: LayoutDashboard },
    ],
  },
  {
    title: "Catalog & Solutions",
    items: [
      {
        label: "Products",
        icon: Package,
        children: [
          { path: "/products", label: "All Products" },
          { path: "/fitment-systems", label: "Fitment Systems" },
          { path: "/balcony-screens", label: "Balcony Screens" },
        ],
      },
      {
        label: "Services",
        icon: BriefcaseBusiness,
        children: [
          { path: "/services", label: "All Services" },
          { path: "/care-maintenance", label: "Care & Maintenance" },
          { path: "/why-ozone", label: "Why Ozone" },
        ],
      },
      {
        label: "Gallery & Media",
        icon: Images,
        children: [{ path: "/gallery", label: "Project Gallery" }],
      },
    ],
  },
  {
    title: "Sales & Support",
    items: [
      {
        label: "Sales & Quotes",
        icon: ShoppingCart,
        children: [
          { path: "/quote?from=sales", label: "Request a Quote" },
          { path: "/contact?from=sales", label: "Contact Sales" },
        ],
      },
      {
        label: "Customers",
        icon: UsersRound,
        children: [
          { path: "/contact?from=customers", label: "Customer Enquiries" },
          { path: "/about", label: "About Ozone" },
        ],
      },
      { path: "/quote?from=enquiry", label: "Quick Enquiry", icon: Mail },
      {
        label: "Resources",
        icon: BarChart3,
        children: [
          { path: "/downloads", label: "Downloads & Brochures" },
          { path: "/warranty", label: "Warranty Policy" },
          { path: "/faq", label: "FAQ" },
        ],
      },
    ],
  },
];

const Sidebar = ({ isOpen, onClose, collapsed, onToggleCollapse }) => {
  const location = useLocation();

  const isPathActive = (path) => {
    const [pathname, query = ""] = path.split("?");
    if (query) {
      return location.pathname === pathname && location.search === `?${query}`;
    }
    return location.pathname === pathname;
  };

  const [openMenu, setOpenMenu] = useState(() => {
    for (const section of navSections) {
      const match = section.items.find((item) =>
        item.children?.some((child) => isPathActive(child.path))
      );
      if (match) return match.label;
    }
    return "Products";
  });

  return (
    <>
      {/* Mobile Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm transition-opacity lg:hidden ${
          isOpen ? "visible opacity-100" : "invisible opacity-0"
        }`}
      />

      {/* Sidebar Shell */}
      <aside
        className={`fixed left-0 top-0 z-50 flex h-full flex-col border-r border-white/10 bg-gradient-to-b from-[#061844] via-[#082558] to-[#041536] font-sans shadow-[12px_0_40px_rgba(4,18,48,0.28)] transition-all duration-300 lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } ${
          collapsed
            ? "w-[min(86vw,19.5rem)] lg:w-20"
            : "w-[min(86vw,19.5rem)] lg:w-72"
        }`}
      >
        {/* Brand Header */}
        <div className="relative flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-4 py-4">
          <Link
            to="/admin"
            onClick={() => isOpen && onClose()}
            className={`flex items-center overflow-hidden rounded-xl bg-white shadow-md ring-1 ring-white/20 transition-all ${
              collapsed
                ? "mx-auto h-11 w-11 justify-center p-1"
                : "h-12 w-full justify-start px-3 py-1.5"
            }`}
          >
            <img
              src={collapsed ? "/logo1.jpeg" : "/logo.png"}
              alt="Ozone Enterprises"
              className={`h-full object-contain ${
                collapsed ? "w-full rounded-lg" : "w-auto max-w-full"
              }`}
            />
          </Link>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="ml-2 rounded-lg border border-white/15 bg-white/10 p-2 text-white/80 transition hover:bg-white/20 hover:text-white lg:hidden"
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
                            setOpenMenu(isOpenMenu ? null : item.label);
                          }}
                          className={`group flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-all duration-200 ${
                            isActive || isOpenMenu
                              ? "bg-white/[0.09] text-white"
                              : "text-blue-100/75 hover:bg-white/[0.06] hover:text-white"
                          }`}
                        >
                          <Icon
                            className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                              isActive
                                ? "text-[#08C98B]"
                                : "text-blue-200/70 group-hover:text-white"
                            }`}
                          />
                          {!collapsed && (
                            <>
                              <span className="flex-1 text-[13px] font-semibold tracking-wide">
                                {item.label}
                              </span>
                              {isOpenMenu ? (
                                <ChevronDown className="h-4 w-4 shrink-0 text-blue-200/60" />
                              ) : (
                                <ChevronRight className="h-4 w-4 shrink-0 text-blue-200/60" />
                              )}
                            </>
                          )}
                        </button>

                        {!collapsed && (
                          <div
                            className={`ml-4 space-y-1 overflow-hidden border-l border-white/10 pl-3 transition-all duration-300 ${
                              isOpenMenu
                                ? "max-h-72 py-1 opacity-100"
                                : "max-h-0 opacity-0"
                            }`}
                          >
                            {item.children.map((child) => {
                              const isChildActive = isPathActive(child.path);
                              return (
                                <Link
                                  key={child.path}
                                  to={child.path}
                                  onClick={() => isOpen && onClose()}
                                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                                    isChildActive
                                      ? "bg-[#08C98B]/15 text-[#6EE7B7]"
                                      : "text-blue-100/70 hover:bg-white/[0.06] hover:text-white"
                                  }`}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${
                                      isChildActive
                                        ? "bg-[#08C98B]"
                                        : "bg-blue-200/35"
                                    }`}
                                  />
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
                      onClick={() => isOpen && onClose()}
                      className={`group flex items-center gap-3 rounded-xl px-3.5 py-2.5 transition-all duration-200 ${
                        isActive
                          ? "bg-gradient-to-r from-[#08C98B] to-[#059669] text-white shadow-lg shadow-emerald-950/30"
                          : "text-blue-100/75 hover:bg-white/[0.06] hover:text-white"
                      }`}
                    >
                      <Icon
                        className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                          isActive
                            ? "text-white"
                            : "text-blue-200/70 group-hover:text-white"
                        }`}
                      />
                      {!collapsed && (
                        <span className="flex-1 text-[13px] font-semibold tracking-wide">
                          {item.label}
                        </span>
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
          className="absolute -right-3 top-20 z-50 hidden h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-[#082B59] shadow-md transition hover:scale-110 hover:text-[#059669] lg:flex"
        >
          <ChevronLeft
            className={`h-3.5 w-3.5 transition-transform ${
              collapsed ? "rotate-180" : ""
            }`}
          />
        </button>
      </aside>
    </>
  );
};

export default Sidebar;
