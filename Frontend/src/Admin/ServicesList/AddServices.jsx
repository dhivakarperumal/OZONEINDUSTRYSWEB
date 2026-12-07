import { useState } from "react";
import { Plus, Sparkles, Trash2, X } from "lucide-react";
import { serviceIconByName, serviceIconOptions } from "./serviceIcons";

function AddServices({ service, saving, onClose, onSave }) {
  const [title, setTitle] = useState(service?.title || "");
  const [icon, setIcon] = useState(service?.icon || serviceIconOptions[0].value);
  const [description, setDescription] = useState(service?.description || "");
  const [items, setItems] = useState(service?.items?.length ? service.items : [""]);
  const [status, setStatus] = useState(service?.status || "Active");
  const [validationError, setValidationError] = useState("");

  const SelectedIcon = serviceIconByName[icon]?.Icon || serviceIconOptions[0].Icon;

  const updateItem = (index, value) => {
    setItems((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? value : item)),
    );
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    const cleanItems = items.map((item) => item.trim()).filter(Boolean);

    if (!trimmedTitle || trimmedTitle.length > 150) {
      setValidationError("Enter a title of 1 to 150 characters.");
      return;
    }
    if (!trimmedDescription || trimmedDescription.length > 5000) {
      setValidationError("Enter a description of 1 to 5000 characters.");
      return;
    }
    if (cleanItems.length > 30 || cleanItems.some((item) => item.length > 200)) {
      setValidationError("Use up to 30 items, each no longer than 200 characters.");
      return;
    }

    setValidationError("");
    onSave({
      title: trimmedTitle,
      icon,
      description: trimmedDescription,
      items: cleanItems,
      status,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="service-form-title"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl"
      >
        {/* Gradient Modal Header */}
        <div className="relative flex items-center justify-between bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:px-7 sm:py-5">
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 text-white backdrop-blur-md">
              <SelectedIcon className="h-5 w-5" />
            </span>
            <div>
              <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-300">
                <Sparkles className="h-3 w-3" />
                Service Management
              </p>
              <h2 id="service-form-title" className="mt-0.5 text-lg font-extrabold tracking-tight text-white sm:text-xl">
                {service ? "Edit Service" : "Create New Service"}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close service form"
            className="rounded-xl border border-white/15 bg-white/10 p-2 text-white/80 transition hover:bg-white/20 hover:text-white disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="space-y-5 overflow-y-auto px-5 py-5 sm:px-7">
            {/* Service ID + Status Toggle */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Service ID
                </label>
                <input
                  type="text"
                  readOnly
                  value={service?.serviceId || "Generated automatically"}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs font-bold text-slate-500 outline-none"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Status
                </span>
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1">
                  {["Active", "Inactive"].map((option) => {
                    const selected = status === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setStatus(option)}
                        className={`rounded-lg py-1.5 text-xs font-bold transition ${
                          selected
                            ? option === "Active"
                              ? "bg-[#08C98B] text-[#04241C] shadow-xs"
                              : "bg-slate-700 text-white shadow-xs"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Title */}
            <div>
              <label
                htmlFor="service-title-input"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
              >
                Service Title
              </label>
              <input
                id="service-title-input"
                required
                maxLength={150}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. Custom Mosquito Net Installation"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
              />
            </div>

            {/* Visual Icon Picker */}
            <div>
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Choose Service Icon
              </span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {serviceIconOptions.map(({ value, label, Icon }) => {
                  const isSelected = icon === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setIcon(value)}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                        isSelected
                          ? "border-[#081A59] bg-[#081A59] text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${isSelected ? "text-[#08C98B]" : "text-slate-400"}`} />
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Description */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="service-description-input"
                  className="text-xs font-bold uppercase tracking-wider text-slate-500"
                >
                  Description
                </label>
                <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                  {description.length}/5000
                </span>
              </div>
              <textarea
                id="service-description-input"
                required
                maxLength={5000}
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe what this service covers..."
                className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
              />
            </div>

            {/* Service Items */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Included Items ({items.length}/30)
                </label>
                <button
                  type="button"
                  onClick={() => setItems((current) => [...current, ""])}
                  disabled={items.length >= 30}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add item
                </button>
              </div>
              <div className="space-y-2">
                {items.map((item, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[11px] font-bold text-slate-500 tabular-nums">
                      {index + 1}
                    </span>
                    <input
                      maxLength={200}
                      value={item}
                      onChange={(event) => updateItem(index, event.target.value)}
                      placeholder={`Service feature or item ${index + 1}`}
                      className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setItems((current) =>
                          current.filter((_, itemIndex) => itemIndex !== index),
                        )
                      }
                      aria-label={`Remove item ${index + 1}`}
                      className="rounded-xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {validationError && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                {validationError}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50/80 px-5 py-4 sm:px-7">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-gradient-to-r from-[#081A59] to-[#0B3B8C] px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-wait disabled:opacity-60"
            >
              {saving ? "Saving..." : service ? "Save Changes" : "Create Service"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default AddServices;
