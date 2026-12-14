"use client";

export function Pagination({ page, pageSize = 50, total, loading, onPageChange }: {
  page: number; pageSize?: number; total: number; loading: boolean; onPageChange: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <nav aria-label="Table pagination" className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-5 py-4 text-sm">
      <p aria-live="polite" className="text-slate-600">{total ? `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)} of ${total}` : "0 entries"}</p>
      <div className="flex items-center gap-3">
        <button disabled={loading || page <= 1} onClick={() => onPageChange(page - 1)} className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 font-semibold text-slate-700 transition-colors hover:border-sky-300 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 disabled:cursor-not-allowed disabled:opacity-40">Previous</button>
        <span className="text-xs text-slate-600">Page {page} of {pages}</span>
        <button disabled={loading || page >= pages} onClick={() => onPageChange(page + 1)} className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 font-semibold text-slate-700 transition-colors hover:border-sky-300 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 disabled:cursor-not-allowed disabled:opacity-40">Next</button>
      </div>
    </nav>
  );
}
