import { StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import emailjs from "@emailjs/browser";

import "./index.css";
import App from "./App.jsx";
import Login from "./Auth/Login.jsx";
import AdminLayout from "./Admin/AdminPanel.jsx";
import AdminHome from "./Admin/AdminHome.jsx";
import AdminProfile from "./Admin/AdminProfile.jsx";
import AdminGallery from "./Admin/Gallerys/Gallery.jsx";
import AdminProducts from "./Admin/Products/Products.jsx";
import QuotationProducts from "./Admin/Quotation/QuotationProducts.jsx";
import AdminReviews from "./Admin/Customers/Customer.jsx";
import CustomerManagement from "./Admin/Customers/CustomerManagement.jsx";
import ContactInbox from "./Admin/Customers/ContactInbox.jsx";
import AdminReports from "./Admin/AdminReports.jsx";
import ProductFormPage from "./Admin/Products/ProductFormPage.jsx";
import ProductDetailsPage from "./Admin/Products/ProductDetailsPage.jsx";
import AdminCategories from "./Admin/Categories/Categories.jsx";
import AllServices from "./Admin/ServicesList/AllServices.jsx";
import BannerManagement from "./Admin/Marketing/BannerManagement.jsx";
import VideoManagement from "./Admin/Marketing/VideoManagement.jsx";
import BusinessDocuments from "./Admin/Marketing/BusinessDocuments.jsx";
import CodeSettings from "./Admin/Marketing/CodeSettings.jsx";
import NewQuotation from "./Admin/Quotation/NewQuotation.jsx";
import QuotationsList from "./Admin/Quotation/QuotationsList.jsx";
import AuthProvider from "./PrivateRouter/AuthContext.jsx";
import RequireRole from "./PrivateRouter/RequireRole.jsx";

const EMAILJS_PUBLIC_KEY = "4hcGirIm9Zp7LTKFV";
emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
import Loader from "./CommenComponents/Loader.jsx";
import Home from "./Home/Home.jsx";
import About from "./Home/About.jsx";
import ContactUs from "./Home/ContactUs.jsx";
import Products from "./Pages/Products.jsx";
import FitmentSystems from "./Pages/FitmentSystems.jsx";
import Services from "./Pages/Services.jsx";
import BalconyScreens from "./Pages/BalconyScreens.jsx";
import Gallery from "./Pages/Gallery.jsx";
import Downloads from "./Pages/Downloads.jsx";
import Quote from "./Pages/Quote.jsx";
import Warranty from "./Pages/Warranty.jsx";
import CareMaintenance from "./Pages/CareMaintenance.jsx";
import FAQ from "./Pages/FAQ.jsx";
import WhyOzone from "./Pages/WhyOzone.jsx";
import NotFound from "./Pages/NotFound.jsx";
const router = createBrowserRouter([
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
]);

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
