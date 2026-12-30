export interface ReportPage<T> {
  items: T[];
  page: number;
  totalPages: number;
  start: number;
  end: number;
  total: number;
}

/** Paginate report lists without trapping the user in a nested vertical scroller. */
export function paginateReportItems<T>(
  items: readonly T[],
  requestedPage: number,
  pageSize = 10,
): ReportPage<T> {
  const safePageSize = Number.isFinite(pageSize) ? Math.max(1, Math.trunc(pageSize)) : 10;
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  const page = Math.min(totalPages, Math.max(1, Number.isFinite(requestedPage) ? Math.trunc(requestedPage) : 1));
  const offset = (page - 1) * safePageSize;
  const end = Math.min(offset + safePageSize, total);

  return {
    items: items.slice(offset, end),
    page,
    totalPages,
    start: total === 0 ? 0 : offset + 1,
    end,
    total,
  };
}
