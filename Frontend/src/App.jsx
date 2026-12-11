import { Outlet, useLocation } from "react-router-dom";
import Navbar from "./CommenComponents/Navbar";
import Footer from "./CommenComponents/Footer";
import Seo from "./CommenComponents/Seo";
import "./index.css";

import ScrollToTop from "./CommenComponents/ScrollToTop";
import ScrollNavigator from "./CommenComponents/ScrollNavigator";
import Loader from "./CommenComponents/Loader";
import FloatingActions from "./CommenComponents/FloatingActions";
import TopHeader from "./CommenComponents/TopHeader";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const seoMap = {
  "/": {
    title: "Home",
    description:
      "Ozone Enterprises delivers premium mosquito nets, UPVC systems, balcony screens, window blinds, and custom fitment solutions from Tirupathur, Tamil Nadu.",
    keywords:
      "Ozone Enterprises, mosquito nets, UPVC systems, balcony screens, window blinds, fitment services, installation, maintenance",
    image: "/logo1.jpeg",
    type: "website",
  },
  "/about": {
    title: "About Ozone Enterprises",
    description:
      "Learn about Ozone Enterprises' expertise in mosquito net systems, UPVC installations, and balcony screen fitment solutions.",
    keywords:
      "about Ozone Enterprises, mosquito nets, UPVC systems, fitment solutions, balcony screens",
  },
  "/contact": {
    title: "Contact Ozone Enterprises",
    description:
      "Get in touch with Ozone Enterprises for expert mosquito net installations, UPVC systems, balcony screens and maintenance support.",
    keywords:
      "contact Ozone Enterprises, mosquito net installation contact, UPVC systems support, balcony screens inquiry",
  },
  "/products": {
    title: "Our Products",
    description:
      "Browse Ozone Enterprises' premium range of mosquito nets, UPVC systems, balcony screens, and window blinds crafted for safety and style.",
    keywords:
      "mosquito nets, UPVC systems, balcony screens, window blinds, premium fitment products",
  },
  "/fitment-systems": {
    title: "Fitment Systems",
    description:
      "Discover Ozone Enterprises' advanced fitment systems for windows, doors, balconies, and custom architectural installations.",
    keywords:
      "fitment systems, window fitment, door fitment, balcony enclosures, architectural hardware",
  },
  "/services": {
    title: "Our Services",
    description:
      "Explore Ozone Enterprises' installation, repair, and maintenance services for mosquito screens, UPVC systems, and balcony enclosures.",
    keywords:
      "installation services, maintenance services, mosquito screen repair, UPVC service, balcony installation",
  },
  "/balcony-screens": {
    title: "Balcony Screens",
    description:
      "Protect your balcony with Ozone Enterprises' custom balcony screens designed for airflow, security, and style.",
    keywords:
      "balcony screens, balcony enclosures, mesh balcony protection, custom balcony fitment",
  },
  "/gallery": {
    title: "Gallery",
    description:
      "View Ozone Enterprises' gallery of completed mosquito net, UPVC system, and balcony screen installations.",
    keywords:
      "Ozone gallery, mosquito net installations, UPVC installations, balcony projects",
  },
  "/downloads": {
    title: "Downloads",
    description:
      "Download product brochures, technical specifications, and installation guides from Ozone Enterprises.",
    keywords:
      "product brochures, technical specifications, download manuals, Ozone product guides",
  },
  "/quote": {
    title: "Get a Quote",
    description:
      "Request a custom quote for mosquito nets, UPVC systems, balcony screens, and installation services from Ozone Enterprises.",
    keywords:
      "request quote, custom quote, mosquito net quote, UPVC system quote, balcony screen quote",
  },
  "/warranty": {
    title: "Warranty",
    description:
      "Learn about Ozone Enterprises' warranty coverage and after-sales support for fitment systems and mosquito net products.",
    keywords:
      "warranty, product warranty, service warranty, Ozone care policy",
  },
  "/care-maintenance": {
    title: "Care & Maintenance",
    description:
      "Discover care and maintenance services from Ozone Enterprises to keep your mosquito nets and UPVC systems performing perfectly.",
    keywords:
      "care and maintenance, mosquito net maintenance, UPVC maintenance, balcony maintenance",
  },
  "/faq": {
    title: "FAQ",
    description:
      "Find answers to common questions about Ozone Enterprises' mosquito nets, UPVC systems, installations, and warranty services.",
    keywords:
      "FAQ, frequently asked questions, mosquito net FAQ, UPVC FAQ, service questions",
  },
  "/why-ozone": {
    title: "Why Ozone",
    description:
      "See why customers trust Ozone Enterprises for quality mosquito net systems, balcony screens, UPVC installations and expert fitment.",
    keywords:
      "why Ozone, Ozone Enterprises benefits, trusted fitment partner, premium mosquito nets",
  },
};

function getCleanPath(pathname) {
  return pathname.replace(/\/?$/, "").replace(/\/+/g, "/") || "/";
}

const routeTransition = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
  transition: { duration: 0.35, ease: "easeOut" },
};

function App() {
  const [loading] = useState(false);
  const location = useLocation();
  const currentPath = getCleanPath(location.pathname);
  const seo = seoMap[currentPath] || seoMap["/"];

  if (loading) {
    return <Loader />;
  }

  return (
    <>
      <Seo {...seo} />
      <div className="flex min-h-screen min-w-0 flex-col">
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.05, ease: "easeOut" }}
        >
          <TopHeader />
        </motion.div>

        <Navbar />

        <ScrollToTop />
        <ScrollNavigator />
        <AnimatePresence mode="wait">
          <motion.main
            key={location.pathname}
            {...routeTransition}
            className="relative min-w-0 flex-grow"
          >
            <Outlet />
          </motion.main>
        </AnimatePresence>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1, ease: "easeOut" }}
        >
          <Footer />
        </motion.div>

        <FloatingActions />
      </div>
    </>
  );
}

export default App;