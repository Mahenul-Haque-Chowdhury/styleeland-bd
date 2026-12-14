"use client";

import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  ComposedChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TimeseriesPoint, FunnelStep, NamedCount } from "@/lib/analytics/types";

const ACCENT = "#ff0000";
const BLUE = "#3B6FD4";
const GRID = "rgba(0,0,0,0.08)";
const AXIS = "rgba(0,0,0,0.45)";

const tooltipStyle = {
  background: "#FFFFFF",
  border: "1px solid #E4E4E7",
  borderRadius: 8,
  fontSize: 12,
  color: "#18181B",
} as const;

function shortDate(d: string) {
  const [, m, day] = String(d).split("-");
  return day && m ? `${day}.${m}` : String(d);
}

// Recharts' labelFormatter/tickFormatter pass through extra args; wrap so the
// signature matches without leaking `any`.
const fmtLabel = (v: unknown) => shortDate(String(v));

export function SessionsRevenueChart({ data }: { data: TimeseriesPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
        <defs>
          <linearGradient id="sessFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={BLUE} stopOpacity={0.28} />
            <stop offset="100%" stopColor={BLUE} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis
          dataKey="date"
          tickFormatter={fmtLabel}
          tick={{ fill: AXIS, fontSize: 10 }}
          axisLine={{ stroke: GRID }}
          tickLine={false}
          minTickGap={24}
        />
        <YAxis
          yAxisId="left"
          tick={{ fill: AXIS, fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          width={38}
        />
        <YAxis
          yAxisId="right"
          orientation="right"
          tick={{ fill: AXIS, fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          width={44}
        />
        <Tooltip contentStyle={tooltipStyle} labelFormatter={fmtLabel} />
        <Area
          yAxisId="left"
          type="monotone"
          dataKey="sessions"
          name="Sessions"
          stroke={BLUE}
          strokeWidth={2}
          fill="url(#sessFill)"
        />
        <Line
          yAxisId="right"
          type="monotone"
          dataKey="revenue"
          name="Revenue"
          stroke={ACCENT}
          strokeWidth={2}
          dot={false}
        />
        <Legend wrapperStyle={{ fontSize: 11, color: AXIS }} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function FunnelChart({ steps }: { steps: FunnelStep[] }) {
  const data = steps.map((s) => ({ ...s, name: s.label }));
  return (
    <ResponsiveContainer width="100%" height={Math.max(160, steps.length * 44)}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 32, bottom: 4, left: 8 }}>
        <CartesianGrid stroke={GRID} horizontal={false} />
        <XAxis type="number" tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} />
        <YAxis
          type="category"
          dataKey="name"
          tick={{ fill: AXIS, fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          width={96}
        />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
        <Bar dataKey="count" name="Events" radius={[0, 4, 4, 0]}>
          {data.map((_, i) => (
            <Cell key={i} fill={ACCENT} fillOpacity={0.35 + (0.6 * (data.length - i)) / data.length} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

const DONUT_COLORS = [BLUE, ACCENT, "#7C8FF0", "#C9743C", "#8B8B92", "#5FA8A0", "#B0708E", "#6C7BD1"];

export function DistributionDonut({ items }: { items: NamedCount[] }) {
  const data = items.filter((i) => i.count > 0);
  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie
          data={data}
          dataKey="count"
          nameKey="name"
          innerRadius="58%"
          outerRadius="82%"
          paddingAngle={2}
          stroke="none"
        >
          {data.map((_, i) => (
            <Cell key={i} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip contentStyle={tooltipStyle} />
        <Legend
          layout="vertical"
          align="right"
          verticalAlign="middle"
          wrapperStyle={{ fontSize: 11, color: AXIS }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
