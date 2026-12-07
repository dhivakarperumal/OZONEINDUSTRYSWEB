import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Eye,
  FileText,
  LoaderCircle,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from "lucide-react";
import api from "../../api";
import QuotationPrint from "./QuotationPrint";

function formatMoney(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(date);
}

function validUntilDate(quotation) {
  if (!quotation.issueDate || !quotation.validDays) return "—";
  const date = new Date(`${quotation.issueDate}T00:00:00`);
  date.setDate(date.getDate() + Number(quotation.validDays));
  return Number.isNaN(date.getTime())
    ? "—"
    : formatDate(date.toISOString().slice(0, 10));
}

export default function QuotationsList() {
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [viewingQuotation, setViewingQuotation] = useState(null);
  const [printQuotation, setPrintQuotation] = useState(null);

  useEffect(() => {
    if (!printQuotation) return undefined;
    const timer = window.setTimeout(() => window.print(), 150);
    const finishPrint = () => setPrintQuotation(null);
    window.addEventListener("afterprint", finishPrint);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("afterprint", finishPrint);
    };
  }, [printQuotation]);

  useEffect(() => {
    let cancelled = false;

    async function loadQuotations() {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get("/api/admin/saved-quotations");
        if (!Array.isArray(data?.quotations)) {
          throw new Error("The quotations response was invalid.");
        }
        if (!cancelled) setQuotations(data.quotations);
      } catch (requestError) {
        if (!cancelled) {
          setError(requestError.message || "Could not load quotations.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadQuotations();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredQuotations = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return quotations;
    return quotations.filter((quotation) =>
      [
        quotation.quoteNumber,
        quotation.customerName,
        quotation.customerMobile,
        quotation.customerEmail,
      ].some((value) => String(value || "").toLowerCase().includes(query)),
    );
  }, [quotations, search]);

  const handleDelete = async (quotation) => {
    if (!window.confirm(`Delete ${quotation.quoteNumber}? This cannot be undone.`)) {
      return;
    }
    try {
      await api.delete(`/api/admin/saved-quotations/${quotation.id}`);
      setQuotations((current) =>
        current.filter((item) => item.id !== quotation.id),
      );
      toast.success(`Quotation ${quotation.quoteNumber} deleted.`);
    } catch (requestError) {
      setError(requestError.message || "Could not delete quotation.");
      toast.error(requestError.message || "Could not delete quotation.");
    }
  };

  return (
    <>
      <style>{`
        @page { size: A4; margin: 10mm; }
        @media print {
          body * { visibility: hidden !important; }
          .quotation-print, .quotation-print * { visibility: visible !important; }
          .quotation-print { display: block !important; position: absolute; inset: 0; width: 100%; max-width: none !important; margin: 0 !important; padding: 0 !important; }
        }
      `}</style>
      <div className="print:hidden">
      <div className="mb-6 flex flex-col justify-between gap-4 rounded-3xl bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] p-5 text-white shadow-lg sm:flex-row sm:items-center sm:p-7">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">
            <FileText className="h-4 w-4" />
            Sales · Quotations
          </div>
          <h1 className="text-2xl font-black sm:text-3xl">Quotations</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-blue-100/80">
            View and manage quotations created in the new quotation workflow.
          </p>
        </div>
        <Link
          to="/admin/quote"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#08C98B] px-4 py-3 text-sm font-extrabold text-[#04241C] shadow-md transition hover:bg-emerald-300"
        >
          <Plus className="h-4 w-4" />
          Add New Quotation
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex min-h-48 items-center justify-center text-[#081A59]">
          <LoaderCircle className="h-7 w-7 animate-spin" />
        </div>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-extrabold text-[#081A59]">
                Saved quotations
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {quotations.length} saved quotation{quotations.length === 1 ? "" : "s"}
              </p>
            </div>
            <label className="relative block w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search number or customer"
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-500"
              />
            </label>
          </div>

          {filteredQuotations.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <FileText className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm font-bold text-slate-600">
                {search ? "No matching quotations." : "No quotations saved yet."}
              </p>
              {!search && (
                <Link
                  to="/admin/quote"
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#081A59] px-4 py-2 text-xs font-bold text-white"
                >
                  <Plus className="h-4 w-4" />
                  Create the first quotation
                </Link>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Quotation no.</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Items</th>
                    <th className="px-5 py-3 text-right">Amount</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredQuotations.map((quotation) => (
                    <tr key={quotation.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-5 py-4 font-mono text-xs font-bold text-[#081A59]">
                        {quotation.quoteNumber}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                        {formatDate(quotation.issueDate)}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-800">{quotation.customerName}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {quotation.customerMobile || quotation.customerEmail || "—"}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {(quotation.items || []).length} line item
                        {(quotation.items || []).length === 1 ? "" : "s"}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right font-extrabold text-slate-800">
                        {formatMoney(quotation.totalAmount)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingQuotation(quotation)}
                            title="View quotation"
                            aria-label={`View ${quotation.quoteNumber}`}
                            className="rounded-lg border border-slate-200 p-2 text-[#081A59] hover:border-emerald-300 hover:bg-emerald-50"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPrintQuotation(quotation)}
                            title="Print quotation"
                            aria-label={`Print ${quotation.quoteNumber}`}
                            className="rounded-lg border border-slate-200 p-2 text-[#081A59] hover:border-emerald-300 hover:bg-emerald-50"
                          >
                            <Printer className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(quotation)}
                            title="Delete quotation"
                            aria-label={`Delete ${quotation.quoteNumber}`}
                            className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
      </div>

      {viewingQuotation && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-3 sm:p-6 print:hidden"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setViewingQuotation(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="quotation-view-title"
            className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
          >
            <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4">
              <div>
                <h2 id="quotation-view-title" className="text-lg font-extrabold text-[#081A59]">
                  Quotation details
                </h2>
                <p className="mt-1 font-mono text-xs font-bold text-slate-500">
                  {viewingQuotation.quoteNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingQuotation(null)}
                aria-label="Close quotation details"
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            <div className="space-y-5 p-5">
              <section className="grid gap-4 rounded-xl border border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Customer</p>
                  <p className="mt-1 font-bold text-slate-800">{viewingQuotation.customerName}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Quotation date</p>
                  <p className="mt-1 text-slate-800">{formatDate(viewingQuotation.issueDate)}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Valid until</p>
                  <p className="mt-1 text-slate-800">{validUntilDate(viewingQuotation)}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Mobile</p>
                  <p className="mt-1 text-slate-800">{viewingQuotation.customerMobile || "—"}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Email</p>
                  <p className="mt-1 break-all text-slate-800">{viewingQuotation.customerEmail || "—"}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Customer GST</p>
                  <p className="mt-1 text-slate-800">{viewingQuotation.customerGstNo || "—"}</p>
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <p className="text-xs font-bold uppercase text-slate-500">Address</p>
                  <p className="mt-1 whitespace-pre-line text-slate-800">{viewingQuotation.customerAddress || "—"}</p>
                </div>
              </section>

              <section className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Item</th>
                      <th className="px-3 py-2">Dimensions (cm)</th>
                      <th className="px-3 py-2">Quantity</th>
                      <th className="px-3 py-2">Area (sq.ft)</th>
                      <th className="px-3 py-2">Rate</th>
                      <th className="px-3 py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(viewingQuotation.items || []).map((item, index) => (
                      <tr key={`${item.systemType}-${index}`}>
                        <td className="px-3 py-3">
                          <p className="font-bold text-slate-800">{item.systemType}</p>
                          {item.remark && <p className="mt-0.5 text-xs text-slate-500">{item.remark}</p>}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-slate-600">{item.widthCm} × {item.heightCm}</td>
                        <td className="px-3 py-3 text-slate-600">{item.quantity}</td>
                        <td className="px-3 py-3 text-slate-600">{Number(item.totalSquareFeet).toFixed(2)}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-slate-600">{formatMoney(item.rate)}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-right font-bold text-slate-800">{formatMoney(item.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              <div className="grid gap-5 lg:grid-cols-2">
                <section className="rounded-xl border border-slate-200 p-4">
                  <h3 className="mb-3 text-sm font-extrabold text-[#081A59]">Business snapshot</h3>
                  <p className="font-bold text-slate-800">{viewingQuotation.profileSnapshot?.businessName || "—"}</p>
                  <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{viewingQuotation.profileSnapshot?.address || "—"}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    GST: {viewingQuotation.profileSnapshot?.gstNo || "—"}
                    {" · "}Bank: {viewingQuotation.profileSnapshot?.bankName || "—"}
                  </p>
                </section>
                <section className="space-y-2 rounded-xl bg-[#081A59] p-4 text-sm text-white">
                  <div className="flex justify-between"><span className="text-blue-100/75">Items subtotal</span><span>{formatMoney(viewingQuotation.subtotal)}</span></div>
                  <div className="flex justify-between"><span className="text-blue-100/75">Technician charges</span><span>{formatMoney(viewingQuotation.technicianCharges)}</span></div>
                  <div className="flex justify-between"><span className="text-blue-100/75">CGST ({viewingQuotation.cgstRate}%)</span><span>{formatMoney(viewingQuotation.cgstAmount)}</span></div>
                  <div className="flex justify-between"><span className="text-blue-100/75">SGST ({viewingQuotation.sgstRate}%)</span><span>{formatMoney(viewingQuotation.sgstAmount)}</span></div>
                  <div className="flex justify-between"><span className="text-blue-100/75">Round off</span><span>{formatMoney(viewingQuotation.roundOff)}</span></div>
                  <div className="flex justify-between border-t border-white/20 pt-2 text-base font-black"><span>Total</span><span>{formatMoney(viewingQuotation.totalAmount)}</span></div>
                  <p className="border-t border-white/20 pt-2 text-xs text-blue-100/80">Amount in words: {viewingQuotation.amountInWords || "—"}</p>
                </section>
              </div>
              {viewingQuotation.profileSnapshot?.termsAndConditions && (
                <section className="rounded-xl border border-slate-200 p-4">
                  <h3 className="mb-2 text-sm font-extrabold text-[#081A59]">Terms and conditions</h3>
                  <p className="whitespace-pre-line text-sm text-slate-600">{viewingQuotation.profileSnapshot.termsAndConditions}</p>
                </section>
              )}
            </div>

            <footer className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4">
              <button
                type="button"
                onClick={() => setViewingQuotation(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setPrintQuotation(viewingQuotation);
                  setViewingQuotation(null);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#081A59] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#102a7a]"
              >
                <Printer className="h-4 w-4" />
                Print
              </button>
            </footer>
          </section>
        </div>
      )}

      {printQuotation && <QuotationPrint quotation={printQuotation} />}
    </>
  );
}
