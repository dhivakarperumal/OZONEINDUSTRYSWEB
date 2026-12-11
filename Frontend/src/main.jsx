import { StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  createBrowserRouter,
  createHashRouter,
  RouterProvider,
} from "react-router-dom";
import { Toaster } from "react-hot-toast";
import "./index.css";
import App from "./App.jsx";
import AuthProvider from "./PrivateRouter/AuthContext.jsx";
import RequireRole from "./PrivateRouter/RequireRole.jsx";
import Loader from "./CommenComponents/Loader.jsx";
import {
  About,
  AdminCategories,
  AdminGallery,
  AdminHome,
  AdminLayout,
  AdminProducts,
  AdminProfile,
  AdminReports,
  AdminReviews,
  AllServices,
  BalconyScreens,
  BannerManagement,
  BusinessDocuments,
  CareMaintenance,
  CodeSettings,
  ContactInbox,
  ContactUs,
  CustomerManagement,
  Downloads,
  FAQ,
  FitmentSystems,
  Gallery,
  Home,
  Login,
  NewQuotation,
  NotFound,
  ProductDetailsPage,
  ProductFormPage,
  Products,
  QuotationProducts,
  QuotationsList,
  Quote,
  Services,
  VideoManagement,
  Warranty,
  WhyOzone,
} from "./routes/lazyComponents.jsx";
const routes = [
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/admin",
    element: (
      <RequireRole role="admin">
        <AdminLayout />
      </RequireRole>
    ),
    children: [
      { index: true, element: <AdminHome /> },
      { path: "reports", element: <AdminReports /> },
      { path: "products", element: <AdminProducts /> },
      { path: "quotation-products", element: <QuotationProducts /> },
      { path: "products/new", element: <ProductFormPage /> },
      { path: "products/:id", element: <ProductDetailsPage /> },
      { path: "products/:id/edit", element: <ProductFormPage /> },
      { path: "categories", element: <AdminCategories /> },
      { path: "services", element: <AllServices /> },
      { path: "gallery", element: <AdminGallery /> },
      { path: "customers", element: <CustomerManagement /> },
      { path: "contact", element: <ContactInbox /> },
      { path: "quotations", element: <QuotationsList /> },
      { path: "quote", element: <NewQuotation /> },
      { path: "marketing/banners", element: <BannerManagement /> },
      { path: "marketing/videos", element: <VideoManagement /> },
      { path: "marketing/quotations", element: <BusinessDocuments /> },
      { path: "marketing/code-settings", element: <CodeSettings /> },
      { path: "reviews", element: <AdminReviews /> },
      { path: "profile", element: <AdminProfile /> },
      { path: "*", element: <NotFound /> },
    ],
  },
  {
    path: "/",
    element: <App />,
    // errorElement: <ErrorPage />,
    children: [
      { index: true, element: <Home /> },
      { path: "about", element: <About /> },
      { path: "contact", element: <ContactUs /> },
      { path: "products", element: <Products /> },
      { path: "fitment-systems", element: <FitmentSystems /> },
      { path: "services", element: <Services /> },
      { path: "balcony-screens", element: <BalconyScreens /> },
      { path: "gallery", element: <Gallery /> },
      { path: "downloads", element: <Downloads /> },
      { path: "quote", element: <Quote /> },
      { path: "warranty", element: <Warranty /> },
      { path: "care-maintenance", element: <CareMaintenance /> },
      { path: "faq", element: <FAQ /> },
      { path: "why-ozone", element: <WhyOzone /> },
      { path: "*", element: <NotFound /> },
    ],
  },
];

const router = window.location.hash.startsWith("#/")
  ? createHashRouter(routes)
  : createBrowserRouter(routes);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Suspense fallback={<Loader />}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </Suspense>

    <Toaster
      position="top-left"
      reverseOrder={false}
      toastOptions={{
        duration: 3000,
      }}
    />
  </StrictMode>
);
