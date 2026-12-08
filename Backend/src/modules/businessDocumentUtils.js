export const defaultDocumentProfile = {
  businessName: "Ozone Enterprises",
  logoUrl: "",
  address: "",
  gstNo: "",
  tinNo: "",
  cstNo: "",
  website: "",
  email: "",
  phonePrimary: "",
  phoneSecondary: "",
  bankAccountNo: "",
  bankBranch: "",
  bankIfsc: "",
  bankName: "",
  validityDays: 15,
  cgstRate: 9,
  sgstRate: 9,
  termsAndConditions:
    "Quotation validity: 15 days only\nDelivery: 7 working days from advance payment\nPayment: 70% advance and balance 30% after installation\nFreight: Extra / Exclusive\nCancellation: Advance is non-refundable\nWarranty: Service warranty only\nMeasurement: Final measurement will be confirmed at site.",
};

export function parseJsonValue(value, label) {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    throw new Error(`${label} contains invalid JSON.`);
  }
}

export function roundMoney(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function underThousand(value) {
  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];
  const words = [];
  let remainder = value;

  if (remainder >= 100) {
    words.push(`${ones[Math.floor(remainder / 100)]} Hundred`);
    remainder %= 100;
  }
  if (remainder >= 20) {
    words.push(tens[Math.floor(remainder / 10)]);
    remainder %= 10;
  }
  if (remainder > 0) words.push(ones[remainder]);
  return words.join(" ");
}

export function amountInWords(amount) {
  let remainder = Math.floor(amount);
  const paise = Math.round((amount - remainder) * 100);

  const units = ["", "Thousand", "Lakh", "Crore", "Arab", "Kharab"];
  const groups = [];
  let unitIndex = 0;

  while (remainder > 0) {
    const divisor = unitIndex === 0 ? 1000 : 100;
    const group = remainder % divisor;
    remainder = Math.floor(remainder / divisor);
    if (group > 0) groups.unshift(`${underThousand(group)} ${units[unitIndex]}`.trim());
    unitIndex += 1;
  }

  const rupeeWords = groups.length > 0 ? groups.join(" ") : "Zero";
  const paiseWords = paise > 0 ? ` and ${underThousand(paise)} Paise` : "";
  return `Rupees ${rupeeWords}${paiseWords} Only`;
}

export function calculateQuotation(items, technicianCharges, cgstRate, sgstRate) {
  const calculatedItems = items.map((item) => {
    const widthFeet = roundMoney(item.widthCm / 30.48);
    const heightFeet = roundMoney(item.heightCm / 30.48);
    const exactSquareFeet = (item.widthCm * item.heightCm) / 929.0304;
    const squareFeet = roundMoney(exactSquareFeet);
    const totalSquareFeet = roundMoney(exactSquareFeet * item.quantity);
    const amount = roundMoney(exactSquareFeet * item.quantity * item.rate);
    return {
      ...item,
      widthFt: widthFeet,
      heightFt: heightFeet,
      squareFeet,
      totalSquareFeet,
      amount,
    };
  });

  const subtotal = roundMoney(
    calculatedItems.reduce((sum, item) => sum + item.amount, 0),
  );
  const taxableAmount = roundMoney(subtotal + technicianCharges);
  const cgstAmount = roundMoney((taxableAmount * cgstRate) / 100);
  const sgstAmount = roundMoney((taxableAmount * sgstRate) / 100);
  const beforeRoundOff = roundMoney(taxableAmount + cgstAmount + sgstAmount);
  const totalAmount = Math.floor(beforeRoundOff + Number.EPSILON);
  const roundOff = roundMoney(totalAmount - beforeRoundOff);

  return {
    items: calculatedItems,
    subtotal,
    technicianCharges,
    cgstRate,
    cgstAmount,
    sgstRate,
    sgstAmount,
    roundOff,
    totalAmount,
    amountInWords: amountInWords(totalAmount),
  };
}
