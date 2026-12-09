import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import {
  ArrowLeft,
  Building2,
  ChevronDown,
  Hash,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import api from "../../api";

const CODE_TYPES = [
  { key: "product", label: "Product" },
  { key: "quotation", label: "Quotation" },
  { key: "customer", label: "Customer" },
  { key: "category", label: "Category" },
  { key: "service", label: "Service" },
  { key: "gallery", label: "Gallery" },
  { key: "marketing", label: "Marketing" },
];

function getSettingsPayload(settings) {
  return {
    ...settings,
    codes: Object.fromEntries(
      CODE_TYPES.map(({ key }) => [
        key,
        { ...settings.codes[key], digits: Number(settings.codes[key].digits) },
      ]),
    ),
  };
}

function CodeSettings() {
  const [settings, setSettings] = useState(null);
  const [savedSettings, setSavedSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/api/admin/code-settings");
      if (!data?.codes) {
        throw new Error("The code settings response was invalid.");
      }
      setSettings(data);
      setSavedSettings(data);
    } catch (requestError) {
      console.error("Failed to load code settings:", requestError);
      const message = requestError.message || "Could not load code settings.";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadSettings);
  }, [loadSettings]);

  const updateSetting = (field, value) => {
    setSettings((current) => ({ ...current, [field]: value }));
  };

  const updateCode = (key, field, value) => {
    setSettings((current) => ({
      ...current,
      codes: {
        ...current.codes,
        [key]: { ...current.codes[key], [field]: value },
      },
    }));
  };

  const hasChanges =
    settings && savedSettings
      ? JSON.stringify(getSettingsPayload(settings)) !==
        JSON.stringify(getSettingsPayload(savedSettings))
      : false;

  const resetToSaved = () => {
    if (savedSettings) {
      setSettings(savedSettings);
    }
  };

  const saveSettings = async (event) => {
    event.preventDefault();
    if (!settings || saving || !hasChanges) return;
    setSaving(true);
    try {
      const { data } = await api.put(
        "/api/admin/code-settings",
        getSettingsPayload(settings),
      );
      setSettings(data);
      setSavedSettings(data);
      toast.success("Code settings updated successfully.");
    } catch (requestError) {
      console.error("Failed to save code settings:", requestError);
      toast.error(requestError.message || "Could not save code settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-6">
      {/* Hero Banner */}
      <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[#061844] via-[#082558] to-[#0A5253] p-6 text-white shadow-[0_18px_45px_rgba(8,26,89,0.16)] sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-16 -z-10 h-56 w-56 rounded-full bg-[#38B6FF]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 left-1/3 -z-10 h-56 w-56 rounded-full bg-[#08C98B]/20 blur-3xl"
        />

        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" />
              Admin Preferences
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Code Generation Settings
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-blue-100/80">
              Choose code prefixes, separators, and zero-padded number lengths for products, quotations, customers, categories, services, gallery items, and marketing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/admin/marketing/banners"
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Marketing</span>
            </Link>
            <button
              type="button"
              onClick={() => void loadSettings()}
              disabled={loading || saving}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </section>

      {error ? (
        <section
          role="alert"
          className="flex flex-col items-center rounded-2xl border border-rose-100 bg-white px-6 py-16 text-center shadow-sm"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-800">
            Could not load code settings
          </h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">{error}</p>
          <button
            type="button"
            onClick={() => void loadSettings()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#081A59] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#102E7A]"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        </section>
      ) : loading ? (
        <div
          role="status"
          className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-white text-sm font-semibold text-slate-500 shadow-sm"
        >
          <LoaderCircle className="h-7 w-7 animate-spin text-[#08C98B]" />
          <span>Loading code settings...</span>
        </div>
      ) : settings ? (
        <form onSubmit={saveSettings} className="space-y-6">
          {/* Global Prefix & Separator Card */}
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-[#081A59] ring-1 ring-indigo-200/70">
                  <Building2 className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-[#081A59]">
                    Global Format Settings
                  </h2>
                  <p className="text-xs text-slate-500">
                    Define the shared organization prefix and delimiter character
                  </p>
                </div>
              </div>
              {hasChanges && (
                <span className="rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200/80">
                  Unsaved changes
                </span>
              )}
            </div>

            <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-slate-600">
                  Shop Prefix <span className="text-rose-600">*</span>
                </span>
                <input
                  value={settings.shopPrefix}
                  onChange={(event) =>
                    updateSetting("shopPrefix", event.target.value.toUpperCase())
                  }
                  maxLength={10}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 font-mono text-sm font-bold uppercase text-[#081A59] outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                />
                <span className="mt-1.5 block text-[11px] text-slate-400">
                  Use 1–10 letters or numbers (e.g., OZ).
                </span>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-slate-600">
                  Separator
                </span>
                <div className="relative">
                  <select
                    value={settings.separator}
                    onChange={(event) =>
                      updateSetting("separator", event.target.value)
                    }
                    className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-3.5 pr-9 text-sm font-semibold text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                  >
                    <option value="-">Hyphen (-)</option>
                    <option value="_">Underscore (_)</option>
                    <option value="/">Slash (/)</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                </div>
                <span className="mt-1.5 block text-[11px] text-slate-400">
                  Inserted between business prefix, module code, and sequence number.
                </span>
              </label>
            </div>
          </section>

          {/* Code Patterns Table */}
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left">
                <thead>
                  <tr className="border-b-2 border-[#08C98B]/40 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] text-[11px] font-bold uppercase tracking-wider text-sky-100">
                    <th scope="col" className="w-16 px-4 py-4 text-center text-white">
                      S No
                    </th>
                    <th scope="col" className="px-4 py-4 text-white">
                      Record Type
                    </th>
                    <th scope="col" className="px-4 py-4">
                      Type Code
                    </th>
                    <th scope="col" className="px-4 py-4">
                      Number Length
                    </th>
                    <th scope="col" className="px-5 py-4 text-right text-white">
                      Live Example
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {CODE_TYPES.map(({ key, label }, index) => {
                    const config = settings.codes[key];
                    const preview = [
                      settings.shopPrefix || "OZ",
                      config.prefix || "MK",
                      "1".padStart(Number(config.digits) || 3, "0"),
                    ].join(settings.separator);

                    return (
                      <tr
                        key={key}
                        className="text-sm text-slate-700 transition hover:bg-slate-50/80"
                      >
                        <td className="whitespace-nowrap px-4 py-3.5 text-center text-xs font-bold text-slate-500 tabular-nums">
                          {index + 1}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <span className="font-bold text-[#081A59]">{label}</span>
                        </td>
                        <td className="px-4 py-3.5">
                          <input
                            aria-label={`${label} type code`}
                            value={config.prefix}
                            onChange={(event) =>
                              updateCode(key, "prefix", event.target.value.toUpperCase())
                            }
                            maxLength={12}
                            pattern="[A-Za-z0-9]+(?:(?:-|_|/)[A-Za-z0-9]+)*"
                            required
                            className="w-full max-w-[160px] rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 font-mono text-sm font-bold uppercase text-[#081A59] outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                          />
                        </td>
                        <td className="px-4 py-3.5">
                          <input
                            aria-label={`${label} number length`}
                            type="number"
                            min="1"
                            max="8"
                            value={config.digits}
                            onChange={(event) =>
                              updateCode(key, "digits", event.target.value)
                            }
                            required
                            className="w-full max-w-[120px] rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm font-bold text-slate-800 tabular-nums outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                          />
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-right">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 font-mono text-xs font-extrabold text-[#059669] ring-1 ring-emerald-200/80">
                            <Hash className="h-3.5 w-3.5 shrink-0" />
                            {preview}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Action Footer Bar */}
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-medium text-slate-500">
              {hasChanges
                ? "Changes take effect for newly created records after saving."
                : "All code settings match the saved server configuration."}
            </p>
            <div className="flex flex-wrap items-center justify-end gap-2.5">
              {hasChanges && (
                <button
                  type="button"
                  onClick={resetToSaved}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Changes
                </button>
              )}
              <button
                type="submit"
                disabled={saving || !hasChanges}
                className="inline-flex items-center gap-2 rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-extrabold text-[#04241C] shadow-md shadow-emerald-950/15 transition hover:-translate-y-0.5 hover:bg-[#34D399] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
              >
                {saving ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {saving ? "Saving Settings..." : "Save Code Settings"}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <section
          role="alert"
          className="flex flex-col items-center rounded-2xl border border-rose-100 bg-white px-6 py-16 text-center shadow-sm"
        >
          <ShieldAlert className="h-10 w-10 text-rose-500" />
          <p className="mt-3 text-sm font-semibold text-rose-700">
            Code settings could not be loaded.
          </p>
        </section>
      )}
    </div>
  );
}

export default CodeSettings;
