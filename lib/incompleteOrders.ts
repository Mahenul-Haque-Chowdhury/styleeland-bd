import { isValidBdPhone } from "./phoneInput";

export type IncompleteItem = { productSlot: string; productName: string; size: string; qty: number };
export type CheckoutDraft = { phone: string; name: string; addr: string; note: string; source: string; items: IncompleteItem[] };

export function isCheckoutId(id: unknown): id is string {
  return typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

/** Older in-app browsers may provide getRandomValues but not randomUUID. */
export function createCheckoutId(): string | undefined {
  try {
    if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  } catch {
    // Optional lead capture must not prevent the actual checkout.
    return undefined;
  }
}

export function parseCheckoutDraft(body: unknown) {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  if (!isCheckoutId(b.id) || typeof b.phone !== "string" || !isValidBdPhone(b.phone)) return null;
  if (typeof b.revision !== "number" || !Number.isSafeInteger(b.revision) || b.revision <= 0) return null;
  const text = (key: string, max: number) => typeof b[key] === "string" ? (b[key] as string).trim().slice(0, max) : "";
  const items: IncompleteItem[] = [];
  if (Array.isArray(b.items)) {
    for (const item of b.items.slice(0, 20)) {
      if (!item || typeof item !== "object" || typeof item.productSlot !== "string" || typeof item.productName !== "string") continue;
      items.push({ productSlot: item.productSlot.slice(0, 150), productName: item.productName.slice(0, 200), size: typeof item.size === "string" ? item.size.slice(0, 50) : "", qty: Number.isInteger(item.qty) ? Math.max(1, Math.min(20, item.qty)) : 1 });
    }
  }
  if (!items.length) return null;
  return { id: b.id, phone: b.phone, revision: b.revision, name: text("name", 150), addr: text("addr", 1000), note: text("note", 500), source: text("source", 200), items };
}
