export function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

export function formatCompactCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(Number(value) || 0);
}

export function getQuotationAmount(quotation) {
  const amount = Number(quotation.totalAmount);
  return Number.isFinite(amount) && amount > 0 ? amount : 0;
}

export function getMonthlyQuotationData(quotations) {
  const months = [];
  const today = new Date();
  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date(today.getFullYear(), today.getMonth() - offset, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    months.push({
      key,
      label: date.toLocaleDateString("en-IN", { month: "short" }),
      quotationCount: 0,
      amount: 0,
    });
  }

  const monthMap = new Map(months.map((month) => [month.key, month]));
  for (const quotation of quotations) {
    const monthKey =
      typeof quotation.issueDate === "string" ? quotation.issueDate.slice(0, 7) : "";
    const month = monthMap.get(monthKey);
    if (!month) continue;
    month.quotationCount += 1;
    month.amount += getQuotationAmount(quotation);
  }
  return months;
}
