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
    <div data-admin-tone={tone} className="admin-stat-card rounded-xl border border-[#E4E4E7] bg-white p-5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[.14em] text-[#71717A]">{label}</span>
        <div className="admin-stat-icon flex h-9 w-9 items-center justify-center rounded-lg">{icon}</div>
      </div>
      <div className="admin-stat-value mt-3 font-display text-[28px] font-extrabold tabular-nums">{value}</div>
      {delta && <div className="mt-1 text-xs font-medium text-emerald-700">{delta}</div>}
    </div>
  );
}
