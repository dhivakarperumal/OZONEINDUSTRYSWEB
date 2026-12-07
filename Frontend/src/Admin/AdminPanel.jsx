import { useState, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";

const AdminLayout = () => {
  const { pathname } = useLocation();
  const hideFooter = pathname.startsWith("/admin/tack-orders");
  const mainPadding =
    pathname === "/admin/tack-orders"
      ? "p-2"
      : "p-4 sm:p-6 lg:p-8";

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isLargeScreen, setIsLargeScreen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    const handleResize = () => {
      const isLg = window.innerWidth >= 1024;
      setIsLargeScreen(isLg);
      if (isLg) setSidebarOpen(false);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div className="admin-root flex min-h-screen bg-[#F4F7FB] text-slate-900">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
      />

      <div
        className={`flex min-h-screen min-w-0 flex-1 flex-col transition-all duration-300 ease-in-out ${
          isLargeScreen ? (sidebarCollapsed ? "lg:ml-20" : "lg:ml-72") : ""
        }`}
      >
        <Header onMenuClick={() => setSidebarOpen(true)} />

        <main className={`admin-main flex-1 overflow-y-auto ${mainPadding}`}>
          <div className="mx-auto w-full max-w-[1440px]">
            <Outlet />
          </div>
        </main>

        {!hideFooter && (
          <footer className="mt-auto border-t border-slate-200/80 bg-white/80 px-6 py-4 backdrop-blur-sm">
            <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-2 text-xs font-medium text-slate-500 sm:flex-row">
              <span>
                © {new Date().getFullYear()} Ozone Enterprises. Admin Workspace.
              </span>
              <span className="text-slate-400">
                Powered by Q-Techx Solutions
              </span>
            </div>
          </footer>
        )}
      </div>
    </div>
  );
};

export default AdminLayout;
