const DATE_TIME_ZONE = "Asia/Kolkata";

export const DEFAULT_DATE_RANGE = {
  filter: "allDates",
  startDate: "",
  endDate: "",
  label: "All dates",
};

export const dateFilterOptions = [
  { value: "allDates", label: "All Dates" },
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "thisWeek", label: "This Week" },
  { value: "lastWeek", label: "Last Week" },
  { value: "thisMonth", label: "This Month" },
  { value: "lastMonth", label: "Last Month" },
  { value: "last7Days", label: "Last 7 Days" },
  { value: "last15Days", label: "Last 15 Days" },
  { value: "last30Days", label: "Last 30 Days" },
  { value: "last90Days", label: "Last 90 Days" },
  { value: "thisYear", label: "This Year" },
  { value: "lastYear", label: "Last Year" },
  { value: "custom", label: "Custom Date Range" },
];

function pad(value) {
  return String(value).padStart(2, "0");
}

function parseDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatISODate(date) {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

function addDays(value, amount) {
  const date = parseDate(value);
  date.setUTCDate(date.getUTCDate() + amount);
  return formatISODate(date);
}

export function getKolkataDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: DATE_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function resolveDateFilter(filter, now = new Date()) {
  if (filter === "allDates" || filter === "custom") {
    return { startDate: "", endDate: "" };
  }

  const today = getKolkataDate(now);
  const todayDate = parseDate(today);
  const year = todayDate.getUTCFullYear();
  const month = todayDate.getUTCMonth();
  const dayOfWeek = (todayDate.getUTCDay() + 6) % 7;

  switch (filter) {
    case "today":
      return { startDate: today, endDate: today };
    case "yesterday": {
      const yesterday = addDays(today, -1);
      return { startDate: yesterday, endDate: yesterday };
    }
    case "thisWeek":
      return { startDate: addDays(today, -dayOfWeek), endDate: today };
    case "lastWeek": {
      const lastMonday = addDays(today, -dayOfWeek - 7);
      return { startDate: lastMonday, endDate: addDays(lastMonday, 6) };
    }
    case "thisMonth":
      return {
        startDate: `${year}-${pad(month + 1)}-01`,
        endDate: today,
      };
    case "lastMonth": {
      const lastMonthDate = new Date(Date.UTC(year, month - 1, 1));
      const lastMonthStart =
        `${lastMonthDate.getUTCFullYear()}-${pad(lastMonthDate.getUTCMonth() + 1)}-01`;
      return {
        startDate: lastMonthStart,
        endDate: formatISODate(new Date(Date.UTC(year, month, 0))),
      };
    }
    case "last7Days":
      return { startDate: addDays(today, -6), endDate: today };
    case "last15Days":
      return { startDate: addDays(today, -14), endDate: today };
    case "last30Days":
      return { startDate: addDays(today, -29), endDate: today };
    case "last90Days":
      return { startDate: addDays(today, -89), endDate: today };
    case "thisYear":
      return { startDate: `${year}-01-01`, endDate: today };
    case "lastYear":
      return { startDate: `${year - 1}-01-01`, endDate: `${year - 1}-12-31` };
    default:
      throw new Error(`Unsupported date filter: ${filter}`);
  }
}

export function getDateRangeError(startDate, endDate) {
  const isValidDate = (value) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsedDate = parseDate(value);
    return !Number.isNaN(parsedDate.getTime()) && formatISODate(parsedDate) === value;
  };

  if (!startDate || !endDate) return "Select both a from date and a to date.";
  if (!isValidDate(startDate) || !isValidDate(endDate)) {
    return "Enter valid dates for the range.";
  }
  if (startDate > endDate) return "The from date must be on or before the to date.";
  return "";
}

export function formatDateRangeLabel(startDate, endDate) {
  if (!startDate && !endDate) return "All dates";
  if (!startDate || !endDate) return "Select both dates";

  const formatDate = (value) =>
    new Intl.DateTimeFormat("en-IN", {
      timeZone: "UTC",
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(parseDate(value));

  return `${formatDate(startDate)} – ${formatDate(endDate)}`;
}

export function createDateFilterValue(filter, now = new Date()) {
  const dateRange = resolveDateFilter(filter, now);
  return {
    filter,
    ...dateRange,
    label: formatDateRangeLabel(dateRange.startDate, dateRange.endDate),
  };
}

export function withDateRange(path, dateRange) {
  const queryIndex = path.indexOf("?");
  const pathname = queryIndex === -1 ? path : path.slice(0, queryIndex);
  const query = queryIndex === -1 ? "" : path.slice(queryIndex + 1);
  const params = new URLSearchParams(query);

  if (dateRange?.startDate && dateRange?.endDate) {
    params.set("startDate", dateRange.startDate);
    params.set("endDate", dateRange.endDate);
  } else {
    params.delete("startDate");
    params.delete("endDate");
  }

  const serializedQuery = params.toString();
  return serializedQuery ? `${pathname}?${serializedQuery}` : pathname;
}
