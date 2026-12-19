"use client";

import { useState } from "react";
import { parseSizeChart, serializeSizeChart, type SizeChart } from "@/lib/sizeChart";

const CELL =
  "w-full min-w-[84px] rounded-md border border-[#D4D4D8] bg-white px-2.5 py-2 text-sm text-[#0c2747] outline-none focus:border-accent";
const BTN =
  "rounded-lg border border-[#D4D4D8] px-3.5 py-2 text-xs font-bold text-[#33405a] hover:bg-[#f1f4f8]";
const REMOVE = "flex h-8 w-8 flex-none items-center justify-center rounded text-[#6b7689] hover:text-rose-600";

/** Table editor for a product's size chart. Reads and writes the stored CSV. */
export function SizeChartEditor({
  value,
  sizes,
  onChange,
}: {
  value: string;
  sizes: string[];
  onChange: (csv: string) => void;
}) {
  // The grid is kept here because half-filled rows don't survive the CSV.
  const [grid, setGrid] = useState<SizeChart | null>(() => parseSizeChart(value));

  function update(next: SizeChart | null) {
    setGrid(next);
    onChange(next ? serializeSizeChart(next) : "");
  }

  if (!grid) {
    return (
      <button
        type="button"
        className={BTN}
        onClick={() => {
          const head = ["Size", "Chest (round)", "Length", "Sleeve"];
          update({ head, rows: (sizes.length ? sizes : [""]).map((s) => [s, "", "", ""]) });
        }}
      >
        + Add size chart
      </button>
    );
  }

  const { head, rows } = grid;
  const missing = sizes.filter((s) => !rows.some((r) => r[0].trim() === s));
  const addRows = (names: string[]) =>
    update({ head, rows: [...rows, ...names.map((s) => head.map((_, i) => (i === 0 ? s : "")))] });

  return (
    <div>
      <div className="overflow-x-auto rounded-lg border border-[#e3e8ef] bg-[#f8fafc] p-2">
        <table className="w-full border-separate border-spacing-1">
          <thead>
            <tr>
              {head.map((h, c) => (
                <th key={c} scope="col" className="p-0 font-normal">
                  <div className="flex items-center">
                    <input
                      value={h}
                      aria-label={`Column ${c + 1} name`}
                      placeholder="e.g. Waist"
                      onChange={(e) => update({ rows, head: head.map((x, i) => (i === c ? e.target.value.replace(/,/g, "") : x)) })}
                      className={`${CELL} font-bold`}
                    />
                    {c > 0 && head.length > 2 && (
                      <button
                        type="button"
                        className={REMOVE}
                        aria-label={`Remove column ${h || c + 1}`}
                        onClick={() =>
                          update({ head: head.filter((_, i) => i !== c), rows: rows.map((r) => r.filter((_, i) => i !== c)) })
                        }
                      >
                        ×
                      </button>
                    )}
                  </div>
                </th>
              ))}
              <td />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((cell, c) => (
                  <td key={c} className="p-0">
                    <input
                      value={cell}
                      aria-label={`${head[c] || `Column ${c + 1}`}, ${c > 0 && r[0] ? r[0] : `row ${i + 1}`}`}
                      placeholder={c === 0 ? "Size" : "inches"}
                      onChange={(e) => {
                        const v = e.target.value.replace(/,/g, "");
                        update({ head, rows: rows.map((x, k) => (k === i ? x.map((y, j) => (j === c ? v : y)) : x)) });
                      }}
                      className={`${CELL} ${c === 0 ? "font-bold" : ""}`}
                    />
                  </td>
                ))}
                <td className="w-8 p-0">
                  {rows.length > 1 && (
                    <button
                      type="button"
                      className={REMOVE}
                      aria-label={`Remove row ${r[0] || i + 1}`}
                      onClick={() => update({ head, rows: rows.filter((_, k) => k !== i) })}
                    >
                      ×
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className={BTN} onClick={() => addRows([""])}>
          + Row
        </button>
        <button
          type="button"
          className={BTN}
          onClick={() => update({ head: [...head, ""], rows: rows.map((r) => [...r, ""]) })}
        >
          + Column
        </button>
        {missing.length > 0 && (
          <button type="button" className={BTN} onClick={() => addRows(missing)}>
            + Add missing sizes ({missing.join(", ")})
          </button>
        )}
        <button type="button" className={`${BTN} ml-auto hover:text-rose-600`} onClick={() => update(null)}>
          Remove chart
        </button>
      </div>
    </div>
  );
}
