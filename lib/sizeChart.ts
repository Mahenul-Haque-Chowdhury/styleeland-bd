// Size charts are stored as CSV text in inches: first line is the header,
// first column is the size. Shared by the storefront and the admin editor.
export type SizeChart = { head: string[]; rows: string[][] };

export function parseSizeChart(text: string): SizeChart | null {
  const lines = (text ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.split(",").map((c) => c.trim()));
  if (lines.length < 2) return null;
  const [head, ...rows] = lines;
  return { head, rows: rows.map((r) => head.map((_, i) => r[i] ?? "")) };
}

/** Back to CSV. Blank rows are dropped; a chart with no measurements is "". */
export function serializeSizeChart({ head, rows }: SizeChart): string {
  const clean = (c: string) => c.replace(/[,\r\n]+/g, " ").trim();
  if (!rows.some((r) => r.slice(1).some((c) => clean(c)))) return "";
  return [head, ...rows.filter((r) => r.some((c) => clean(c)))].map((r) => r.map(clean).join(", ")).join("\n");
}

// Columns that aren't lengths in inches are never converted.
const NOT_INCHES = /\b(kg|cm|weight|age)\b/i;

/** Inches to cm for one cell. Handles "27.5", "27 1/2" and ranges ("38-40"). */
export function cellToCm(value: string, header: string): string {
  if (NOT_INCHES.test(header)) return value;
  return value.replace(/(\d+)\s+(\d+)\/([1-9]\d*)|\d+(?:\.\d+)?/g, (m, whole, num, den) => {
    const inches = whole ? Number(whole) + Number(num) / Number(den) : Number(m);
    return String(Math.round(inches * 25.4) / 10);
  });
}
