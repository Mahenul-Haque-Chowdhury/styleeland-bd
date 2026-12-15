export function StatCard({
  label,
  value,
  delta,
  icon,
  tone = "blue",
}: {
  label: string;
  value: string;
  delta?: string;
  icon: React.ReactNode;
  tone?: "blue" | "green" | "amber" | "violet";
}) {
  return (
    <div data-admin-tone={tone} className="admin-stat-card rounded-2xl border border-[#e3e8ef] p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="admin-stat-icon flex h-10 w-10 items-center justify-center rounded-xl">{icon}</div>
        {delta && (
          <span className="rounded-full bg-[#e7f6f1] px-2.5 py-1 text-[11px] font-semibold text-[#0f7d61]">{delta}</span>
        )}
      </div>
      <div className="admin-stat-value mt-5 text-[28px] font-bold leading-none tracking-[-0.01em] tabular-nums">{value}</div>
      <div className="mt-1.5 text-[13px] text-[#6b7689]">{label}</div>
    </div>
  );
}
