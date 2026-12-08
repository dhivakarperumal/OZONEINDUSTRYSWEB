import assert from "node:assert/strict";
import test from "node:test";
import {
  dateFilterOptions,
  getDateRangeError,
  getKolkataDate,
  resolveDateFilter,
  withDateRange,
} from "../src/Admin/DateFilter/dateFilterUtils.js";

const referenceDate = new Date("2026-12-08T11:00:00.000Z");

test("provides all requested date filter options", () => {
  assert.deepEqual(
    dateFilterOptions.map((option) => option.label),
    [
      "All Dates",
      "Today",
      "Yesterday",
      "This Week",
      "Last Week",
      "This Month",
      "Last Month",
      "Last 7 Days",
      "Last 15 Days",
      "Last 30 Days",
      "Last 90 Days",
      "This Year",
      "Last Year",
      "Custom Date Range",
    ],
  );
});

test("resolves preset ranges as inclusive Asia/Kolkata calendar dates", () => {
  assert.equal(getKolkataDate(new Date("2026-12-07T20:00:00.000Z")), "2026-12-08");
  assert.deepEqual(resolveDateFilter("today", referenceDate), {
    startDate: "2026-12-08",
    endDate: "2026-12-08",
  });
  assert.deepEqual(resolveDateFilter("yesterday", referenceDate), {
    startDate: "2026-12-07",
    endDate: "2026-12-07",
  });
  assert.deepEqual(resolveDateFilter("thisWeek", referenceDate), {
    startDate: "2026-12-07",
    endDate: "2026-12-08",
  });
  assert.deepEqual(resolveDateFilter("lastWeek", referenceDate), {
    startDate: "2026-11-30",
    endDate: "2026-12-06",
  });
  assert.deepEqual(resolveDateFilter("thisMonth", referenceDate), {
    startDate: "2026-12-01",
    endDate: "2026-12-08",
  });
  assert.deepEqual(resolveDateFilter("lastMonth", referenceDate), {
    startDate: "2026-11-01",
    endDate: "2026-11-30",
  });
  assert.deepEqual(resolveDateFilter("last7Days", referenceDate), {
    startDate: "2026-12-02",
    endDate: "2026-12-08",
  });
  assert.deepEqual(resolveDateFilter("last15Days", referenceDate), {
    startDate: "2026-11-24",
    endDate: "2026-12-08",
  });
  assert.deepEqual(resolveDateFilter("last30Days", referenceDate), {
    startDate: "2026-11-09",
    endDate: "2026-12-08",
  });
  assert.deepEqual(resolveDateFilter("last90Days", referenceDate), {
    startDate: "2026-09-10",
    endDate: "2026-12-08",
  });
  assert.deepEqual(resolveDateFilter("thisYear", referenceDate), {
    startDate: "2026-01-01",
    endDate: "2026-12-08",
  });
  assert.deepEqual(resolveDateFilter("lastYear", referenceDate), {
    startDate: "2025-01-01",
    endDate: "2025-12-31",
  });
});

test("handles month and year boundaries", () => {
  const januaryDate = new Date("2026-01-01T10:00:00.000Z");
  assert.deepEqual(resolveDateFilter("lastMonth", januaryDate), {
    startDate: "2025-12-01",
    endDate: "2025-12-31",
  });
  assert.deepEqual(resolveDateFilter("thisWeek", new Date("2026-12-06T10:00:00.000Z")), {
    startDate: "2026-11-30",
    endDate: "2026-12-06",
  });
});

test("validates custom ranges and preserves other API query filters", () => {
  assert.equal(getDateRangeError("2026-04-01", "2026-04-30"), "");
  assert.match(getDateRangeError("2026-04-31", "2026-05-01"), /valid dates/);
  assert.match(getDateRangeError("2026-05-02", "2026-05-01"), /on or before/);
  assert.equal(
    withDateRange("/api/admin/saved-quotations?status=Completed", {
      startDate: "2026-04-01",
      endDate: "2026-04-30",
    }),
    "/api/admin/saved-quotations?status=Completed&startDate=2026-04-01&endDate=2026-04-30",
  );
  assert.equal(
    withDateRange("/api/admin/saved-quotations?status=All", {}),
    "/api/admin/saved-quotations?status=All",
  );
});
