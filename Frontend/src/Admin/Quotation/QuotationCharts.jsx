import { CircleDollarSign, TrendingUp } from "lucide-react";
import { formatCompactCurrency, formatCurrency } from "./QuotationChartUtils.js";

export function MonthlyQuotationChart({ months, rangeLabel = "" }) {
  const maximumAmount = Math.max(...months.map((month) => month.amount), 0);
  const rangeTotal = months.reduce((sum, month) => sum + month.amount, 0);
  const rangeCount = months.reduce((sum, month) => sum + month.quotationCount, 0);
  const minimumChartWidth =
    months.length > 6 ? `${months.length * 80}px` : "100%";

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_14px_rgba(15,23,42,0.03)] sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#059669] ring-1 ring-emerald-200/70">
            <CircleDollarSign className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-extrabold text-[#081A59]">Monthly Quotation Amount</h2>
            <p className="text-xs text-slate-500">
              {rangeLabel ? `Saved quotation value · ${rangeLabel}` : "Saved quotation value over the last 6 months"}
            </p>
          </div>
        </div>
        <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-1.5 text-right">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {rangeLabel ? "Date Range Total" : "6-Month Total"}
          </p>
          <p className="text-sm font-black text-[#081A59] tabular-nums">
            {formatCurrency(rangeTotal)}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div
          className="relative grid h-56 gap-2 border-b border-slate-200 px-1 pt-4 sm:gap-4"
          style={{
            gridTemplateColumns: `repeat(${Math.max(months.length, 1)}, minmax(0, 1fr))`,
            minWidth: minimumChartWidth,
          }}
        >
          {months.map((month) => {
            const height =
              maximumAmount > 0 && month.amount > 0
                ? Math.max(8, (month.amount / maximumAmount) * 100)
                : 0;
            return (
              <div
                key={month.key}
                className="group flex min-w-0 flex-col items-center justify-end gap-2"
                title={`${month.label}: ${formatCurrency(month.amount)} · ${month.quotationCount} quotations`}
              >
                <span className="truncate text-[10px] font-bold text-[#081A59] tabular-nums">
                  {formatCompactCurrency(month.amount)}
                </span>
                <div
                  role="img"
                  aria-label={`${month.label}: ${formatCurrency(month.amount)} from ${month.quotationCount} quotations`}
                  className="flex h-32 w-full items-end overflow-hidden rounded-t-xl bg-slate-100/80 p-0.5"
                >
                  <div
                    className="w-full rounded-t-lg bg-gradient-to-t from-[#081A59] via-[#0A5253] to-[#08C98B] transition-all duration-300 group-hover:brightness-110"
                    style={{ height: `${height}%` }}
                  />
                </div>
                <div className="pb-2 text-center">
                  <span className="block text-[11px] font-extrabold text-[#081A59]">
                    {month.label}
                  </span>
                  <span className="block text-[10px] font-medium text-slate-400">
                    {month.quotationCount} qty
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          Includes <strong className="font-bold text-[#081A59]">{rangeCount}</strong>{" "}
          quotations {rangeLabel ? "in this date range." : "in this 6-month window."}
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#059669]">
          <TrendingUp className="h-3.5 w-3.5" />
          Live saved totals
        </span>
      </div>
    </article>
  );
}
