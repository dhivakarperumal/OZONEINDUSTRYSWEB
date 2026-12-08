import { useState } from "react";
import { CalendarDays, RotateCcw } from "lucide-react";
import {
  DEFAULT_DATE_RANGE,
  createDateFilterValue,
  dateFilterOptions,
  formatDateRangeLabel,
  getDateRangeError,
} from "./dateFilterUtils.js";

export default function DateFilter({
  value = DEFAULT_DATE_RANGE,
  onChange,
  className = "",
  showLabel = true,
  compact = false,
}) {
  const [customSelection, setCustomSelection] = useState(false);
  const [customStartDate, setCustomStartDate] = useState(
    value.filter === "custom" ? value.startDate : "",
  );
  const [customEndDate, setCustomEndDate] = useState(
    value.filter === "custom" ? value.endDate : "",
  );
  const [error, setError] = useState("");
  const selectedFilter = customSelection ? "custom" : value.filter || "allDates";

  const reset = () => {
    setCustomSelection(false);
    setCustomStartDate("");
    setCustomEndDate("");
    setError("");
    onChange(DEFAULT_DATE_RANGE);
  };

  const handleFilterChange = (event) => {
    const filter = event.target.value;
    setError("");
    if (filter === "custom") {
      setCustomSelection(true);
      return;
    }

    setCustomSelection(false);
    onChange(createDateFilterValue(filter));
  };

  const applyCustomRange = (event) => {
    event.preventDefault();
    const rangeError = getDateRangeError(customStartDate, customEndDate);
    if (rangeError) {
      setError(rangeError);
      return;
    }

    const nextRange = {
      filter: "custom",
      startDate: customStartDate,
      endDate: customEndDate,
      label: formatDateRangeLabel(customStartDate, customEndDate),
    };
    setError("");
    onChange(nextRange);
  };

  return (
    <div className={`flex min-w-0 flex-col gap-3 ${className}`}>
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <label
          className={`relative flex items-center ${
            compact ? "min-w-[160px]" : "min-w-[190px]"
          }`}
        >
          <CalendarDays
            aria-hidden="true"
            className={`pointer-events-none absolute ${
              compact ? "left-2.5 h-3.5 w-3.5" : "left-3 h-4 w-4"
            } text-[#059669]`}
          />
          <span className="sr-only">Date range filter</span>
          <select
            value={selectedFilter}
            onChange={handleFilterChange}
            aria-label="Date range filter"
            className={`w-full appearance-none rounded-xl border border-slate-200 font-bold outline-none transition hover:border-emerald-300 focus:border-[#08C98B] focus:ring-4 focus:ring-emerald-500/10 ${
              compact
                ? "bg-slate-50/70 py-2 pl-8 pr-8 text-xs text-slate-700"
                : "bg-white py-2.5 pl-9 pr-9 text-sm text-[#081A59] shadow-sm"
            }`}
          >
            {dateFilterOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute ${
              compact ? "right-2.5" : "right-3"
            } h-2 w-2 rotate-45 border-b-2 border-r-2 border-slate-400`}
          />
        </label>

        {showLabel && (
          <p aria-live="polite" className="min-w-0 text-xs font-medium text-slate-600">
            Showing: <span className="font-bold text-[#081A59]">{value.label}</span>
          </p>
        )}

        {selectedFilter !== "allDates" && selectedFilter !== "custom" && (
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-[#081A59]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        )}
      </div>

      {selectedFilter === "custom" && (
        <form
          onSubmit={applyCustomRange}
          className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-3 sm:grid-cols-2 lg:grid-cols-[minmax(140px,1fr)_minmax(140px,1fr)_auto_auto]"
        >
          <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-slate-600">
            From Date
            <input
              type="date"
              value={customStartDate}
              max={customEndDate || undefined}
              onChange={(event) => {
                setCustomStartDate(event.target.value);
                setError("");
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-[#08C98B] focus:ring-4 focus:ring-emerald-500/10"
            />
          </label>

          <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-slate-600">
            To Date
            <input
              type="date"
              value={customEndDate}
              min={customStartDate || undefined}
              onChange={(event) => {
                setCustomEndDate(event.target.value);
                setError("");
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-[#08C98B] focus:ring-4 focus:ring-emerald-500/10"
            />
          </label>

          <button
            type="submit"
            className="self-end rounded-xl bg-[#08C98B] px-4 py-2.5 text-sm font-bold text-[#04241C] shadow-sm transition hover:bg-[#34D399] focus:outline-none focus:ring-4 focus:ring-emerald-500/20"
          >
            Apply Filter
          </button>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center justify-center gap-1.5 self-end rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>

          {error && (
            <p role="alert" className="text-xs font-medium text-rose-600 sm:col-span-2 lg:col-span-4">
              {error}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
