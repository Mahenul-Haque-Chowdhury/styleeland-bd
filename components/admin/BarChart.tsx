type BarChartPoint = { label: string; value: number };

export function BarChart({
  data,
  formatValue = (v) => String(v),
  formatLabel,
  height = 160,
  color = "var(--admin-strong, #1d4ed8)",
}: {
  data: BarChartPoint[];
  /** Full value, shown in the hover tooltip. */
  formatValue?: (v: number) => string;
  /** Compact value drawn above each bar. Defaults to `formatValue`. */
  formatLabel?: (v: number) => string;
  height?: number;
  color?: string;
}) {
  const label = formatLabel ?? formatValue;
  const max = Math.max(1, ...data.map((d) => d.value));
  const barWidthPct = 100 / data.length;
  // Room above the tallest bar for its value label.
  const LABEL_BAND = 18;
  const plotHeight = height - LABEL_BAND;

  return (
    <div>
      <div className="relative w-full" style={{ height }}>
        <svg
          viewBox={`0 0 100 ${height}`}
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          {data.map((d, i) => {
            const barHeight = (d.value / max) * (plotHeight - 4);
            const x = i * barWidthPct;
            return (
              <rect
                key={i}
                x={x + barWidthPct * 0.15}
                y={height - barHeight}
                width={barWidthPct * 0.7}
                height={Math.max(barHeight, d.value > 0 ? 2 : 0)}
                fill={color}
                opacity={d.value > 0 ? 0.85 : 0.12}
                rx="1"
              >
                <title>{`${d.label}: ${formatValue(d.value)}`}</title>
              </rect>
            );
          })}
        </svg>

        {/* Value labels, positioned in HTML so `preserveAspectRatio="none"`
            doesn't stretch the text. */}
        {data.map((d, i) => {
          const barHeight = (d.value / max) * (plotHeight - 4);
          return (
            <div
              key={i}
              className="absolute text-center text-[9px] font-semibold tabular-nums text-[#4e5768]"
              style={{
                left: `${i * barWidthPct}%`,
                width: `${barWidthPct}%`,
                bottom: `${Math.max(barHeight, d.value > 0 ? 2 : 0) + 2}px`,
              }}
            >
              {d.value > 0 ? label(d.value) : ""}
            </div>
          );
        })}
      </div>

      <div className="mt-1.5 flex text-[9px] text-[#9aa4b4]">
        {data.map((d, i) => (
          <div
            key={i}
            style={{ width: `${barWidthPct}%` }}
            className={`text-center ${i % 2 === 0 ? "" : "opacity-0 sm:opacity-100"}`}
          >
            {d.label}
          </div>
        ))}
      </div>
    </div>
  );
}
