import { lazy } from "react";

export const Login = lazy(() => import("../Auth/Login.jsx"));
export const AdminLayout = lazy(() => import("../Admin/AdminPanel.jsx"));
export const AdminHome = lazy(() => import("../Admin/AdminHome.jsx"));
export const AdminProfile = lazy(() => import("../Admin/AdminProfile.jsx"));
export const AdminGallery = lazy(() => import("../Admin/Gallerys/Gallery.jsx"));
export const AdminProducts = lazy(() =>
  import("../Admin/Products/Products.jsx"),
);
export const QuotationProducts = lazy(() =>
  import("../Admin/Quotation/QuotationProducts.jsx"),
);
export const AdminReviews = lazy(() => import("../Admin/Customers/Customer.jsx"));
export const CustomerManagement = lazy(() =>
  import("../Admin/Customers/CustomerManagement.jsx"),
);
export const ContactInbox = lazy(() =>
  import("../Admin/Customers/ContactInbox.jsx"),
);
export const AdminReports = lazy(() => import("../Admin/AdminReports.jsx"));
export const ProductFormPage = lazy(() =>
  import("../Admin/Products/ProductFormPage.jsx"),
);
export const ProductDetailsPage = lazy(() =>
  import("../Admin/Products/ProductDetailsPage.jsx"),
);
export const AdminCategories = lazy(() =>
  import("../Admin/Categories/Categories.jsx"),
);
export const AllServices = lazy(() =>
  import("../Admin/ServicesList/AllServices.jsx"),
);
export const BannerManagement = lazy(() =>
  import("../Admin/Marketing/BannerManagement.jsx"),
);
export const VideoManagement = lazy(() =>
  import("../Admin/Marketing/VideoManagement.jsx"),
);
export const BusinessDocuments = lazy(() =>
  import("../Admin/Marketing/BusinessDocuments.jsx"),
);
export const CodeSettings = lazy(() =>
  import("../Admin/Marketing/CodeSettings.jsx"),
);
export const NewQuotation = lazy(() =>
  import("../Admin/Quotation/NewQuotation.jsx"),
);
export const QuotationsList = lazy(() =>
  import("../Admin/Quotation/QuotationsList.jsx"),
);
export const Home = lazy(() => import("../Home/Home.jsx"));
export const About = lazy(() => import("../Home/About.jsx"));
export const ContactUs = lazy(() => import("../Home/ContactUs.jsx"));
export const Products = lazy(() => import("../Pages/Products.jsx"));
export const FitmentSystems = lazy(() =>
  import("../Pages/FitmentSystems.jsx"),
);
export const Services = lazy(() => import("../Pages/Services.jsx"));
export const BalconyScreens = lazy(() =>
  import("../Pages/BalconyScreens.jsx"),
);
export const Gallery = lazy(() => import("../Pages/Gallery.jsx"));
export const Downloads = lazy(() => import("../Pages/Downloads.jsx"));
export const Quote = lazy(() => import("../Pages/Quote.jsx"));
export const Warranty = lazy(() => import("../Pages/Warranty.jsx"));
export const CareMaintenance = lazy(() =>
  import("../Pages/CareMaintenance.jsx"),
);
export const FAQ = lazy(() => import("../Pages/FAQ.jsx"));
export const WhyOzone = lazy(() => import("../Pages/WhyOzone.jsx"));
export const NotFound = lazy(() => import("../Pages/NotFound.jsx"));
