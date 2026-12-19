"use client";

import { useState } from "react";
import { cellToCm, type SizeChart } from "@/lib/sizeChart";

/** Size chart table with an INCH / CM switch. Charts are stored in inches. */
export function SizeChartTable({ chart }: { chart: SizeChart }) {
  const [unit, setUnit] = useState<"inch" | "cm">("inch");

  return (
    <div>
      <div role="group" aria-label="Measurement unit" className="mb-2.5 flex gap-1.5">
        {(["inch", "cm"] as const).map((u) => (
          <button
            key={u}
            type="button"
            aria-pressed={unit === u}
            onClick={() => setUnit(u)}
            className={`h-9 min-w-14 rounded px-3.5 text-[12px] font-semibold uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              unit === u ? "bg-ink text-paper" : "bg-paper text-ink ring-1 ring-inset ring-hairline-2 hover:ring-ink"
            }`}
          >
            {u}
          </button>
        ))}
      </div>
      <div className="overflow-x-auto rounded-md ring-1 ring-card-line">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-hairline-2 bg-paper text-ink">
              {chart.head.map((h, i) => (
                <th key={i} scope="col" className="whitespace-nowrap px-3 py-2 text-left font-bold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {chart.rows.map((r, i) => (
              <tr key={i} className="border-b border-hairline last:border-b-0">
                {r.map((c, j) => (
                  <td key={j} className={`whitespace-nowrap px-3 py-2 tabular-nums ${j === 0 ? "font-semibold text-ink" : "text-muted"}`}>
                    {(j > 0 && unit === "cm" ? cellToCm(c, chart.head[j]) : c) || "·"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
