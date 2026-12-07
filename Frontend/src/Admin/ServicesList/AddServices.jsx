import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { serviceIconOptions } from "./serviceIcons";

function AddServices({ service, saving, onClose, onSave }) {
  const [title, setTitle] = useState(service?.title || "");
  const [icon, setIcon] = useState(service?.icon || serviceIconOptions[0].value);
  const [description, setDescription] = useState(service?.description || "");
  const [items, setItems] = useState(service?.items?.length ? service.items : [""]);
  const [status, setStatus] = useState(service?.status || "Active");
  const [validationError, setValidationError] = useState("");

  const updateItem = (index, value) => {
    setItems((current) => current.map((item, itemIndex) => (
      itemIndex === index ? value : item
    )));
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
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="service-form-title"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-600">
              Service management
            </p>
            <h2 id="service-form-title" className="mt-1 text-xl font-extrabold text-[#081A59]">
              {service ? "Edit service" : "Add a service"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close service form"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="space-y-5 overflow-y-auto px-5 py-5 sm:px-7">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-700">
                Service ID
                <input
                  type="text"
                  readOnly
                  value={service?.serviceId || "Generated automatically"}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-500 outline-none"
                />
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                Status
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-700">
                Title
                <input
                  required
                  maxLength={150}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. Installation"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                Icon
                <select
                  value={icon}
                  onChange={(event) => setIcon(event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                >
                  {serviceIconOptions.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block text-sm font-semibold text-slate-700">
              Description
              <textarea
                required
                maxLength={5000}
                rows={4}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe this service..."
                className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </label>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-sm font-semibold text-slate-700">Service items</label>
                <button
                  type="button"
                  onClick={() => setItems((current) => [...current, ""])}
                  disabled={items.length >= 30}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add item
                </button>
              </div>
              <div className="space-y-2">
                {items.map((item, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <input
                      maxLength={200}
                      value={item}
                      onChange={(event) => updateItem(index, event.target.value)}
                      placeholder={`Item ${index + 1}`}
                      className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                    />
                    <button
                      type="button"
                      onClick={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                      aria-label={`Remove item ${index + 1}`}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {validationError && (
              <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">
                {validationError}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-7">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#081A59] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#102a78] disabled:cursor-wait disabled:opacity-60"
            >
              {saving ? "Saving..." : service ? "Save changes" : "Create service"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default AddServices;