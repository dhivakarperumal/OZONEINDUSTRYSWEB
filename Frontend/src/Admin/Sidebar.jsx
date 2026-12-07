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
  Settings,
  Globe,
  Phone,
  X,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";

/* ================= NAV ITEMS ================= */
const navItems = [
  { path: "/admin", label: "Dashboard", icon: LayoutDashboard },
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
    label: "Sales & Orders",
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
  {
    label: "Services",
    icon: BriefcaseBusiness,
    children: [
      { path: "/services", label: "All Services" },
      { path: "/fitment-systems", label: "Fitment Systems" },
      { path: "/balcony-screens", label: "Balcony Screens" },
      { path: "/care-maintenance", label: "Care & Maintenance" },
    ],
  },
  {
    label: "Gallery",
    icon: Images,
    children: [{ path: "/gallery", label: "View Gallery" }],
  },
  { path: "/quote?from=enquiry", label: "Enquiry", icon: Mail, badge: "3" },
  {
    label: "Reports",
    icon: BarChart3,
    children: [
      { path: "/downloads", label: "Downloads" },
      { path: "/warranty", label: "Warranty" },
    ],
  },
  
  
  
];

/* ================= SIDEBAR ================= */
const Sidebar = ({ isOpen, onClose, collapsed, onToggleCollapse }) => {
  const location = useLocation();
  const isPathActive = (path) => {
    const [pathname, query = ""] = path.split("?");
    return (
      location.pathname === pathname &&
      location.search === (query ? `?${query}` : "")
    );
  };
  const [openMenu, setOpenMenu] = useState(() => {
    const activeMenu = navItems.find((item) =>
      item.children?.some((child) => isPathActive(child.path)),
    );
    return activeMenu?.label || null;
  });

  return (
    <>
      {/* ========== MOBILE OVERLAY ========== */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden
        transition-opacity ${isOpen ? "opacity-100 visible" : "opacity-0 invisible"}`}
      />

      {/* ========== SIDEBAR ========== */}
      <aside
        className={`
        fixed top-0 left-0 z-50 isolate h-full
        bg-gradient-to-b from-[#082B59] via-[#06244D] to-[#041B3B]
        border-r border-white/10 shadow-[12px_0_40px_rgba(4,22,50,0.24)]
        font-sans
        
        flex flex-col transition-all duration-300
        ${isOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0
        ${collapsed ? "w-[min(88vw,20rem)] lg:w-20" : "w-[min(88vw,20rem)] lg:w-72"}
      `}
      >
        {/* ========== LOGO ========== */}
        <div className="relative z-10 overflow-hidden border-b border-white/10 bg-white/[0.025] px-4 py-5">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-br from-emerald-300/10 via-transparent to-amber-300/10" />
          <button
            onClick={onClose}
            aria-label="Close navigation menu"
            className="absolute right-4 top-4 z-10 rounded-full border border-white/20 bg-white/10 p-2 text-white/80 transition-all hover:bg-white/20 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
          <div className={`relative flex ${collapsed ? "justify-center" : "flex-col items-start gap-2"}`}>
            <div className={`flex shrink-0 items-center overflow-hidden rounded-xl bg-white shadow-lg shadow-black/15 ring-1 ring-white/30 ${collapsed ? "h-12 w-12 justify-center p-1" : "h-14 w-full justify-start px-3 py-1"}`}>
              <img
                src={collapsed ? "/logo1.jpeg" : "/logo.png"}
                alt="Ozone Enterprises"
                className={`h-full object-contain ${collapsed ? "w-full" : "w-auto max-w-full"}`}
              />
            </div>
          </div>
        </div>

        {/* ========== NAVIGATION ========== */}
        <nav aria-label="Admin navigation" className="hide-scrollbar relative z-10 flex-1 space-y-1.5 overflow-y-auto px-3 py-5">
          {navItems.map((item) => {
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
                    className={`
                      group flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left transition-all duration-200
                      ${isActive || isOpenMenu
                        ? "border-white/10 bg-white/[0.08] text-white"
                        : "border-transparent text-blue-100/80 hover:border-white/[0.08] hover:bg-white/[0.07] hover:text-white"
                      }
                    `}
                  >
                    <Icon className={`h-5 w-5 shrink-0 transition-colors ${isActive ? "text-[#08C98B]" : "text-blue-100/75 group-hover:text-white"}`} />
                    {!collapsed && (
                      <>
                        <span className="flex-1 text-sm font-semibold tracking-wide">
                          {item.label}
                        </span>
                        {isOpenMenu ? (
                          <ChevronDown className="h-4 w-4 shrink-0 text-blue-100/70" />
                        ) : (
                          <ChevronRight className="h-4 w-4 shrink-0 text-blue-100/70" />
                        )}
                      </>
                    )}
                  </button>

                  {!collapsed && (
                    <div
                      className={`ml-3 space-y-1 overflow-hidden border-l border-white/10 pl-3 transition-all duration-300 ${
                        isOpenMenu ? "max-h-80 py-1 opacity-100" : "max-h-0 opacity-0"
                      }`}
                    >
                      {item.children.map((child) => {
                        const isChildActive = isPathActive(child.path);
                        return (
                          <Link
                            key={child.path}
                            to={child.path}
                            onClick={() => isOpen && onClose()}
                            className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs font-medium tracking-wide transition-colors ${
                              isChildActive
                                ? "bg-white/[0.09] text-white"
                                : "text-blue-100/70 hover:bg-white/[0.06] hover:text-white"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                isChildActive ? "bg-[#08C98B]" : "bg-blue-100/40"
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
                className={`
                  group flex items-center gap-3 rounded-lg border px-4 py-3 transition-all duration-200
                  ${isActive
                    ? "border-white/15 bg-gradient-to-r from-[#08C98B] to-[#00A979] text-white shadow-lg shadow-black/15"
                    : "border-transparent text-blue-100/80 hover:border-white/[0.08] hover:bg-white/[0.07] hover:text-white"
                  }
                `}
              >
                <Icon className={`h-5 w-5 shrink-0 transition-colors ${isActive ? "text-white" : "text-blue-100/75 group-hover:text-white"}`} />
                {!collapsed && (
                  <>
                    <span className="flex-1 text-sm font-semibold tracking-wide">
                      {item.label}
                    </span>
                    {item.badge && (
                      <span className="rounded-full bg-red-500 px-1.5 text-[10px] font-bold leading-4 text-white">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </Link>
            );
          })}
        </nav>

        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-20 overflow-hidden">
          <svg
            viewBox="0 0 300 80"
            preserveAspectRatio="none"
            className="h-full w-full"
          >
            <path
              d="M0 43C39 23 68 19 105 33c40 15 68 39 111 29 38-9 62-31 84-45v63H0Z"
              fill="#078F6A"
            />
            <path
              d="M0 59c29-17 55-22 82-15 35 9 61 30 100 27 47-4 86-25 118-40v49H0Z"
              fill="#08C98B"
            />
          </svg>
        </div>

        {/* ========== COLLAPSE BUTTON ========== */}
        <button
          onClick={onToggleCollapse}
          className="
            hidden lg:flex absolute -right-3 top-1/2 -translate-y-1/2
            w-6 h-6 rounded-full
            bg-white border border-slate-200
            shadow-[0_4px_10px_rgba(0,0,0,0.1)]
            items-center justify-center
            text-emerald-800 transition-all hover:scale-110 hover:text-emerald-950 z-50
          "
        >
          <ChevronLeft
            className={`w-4 h-4 transition-transform ${collapsed ? "rotate-180" : ""
              }`}
          />
        </button>
      </aside>
    </>
  );
};

export default Sidebar;
