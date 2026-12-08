function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsedDate = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === value
  );
}

export function parseDateRangeQuery(query) {
  const { startDate, endDate } = query;
  if (startDate === undefined && endDate === undefined) {
    return { dateRange: null };
  }
  if (!isValidDate(startDate) || !isValidDate(endDate)) {
    return {
      error: "A valid startDate and endDate are required for date filtering.",
    };
  }
  if (startDate > endDate) {
    return { error: "startDate must be on or before endDate." };
  }
  return { dateRange: { startDate, endDate } };
}

export function getExclusiveEndDate(endDate) {
  const parsedDate = new Date(`${endDate}T00:00:00.000Z`);
  parsedDate.setUTCDate(parsedDate.getUTCDate() + 1);
  return parsedDate.toISOString().slice(0, 10);
}
