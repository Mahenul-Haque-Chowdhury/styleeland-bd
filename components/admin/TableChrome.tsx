export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="p-2">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-5 border-t border-[#e3e8ef] px-4 py-3.5 first:border-t-0">
          {Array.from({ length: cols }).map((_, c) => (
            <div key={c} className="h-3.5 flex-1 animate-pulse rounded bg-[#e3e8ef]" style={{ maxWidth: c === 0 ? 90 : undefined }} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      {icon && <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f1f4f8] text-[#9aa4b4]">{icon}</div>}
      <div className="text-sm font-semibold text-[#4e5768]">{title}</div>
      {description && <p className="m-0 max-w-[320px] text-xs text-[#6b7689]">{description}</p>}
      {action}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="mb-6 flex items-center gap-2.5 rounded-2xl border border-rose-400/25 bg-rose-50 p-4 text-sm text-rose-600">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="flex-none">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v5M12 16h.01" />
      </svg>
      {message}
    </div>
  );
}
