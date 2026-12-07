import { BriefcaseBusiness, X } from "lucide-react";
import { serviceIconByName } from "./serviceIcons";

function ViewService({ service, onClose }) {
  const Icon = serviceIconByName[service.icon]?.Icon || BriefcaseBusiness;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="service-details-title"
        className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 bg-gradient-to-r from-[#081A59] to-[#0A5253] p-5 text-white sm:p-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
              <Icon className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <p className="font-mono text-xs font-bold text-emerald-200">
                {service.serviceId}
              </p>
              <h2
                id="service-details-title"
                className="mt-1 truncate text-xl font-extrabold"
              >
                {service.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close service details"
            className="shrink-0 rounded-lg p-2 text-white/80 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-600">
              Record #{service.id}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                service.status === "Active"
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                  : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
              }`}
            >
              {service.status}
            </span>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-100">
              {service.icon}
            </span>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Description
            </h3>
            <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {service.description}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Included items
            </h3>
            {service.items.length ? (
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {service.items.map((item, index) => (
                  <li
                    key={`${service.id}-detail-${index}`}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1.5 text-sm text-slate-500">No items added.</p>
            )}
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#081A59] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#102a78]"
          >
            Close
          </button>
        </div>
      </section>
    </div>
  );
}

export default ViewService;
