export const ADMIN_PAGE_SIZE = 50;

export function requestedPage(params: URLSearchParams) {
  const value = Number(params.get("page") ?? 1);
  return Number.isSafeInteger(value) && value > 0 ? Math.min(value, 1_000_000) : 1;
}

export function clampPage(page: number, total: number) {
  return Math.min(page, Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)));
}
