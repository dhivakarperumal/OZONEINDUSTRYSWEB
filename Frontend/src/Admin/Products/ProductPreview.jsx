import { useState } from "react";
import { ArrowLeft, BriefcaseBusiness, CheckCircle2, Pencil, X } from "lucide-react";
import { getBackendAssetUrl } from "../../api";

function ProductPreview({ product, onClose, onEdit, fullPage = false }) {
  const images = product.image?.length ? product.image : [product.coverImage];
  const [selectedImage, setSelectedImage] = useState(0);

  return (
    <div
      className={
        fullPage
          ? "mx-auto w-full max-w-7xl"
          : "fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-6"
      }
      onMouseDown={
        fullPage
          ? undefined
          : (event) => {
              if (event.target === event.currentTarget) onClose();
            }
      }
    >
      <section
        role={fullPage ? undefined : "dialog"}
        aria-modal={fullPage ? undefined : "true"}
        aria-labelledby="product-preview-title"
        className={`flex w-full flex-col overflow-hidden rounded-3xl border bg-white shadow-2xl ${
          fullPage
            ? "border-slate-200/80 shadow-sm"
            : "max-h-[94vh] max-w-5xl border-white/15 shadow-2xl"
        }`}
      >
        <header className="flex items-center justify-between gap-3 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-3.5 text-white sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="rounded-lg bg-white/15 px-2.5 py-1 font-mono text-xs font-bold text-emerald-200">
              {product.productId}
            </span>
            <h2 id="product-preview-title" className="truncate text-sm font-extrabold sm:text-base">
              {product.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={fullPage ? "Back to products" : "Close product preview"}
            className="shrink-0 rounded-xl border border-white/15 bg-white/10 p-2 text-white/85 transition hover:bg-white/20 hover:text-white"
          >
            {fullPage ? <ArrowLeft className="h-4 w-4" /> : <X className="h-4 w-4" />}
          </button>
        </header>

        <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[1fr_1.1fr]">
          <div className="bg-slate-950 p-3 sm:p-5">
            <div className="flex min-h-[260px] items-center justify-center overflow-hidden rounded-2xl bg-slate-900 sm:min-h-[380px]">
              {images[selectedImage] ? (
                <img
                  src={getBackendAssetUrl(images[selectedImage])}
                  alt={product.name}
                  className="max-h-[55vh] w-full object-contain"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "/logo1.jpeg";
                  }}
                />
              ) : (
                <BriefcaseBusiness className="h-14 w-14 text-slate-700" />
              )}
            </div>
            {images.length > 1 && (
              <div className="mt-3 flex gap-2 overflow-x-auto">
                {images.map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    onClick={() => setSelectedImage(index)}
                    aria-label={`Show product image ${index + 1}`}
                    aria-pressed={selectedImage === index}
                    className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                      selectedImage === index ? "border-emerald-400" : "border-white/10 opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img src={getBackendAssetUrl(image)} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-5 p-5 sm:p-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200/80">
                  {product.category}
                </span>
                {product.badge && (
                  <span className={`rounded-full px-3 py-1 text-xs font-bold text-white ${product.badgeColor}`}>
                    {product.badge}
                  </span>
                )}
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                  product.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                }`}>
                  {product.status}
                </span>
              </div>
              <h3 className="mt-3 text-xl font-extrabold text-[#081A59]">{product.name}</h3>
              <p className="mt-1 text-sm font-medium text-slate-500">{product.shortDescription}</p>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                {product.description}
              </p>
            </div>

            {product.features.length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Features</h4>
                <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                  {product.features.map((feature, index) => (
                    <li key={`${feature}-${index}`} className="flex items-start gap-2 text-sm text-slate-700">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {Object.keys(product.specification).length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Specifications</h4>
                <dl className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-100">
                  {Object.entries(product.specification).map(([key, value]) => (
                    <div key={key} className="flex justify-between gap-4 px-3 py-2 text-sm">
                      <dt className="font-medium text-slate-500">{key}</dt>
                      <dd className="text-right font-semibold text-slate-800">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              {[
                ["Applications", product.applications],
                ["Advantages", product.advantages],
              ].map(([label, values]) => values.length > 0 && (
                <div key={label}>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">{label}</h4>
                  <ul className="mt-2 space-y-1">
                    {values.map((value, index) => (
                      <li key={`${label}-${index}`} className="text-sm text-slate-700">• {value}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {Array.isArray(product.tags) && product.tags.length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Product Tags
                </h4>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.tags.map((tag, index) => (
                    <span
                      key={`${tag}-${index}`}
                      className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700"
                    >
                      #{tag.replace(/^#+\s*/, "")}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2 text-xs">
              {product.availableColors.map((color) => (
                <span key={color} className="rounded-full border border-slate-200 px-2.5 py-1 font-semibold text-slate-600">
                  {color}
                </span>
              ))}
              {product.sizes && (
                <span className="rounded-full border border-slate-200 px-2.5 py-1 font-semibold text-slate-600">
                  Sizes: {product.sizes}
                </span>
              )}
              {product.warranty && (
                <span className="rounded-full border border-slate-200 px-2.5 py-1 font-semibold text-slate-600">
                  Warranty: {product.warranty}
                </span>
              )}
            </div>
          </div>
        </div>

        <footer className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
          >
            {fullPage ? "Back to products" : "Close"}
          </button>
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#081A59] to-[#0B3B8C] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:shadow-md"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Product
          </button>
        </footer>
      </section>
    </div>
  );
}

export default ProductPreview;
