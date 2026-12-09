import { getBackendAssetUrl } from "../../api";

function formatAmount(value) {
  return Number(value || 0).toFixed(2);
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(date);
}

function number(value) {
  return Number(value || 0).toFixed(2);
}

function PrintBusinessHeader({ profile, quotation }) {
  return (
    <>
      <div className="border border-black text-center text-[9pt] font-bold uppercase">
        Quotation
      </div>
      <div className="grid grid-cols-[30%_40%_30%] border-x border-b border-black text-[7.5pt] leading-tight">
        <div className="flex flex-col border-r border-black">
          <div className="px-1 py-0.5 font-bold">Consignor</div>
          <div className="flex flex-1 items-center justify-center p-2">
            <img
              src={profile.logoUrl ? getBackendAssetUrl(profile.logoUrl) : "/logo.png"}
              alt={`${profile.businessName || "Ozone Enterprises"} logo`}
              className="max-h-[24mm] max-w-full object-contain"
            />
          </div>
        </div>
        <div className="bg-[#dce8f5] text-center">
          <div className="border-b border-black px-1 py-1 text-[9pt] font-black uppercase">
            {profile.businessName || "Ozone Enterprises"}
          </div>
          <div className="whitespace-pre-line px-2 py-1 text-left">
            <p><strong>Address:</strong> {profile.address || "—"}</p>
            <p><strong>Website:</strong> {profile.website || "—"}</p>
            <p><strong>Mobile:</strong> {[profile.phonePrimary, profile.phoneSecondary].filter(Boolean).join(" / ") || "—"}</p>
          </div>
        </div>
        <div className="grid grid-cols-[34%_66%] border-l border-black bg-[#c9dcef]">
          {[
            ["Qtn Ref", quotation.quoteNumber],
            ...(quotation.businessCode
              ? [["Business Code", quotation.businessCode]]
              : []),
            ["Date", formatDate(quotation.issueDate)],
            ["GST No.", profile.gstNo],
            ["TIN No.", profile.tinNo],
            ["CST No. / Dt", profile.cstNo],
            ["Website", profile.website],
            ["E-Mail", profile.email],
          ].map(([label, value]) => (
            <div className="contents" key={label}>
              <strong className="border-b border-r border-black px-1 py-0.5">{label}</strong>
              <span className="border-b border-black px-1 py-0.5">{value || "—"}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export default function QuotationPrint({ quotation, preview = false }) {
  const profile = quotation.profileSnapshot || {};
  const items = quotation.items || [];
  const quotationImages = quotation.quotationImageUrls?.length
    ? quotation.quotationImageUrls
    : quotation.quotationImageUrl
      ? [quotation.quotationImageUrl]
      : [];
  const quotationImageGrid = [
    "grid-cols-1",
    "grid-cols-2",
    "grid-cols-3",
    "grid-cols-4",
    "grid-cols-5",
  ][quotationImages.length - 1] || "grid-cols-1";
  const quotationImageLabels = [
    "Window Mosquito Net",
    "ACE Mosquito Door",
    "Blinds",
    "UPVC Sliding",
  ];
  const terms = String(profile.termsAndConditions || "")
    .split("\n")
    .map((term) => term.trim())
    .filter(Boolean);

  return (
    <article
      className={`quotation-print mx-auto ${
        preview ? "block" : "hidden print:block"
      } max-w-[194mm] border border-black bg-white p-[1.5mm] text-black`}
    >
      <style>{`
        .quotation-print {
          font-family: "Times New Roman", serif;
          overflow: hidden;
          break-inside: avoid;
        }
        .quotation-print, .quotation-print * {
          border-color: #000 !important;
        }
        .quotation-print table,
        .quotation-print section,
        .quotation-print div {
          break-inside: avoid;
        }
        @media print {
          .quotation-print {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
      `}</style>
      <PrintBusinessHeader profile={profile} quotation={quotation} />

      <section className="border-x border-b border-black text-[7.5pt] leading-tight">
        <div className="border-b border-black px-1 py-0.5 font-bold uppercase">
          Consignee
        </div>
        <div className="grid grid-cols-[1fr_34%]">
          <div className="border-r border-black p-1">
            <p><strong>Customer Name:</strong> {quotation.customerName}</p>
            <p><strong>Address:</strong> {quotation.customerAddress || "—"}</p>
            <p><strong>Mobile:</strong> {quotation.customerMobile || "—"}</p>
          </div>
          <div className="grid grid-cols-[34%_66%]">
            <strong className="border-b border-r border-black px-1 py-0.5">GST No.</strong>
            <span className="border-b border-black px-1 py-0.5">{quotation.customerGstNo || "—"}</span>
            <strong className="border-r border-black px-1 py-0.5">E-Mail</strong>
            <span className="px-1 py-0.5">{quotation.customerEmail || "—"}</span>
          </div>
        </div>
      </section>

      <div className="border-x border-black px-1 py-1 text-[7.5pt] font-semibold">
        Terms of Delivery: Please supply the following materials as per the terms and conditions mentioned below and on reverse.
      </div>

      <table className="quotation-items w-full table-fixed border-collapse text-[7pt] leading-tight">
        <colgroup>
          {[6.5, 24.5, 4.5, 4.5, 4.5, 4.5, 5, 5, 6, 5.5, 10, 20].map((width, index) => (
            <col key={index} style={{ width: `${width}%` }} />
          ))}
        </colgroup>
        <thead>
          <tr className="text-center font-bold">
            {[
              "S.No",
              "System Type",
              <>Width<br />(cm)</>,
              <>Height<br />(cm)</>,
              <>Width<br />(Ft)</>,
              <>Height<br />(Ft)</>,
              "Sq.Ft",
              <>Qty<br />(Nos)</>,
              <>Total<br />Sq.ft</>,
              "Rate",
              "Amount",
              "Remark",
            ].map((heading, index) => (
              <th key={index} className="border border-black px-0.5 py-1 text-center align-middle">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={`${item.systemType}-${index}`}>
              <td className="border border-black px-0.5 py-1 text-center">{index + 1}</td>
              <td className="border border-black px-1 py-1">{item.systemType}</td>
              <td className="border border-black px-0.5 py-1 text-center">{number(item.widthCm)}</td>
              <td className="border border-black px-0.5 py-1 text-center">{number(item.heightCm)}</td>
              <td className="border border-black px-0.5 py-1 text-center">{number(item.widthFt)}</td>
              <td className="border border-black px-0.5 py-1 text-center">{number(item.heightFt)}</td>
              <td className="border border-black px-0.5 py-1 text-center">{number(item.squareFeet)}</td>
              <td className="border border-black px-0.5 py-1 text-center">{number(item.quantity)}</td>
              <td className="border border-black px-0.5 py-1 text-center">{number(item.totalSquareFeet)}</td>
              <td className="border border-black px-0.5 py-1 text-right">{formatAmount(item.rate)}</td>
              <td className="border border-black px-1.5 py-1 text-right">{formatAmount(item.amount)}</td>
              <td className="border border-black px-1 py-1">{item.remark || ""}</td>
            </tr>
          ))}
          <tr className="font-bold">
            <td colSpan={7} className="border border-black px-1 py-1 text-right">Total</td>
            <td className="border border-black px-0.5 py-1 text-center">
              {number(items.reduce((sum, item) => sum + Number(item.quantity || 0), 0))}
            </td>
            <td className="border border-black px-0.5 py-1 text-center">
              {number(items.reduce((sum, item) => sum + Number(item.totalSquareFeet || 0), 0))}
            </td>
            <td className="border border-black" />
            <td className="border border-black px-1.5 py-1 text-right">{formatAmount(quotation.subtotal)}</td>
            <td className="border border-black" />
          </tr>
        </tbody>
      </table>

      <div className="ml-auto w-[43%] text-[7.5pt] leading-tight">
        <div className="px-2 py-1">
          <div className="flex justify-between"><strong>Technician Charges</strong><span>{formatAmount(quotation.technicianCharges)}</span></div>
          <div className="flex justify-between"><strong>Sub Total</strong><span>{formatAmount(Number(quotation.subtotal) + Number(quotation.technicianCharges))}</span></div>
          <div className="flex justify-between"><strong>CGST ({quotation.cgstRate}%)</strong><span>{formatAmount(quotation.cgstAmount)}</span></div>
          <div className="flex justify-between"><strong>SGST ({quotation.sgstRate}%)</strong><span>{formatAmount(quotation.sgstAmount)}</span></div>
          <div className="flex justify-between"><strong>Roundup</strong><span>{formatAmount(quotation.roundOff)}</span></div>
          <div className="mt-0.5 flex justify-between border-t border-black pt-1 text-[8pt] font-black"><span>Total</span><span>{formatAmount(quotation.totalAmount)}</span></div>
        </div>
      </div>
      <div className="w-full border-t border-black" />
      <div className="ml-auto w-[43%] px-2 py-0.5 text-right text-[7pt] italic">
        E &amp; OE
      </div>

      <div className="w-full border-x border-black py-1 text-center text-[8pt] font-bold">
        Amount in words: Rs. {Number(quotation.totalAmount || 0).toFixed(2)}{" "}
        {quotation.amountInWords || "—"}
      </div>

      <div className="grid min-h-[38mm] grid-cols-[48%_52%] items-center border-x border-b border-black p-1.5">
        <div className="text-[7.5pt] leading-[1.3]">
          <p className="mb-1 font-bold text-red-600">Terms &amp; Conditions:</p>
          {terms.length > 0 ? terms.map((term, index) => (
            <p key={`${index}-${term}`}>
              <strong className="text-red-700">{term.split(":")[0]}:</strong>
              {term.includes(":") ? ` ${term.slice(term.indexOf(":") + 1).trim()}` : ""}
            </p>
          )) : <p>—</p>}
        </div>
        {quotationImages.length > 0 ? (
          <div
            className="grid h-[34mm] w-full grid-rows-[1fr_auto] items-center overflow-hidden px-1"
          >
            <div className={`grid h-full w-full items-center gap-0.5 ${quotationImageGrid}`}>
              {quotationImages.map((imageUrl, index) => (
                <figure
                  key={imageUrl}
                  className="grid h-full min-w-0 grid-rows-[minmax(0,1fr)_auto] items-center"
                >
                  <img
                    src={getBackendAssetUrl(imageUrl)}
                    alt={quotationImageLabels[index] || `Quotation attachment ${index + 1}`}
                    className="h-full max-h-[26mm] min-h-0 w-full object-contain"
                  />
                  <figcaption className="min-h-[2.4em] w-full truncate text-center text-[6pt] font-bold">
                    {quotationImageLabels[index] || `Quotation Image ${index + 1}`}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex h-[34mm] items-center justify-center px-2 text-center text-[7.5pt] italic text-slate-500">
            No quotation images attached
          </div>
        )}
      </div>

      <div className="relative h-[29mm] border-x border-b border-black text-[7pt]">
        <table className="absolute left-0 top-0 h-[20mm] w-[32%] table-fixed border-collapse border border-black">
          <tbody>
            {[
              ["Account No:", profile.bankAccountNo],
              ["Branch:", profile.bankBranch],
              ["IFSC Code:", profile.bankIfsc],
              ["Bank Name:", profile.bankName],
            ].map(([label, value], index) => (
              <tr key={label} className={index === 3 ? "" : "border-b border-black"}>
                {index === 0 ? (
                  <th
                    rowSpan={4}
                    className="w-[27%] whitespace-nowrap border-r border-black px-1 text-left align-middle"
                  >
                    Bank Details:
                  </th>
                ) : null}
                <th className="w-[32%] border-r border-black px-1 text-left">
                  {label}
                </th>
                <td className="px-1 text-left">{value || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="absolute bottom-0 right-0 flex h-[19mm] w-[36%] flex-col items-center justify-between border-l border-t border-black px-2 py-1 text-center">
          <strong className="text-[7.5pt]">
            For {profile.businessName || "Ozone Enterprises"}
          </strong>
          <div className="w-[62%] border-t border-black pt-1 text-[7pt] font-bold">
            Authorised Signature
          </div>
        </div>
      </div>
      <p className="m-0 py-0.5 text-center text-[7pt]">
        This is a computer generated document. Hence signature is not required.
      </p>
    </article>
  );
}
