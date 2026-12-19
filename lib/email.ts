import { Resend } from "resend";
import { orderAmount } from "@/lib/confirmedPurchase";

const apiKey = process.env.RESEND_API_KEY;
// Wrap the address in a display name so inboxes show "Stylee Land New Order"
// instead of the bare mailbox ("orders"). If ORDER_NOTIFY_FROM already
// includes a display name (e.g. `Foo <a@b.com>`), leave it as-is.
const rawFrom = process.env.ORDER_NOTIFY_FROM;
const from = rawFrom && !rawFrom.includes("<") ? `Stylee Land New Order <${rawFrom}>` : rawFrom;
const to = process.env.ORDER_NOTIFY_TO;

const resend = apiKey ? new Resend(apiKey) : null;

function esc(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
}

export type OrderEmailData = {
  ref: string;
  productName: string;
  productSlot: string;
  size: string;
  color?: string;
  qty: number;
  total: string;
  deliveryFee: number;
  name: string;
  phone: string;
  addr: string;
  note: string | null;
};

/**
 * Sends a new-order notification to the shop owner. Never throws: logs and
 * returns on any failure so order placement is unaffected.
 */
export async function sendOrderNotification(o: OrderEmailData) {
  if (!resend || !from || !to) {
    console.warn("[email] Skipping order notification: RESEND_API_KEY / ORDER_NOTIFY_FROM / ORDER_NOTIFY_TO not set");
    return;
  }

  const rows: [string, string][] = [
    ["Order ref", o.ref],
    ["Product", `${o.productName} (${o.productSlot})`],
    ["Size", o.size],
    ...(o.color ? [["Colour", o.color] as [string, string]] : []),
    ["Quantity", String(o.qty)],
    // `total` is the price of one piece, and may already start with "Tk".
    ["Price each", `Tk ${o.total.replace(/^\s*Tk\.?\s*/i, "")}`],
    ["Delivery fee", `Tk ${o.deliveryFee}`],
    ["Total to collect", `Tk ${orderAmount(o).toLocaleString("en-US")}`],
    ["Customer", o.name],
    ["Phone", o.phone],
    ["Address", o.addr],
    ["Note", o.note ?? "-"],
  ];

  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;font-size:14px;color:#111">
      <h2 style="margin:0 0 12px">New order ${esc(o.ref)}</h2>
      <table style="border-collapse:collapse">
        ${rows
          .map(
            ([k, v]) =>
              `<tr><td style="padding:4px 12px 4px 0;color:#666;vertical-align:top">${esc(k)}</td><td style="padding:4px 0">${esc(v)}</td></tr>`
          )
          .join("")}
      </table>
    </div>`;

  const text = rows.map(([k, v]) => `${k}: ${v}`).join("\n");

  try {
    const { error } = await resend.emails.send({
      from,
      to,
      subject: `New order ${o.ref} from ${o.name}`,
      html,
      text,
    });
    if (error) console.error("[email] Resend returned error", error);
  } catch (err) {
    console.error("[email] Failed to send order notification", err);
  }
}
