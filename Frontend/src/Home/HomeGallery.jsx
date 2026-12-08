import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, X } from "lucide-react";
import { getBackendAssetUrl } from "../api";
import usePublicGallery from "../utils/usePublicGallery";

const fallbackColors = [
  "from-[#0c5940] to-[#094230]",
  "from-[#081A59] to-[#13328D]",
  "from-[#13328D] to-[#38B6FF]",
  "from-[#0c5940] to-[#38B6FF]",
  "from-[#081A59] to-[#0c5940]",
  "from-[#38B6FF] to-[#13328D]",
  "from-[#0c5940] to-[#081A59]",
];

const HomeGallery = () => {
  const [lightbox, setLightbox] = useState(null);
  const { gallery, loading, error } = usePublicGallery();
  const categories = [...new Set(gallery.map((item) => item.category))];
  const preferredSpanByCategory = { Blinds: "tall", "UPVC Systems": "wide" };
  const categoryCards = categories
    .map((category) => {
      const preferredSpan = preferredSpanByCategory[category];
      return (
        (preferredSpan &&
          gallery.find(
            (item) => item.category === category && item.span === preferredSpan,
          )) ||
        gallery.find((item) => item.category === category && item.featured) ||
        gallery.find((item) => item.category === category)
      );
    })
    .sort((first, second) => {
      const spanOrder = { tall: 0, large: 0, wide: 1 };
      return (spanOrder[first.span] ?? 2) - (spanOrder[second.span] ?? 2);
    });

  // Close on Escape key
  useEffect(() => {
    const handleKey = (e) => { if (e.key === "Escape") setLightbox(null); };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  return (
    <section className="py-20 bg-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 mb-10">
          <div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#e6f4ed] border border-[#0c5940]/20 mb-4">
              <span className="w-2 h-2 rounded-full bg-[#0c5940] animate-pulse"></span>
              <span className="text-xs font-black tracking-widest text-[#0c5940] uppercase">Our Gallery</span>
            </div>
            <h2 className="text-4xl sm:text-5xl font-black text-[var(--primary)] leading-tight">
              Our Work Speaks <br />
              <span
                className="text-transparent bg-clip-text font-bold"
                style={{
                  backgroundImage:
                    "linear-gradient(90deg, #0c5940 0%, #0ea5e9 45%, #22c55e 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  WebkitTextStroke: "0.8px rgba(0,0,0,0.15)",
                  textShadow: "0 3px 10px rgba(0,0,0,0.35)",
                }}
              >
                For Itself
              </span>
            </h2>
          </div>
          <Link
            to="/gallery"
            className="group inline-flex items-center gap-2 px-6 py-3 rounded-full border-2 border-[#0c5940] text-[#0c5940] hover:bg-[#0c5940] hover:text-white font-bold text-sm transition-all duration-300"
          >
            View Full Gallery
            <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {loading ? (
          <p className="py-12 text-center text-slate-500">Loading gallery...</p>
        ) : error ? (
          <p className="py-12 text-center text-red-600" role="alert">
            Unable to load gallery: {error}
          </p>
        ) : categoryCards.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:auto-rows-[300px] lg:grid-cols-3">
            {categoryCards.map((item) => (
              <button
                key={item.category}
                type="button"
                onClick={() => setLightbox(item)}
                className={`group relative h-[300px] overflow-hidden rounded-3xl text-left lg:h-full ${
                  {
                    wide: "lg:col-span-2",
                    tall: "lg:row-span-2",
                    large: "lg:col-span-2 lg:row-span-2",
                  }[item.span] || ""
                }`}
              >
                <img
                  src={getBackendAssetUrl(item.image)}
                  alt={item.title}
                  className={`h-full w-full object-cover transition duration-700 group-hover:scale-110 ${
                    item.category === "UPVC Systems"
                      ? "lg:h-[calc(100%+48px)] lg:-translate-y-6"
                      : ""
                  }`}
                  style={{
                    objectPosition:
                      item.category === "Blinds"
                        ? "10% center"
                        : item.category === "UPVC Systems"
                          ? "center top"
                          : "center",
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute bottom-6 left-6">
                  <span className="mb-3 inline-block rounded-full bg-white/20 px-3 py-1 text-xs uppercase tracking-widest text-white backdrop-blur-md">
                    Category
                  </span>
                  <h3 className="text-2xl font-black text-white">{item.category}</h3>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <p className="py-12 text-center text-slate-500">No gallery images are available.</p>
        )}

      </div>

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[999] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <button
            onClick={() => setLightbox(null)}
            className="absolute top-5 right-5 w-11 h-11 bg-white/10 hover:bg-white/20 border border-white/20 rounded-full flex items-center justify-center text-white transition"
          >
            <X size={20} />
          </button>

          <div
            className="relative max-w-4xl w-full rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={getBackendAssetUrl(lightbox.image)}
              alt={lightbox.title}
              className="w-full max-h-[80vh] object-contain bg-gray-900"
              onError={(e) => {
                e.target.style.display = "none";
              }}
            />
            {/* Fallback for lightbox */}
            <div className={`absolute inset-0 bg-gradient-to-br ${fallbackColors[lightbox.id % fallbackColors.length]} flex items-center justify-center -z-10`}>
              <span className="text-white/20 text-9xl font-black">{lightbox.id}</span>
            </div>

            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-8 py-6">
              <p className="text-white font-bold text-xl">{lightbox.title}</p>
              <p className="text-white/60 text-sm mt-1">{lightbox.category}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default HomeGallery;
