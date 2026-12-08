import assert from "node:assert/strict";
import test from "node:test";
import {
  getExclusiveEndDate,
  parseDateRangeQuery,
} from "../src/modules/dateRange.js";

test("date range is optional and accepts inclusive calendar dates", () => {
  assert.deepEqual(parseDateRangeQuery({}), { dateRange: null });
  assert.deepEqual(
    parseDateRangeQuery({ startDate: "2024-02-29", endDate: "2024-03-01" }),
    {
      dateRange: { startDate: "2024-02-29", endDate: "2024-03-01" },
    },
  );
});

test("date range rejects missing, malformed, impossible, and reversed dates", () => {
  for (const query of [
    { startDate: "2026-01-01" },
    { startDate: "2026-1-01", endDate: "2026-01-31" },
    { startDate: "2025-02-29", endDate: "2025-03-01" },
    { startDate: "2026-02-02", endDate: "2026-02-01" },
    { startDate: ["2026-01-01"], endDate: "2026-01-31" },
  ]) {
    assert.ok(parseDateRangeQuery(query).error);
  }
});

test("exclusive datetime boundary includes the entire selected end date", () => {
  assert.equal(getExclusiveEndDate("2026-12-31"), "2027-01-01");
});
