/**
 * Shared delivery-zone logic for checkout surfaces (cart + landing pages).
 * Inside Dhaka Tk 70, outside Tk 120 -- matches the fees the /api/orders
 * route accepts.
 */

export type DeliveryZone = "inside" | "outside";

export const DELIVERY_FEES: Record<DeliveryZone, number> = {
  inside: 70,
  outside: 120,
};

const OUTSIDE_DHAKA_HINTS = [
  "chattogram", "chittagong", "sylhet", "khulna", "rajshahi", "barisal", "barishal",
  "rangpur", "mymensingh", "comilla", "cumilla", "narayanganj", "gazipur", "cox's bazar",
  "coxs bazar", "jessore", "jashore", "bogra", "bogura", "dinajpur", "tangail",
  // common Bangla spellings
  "চট্টগ্রাম", "সিলেট", "খুলনা", "রাজশাহী", "বরিশাল", "রংপুর", "ময়মনসিংহ",
  "কুমিল্লা", "নারায়ণগঞ্জ", "গাজীপুর", "কক্সবাজার", "যশোর", "বগুড়া", "টাঙ্গাইল",
];

/** Guess the zone from a free-text address. Returns null when unsure. */
export function guessZone(address: string): DeliveryZone | null {
  const a = address.toLowerCase();
  if (!a.trim()) return null;
  if (a.includes("dhaka") || a.includes("ঢাকা")) {
    // "Dhaka" alongside a known outside-Dhaka district (e.g. "Dhaka-Chattogram
    // Highway, Cumilla") should still count as outside.
    if (OUTSIDE_DHAKA_HINTS.some((hint) => a.includes(hint))) return "outside";
    return "inside";
  }
  if (OUTSIDE_DHAKA_HINTS.some((hint) => a.includes(hint))) return "outside";
  return null;
}
