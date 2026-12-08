import assert from "node:assert/strict";
import test from "node:test";

process.env.DB_HOST ||= "127.0.0.1";
process.env.DB_USER ||= "test";
process.env.DB_NAME ||= "test";

const { database } = await import("../src/config/database.js");
const { listCustomers } = await import("../src/modules/customerModule.js");
const { listProducts } = await import("../src/modules/productModule.js");
const { listSavedQuotations } = await import("../src/modules/savedQuotationModule.js");

const dateRange = { startDate: "2026-12-01", endDate: "2026-12-31" };

async function captureQueries(t, run) {
  const queries = [];
  const originalExecute = database.execute;
  database.execute = async (sql, values) => {
    queries.push({ sql, values });
    return [[], []];
  };
  t.after(() => {
    database.execute = originalExecute;
  });
  await run();
  return queries;
}

test("customer date filtering preserves search and status constraints", async (t) => {
  const [query] = await captureQueries(t, () =>
    listCustomers("user-id", { search: "Kumar", status: "Active", dateRange }),
  );

  assert.match(query.sql, /user_id = \? AND created_at >= CONVERT_TZ/);
  assert.match(query.sql, /created_at < CONVERT_TZ/);
  assert.match(query.sql, /status = \?/);
  assert.match(query.sql, /customer_name LIKE \?/);
  assert.deepEqual(query.values, [
    "user-id",
    "2026-12-01 00:00:00",
    "2027-01-01 00:00:00",
    "Active",
    "%Kumar%",
    "%Kumar%",
    "%Kumar%",
    "%Kumar%",
    "%Kumar%",
  ]);
});

test("product date filtering combines with category, publication status, badge, and search", async (t) => {
  const queries = await captureQueries(t, () =>
    listProducts("user-id", {
      search: "mesh",
      category: "Screens",
      status: "Active",
      badge: "New",
      dateRange,
    }),
  );

  assert.equal(queries.length, 2);
  assert.match(queries[0].sql, /created_at >= CONVERT_TZ/);
  assert.match(queries[0].sql, /category = \?/);
  assert.match(queries[0].sql, /is_active = \?/);
  assert.match(queries[0].sql, /badge = \?/);
  assert.match(queries[0].sql, /name LIKE \?/);
  assert.deepEqual(queries[0].values, [
    "user-id",
    "2026-12-01 00:00:00",
    "2027-01-01 00:00:00",
    "Screens",
    1,
    "New",
    "%mesh%",
  ]);
  assert.deepEqual(queries[1].values, ["user-id"]);
});

test("saved quotation date filtering uses inclusive issue-date boundaries", async (t) => {
  const [query] = await captureQueries(t, () =>
    listSavedQuotations("user-id", dateRange),
  );

  assert.match(query.sql, /user_id = \? AND issue_date BETWEEN \? AND \?/);
  assert.deepEqual(query.values, ["user-id", "2026-12-01", "2026-12-31"]);
});
