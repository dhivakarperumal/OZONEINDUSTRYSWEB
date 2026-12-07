import assert from "node:assert/strict";
import test from "node:test";
import {
  amountInWords,
  calculateQuotation,
} from "../src/modules/businessDocumentUtils.js";

test("quotation dimensions display rounded area but price from precise square feet", () => {
  const [dimensionItem, areaItem] = calculateQuotation(
    [
      {
        systemType: "Aluminium frame",
        widthCm: 70,
        heightCm: 72,
        quantity: 2,
        rate: 160,
        remark: "",
      },
      {
        systemType: "Fiberglass mesh",
        widthCm: 86,
        heightCm: 86,
        quantity: 1,
        rate: 50,
        remark: "",
      },
    ],
    0,
    0,
    0,
  ).items;

  assert.equal(dimensionItem.squareFeet, 5.43);
  assert.equal(dimensionItem.totalSquareFeet, 10.85);
  assert.equal(dimensionItem.amount, 1736);
  assert.equal(areaItem.squareFeet, 7.96);
  assert.equal(areaItem.amount, 398.05);
});

test("quotation totals apply GST and rupee round-off to the taxable total", () => {
  const result = calculateQuotation(
    [{
      systemType: "Aluminium frame",
      widthCm: 70,
      heightCm: 72,
      quantity: 2,
      rate: 160,
      remark: "",
    }],
    500,
    9,
    9,
  );

  assert.equal(result.subtotal, 1736);
  assert.equal(result.cgstAmount, 201.24);
  assert.equal(result.sgstAmount, 201.24);
  assert.equal(result.roundOff, -0.48);
  assert.equal(result.totalAmount, 2638);
  assert.equal(result.amountInWords, "Rupees Two Thousand Six Hundred Thirty Eight Only");
});

test("receipt amount in words includes paise", () => {
  assert.equal(amountInWords(398.05), "Rupees Three Hundred Ninety Eight and Five Paise Only");
});
