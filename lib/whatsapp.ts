/**
 * WhatsApp deep-link helpers. `wa.me` needs a country-code-prefixed number
 * with no `+` or separators, and a URL-encoded prefill message.
 */

/** Fallback used when the `whatsappNumber` site setting is empty. */
export const DEFAULT_WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "8801577184053";

/**
 * Normalise a Bangladeshi number to E.164 digits for `wa.me`:
 * `01577184053` -> `8801577184053`, `+8801577184053` -> `8801577184053`.
 */
export function normalizeBdNumber(raw: string): string {
  let d = (raw || "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("880")) return d;
  if (d.startsWith("0")) return "880" + d.slice(1);
  if (d.length === 10) return "880" + d; // bare 1577184053
  return d;
}

export function waLink(number: string, text: string): string {
  const n = normalizeBdNumber(number || DEFAULT_WHATSAPP_NUMBER);
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}
