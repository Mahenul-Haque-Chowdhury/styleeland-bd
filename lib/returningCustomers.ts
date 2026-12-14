import { normalizeBdNumber } from "./whatsapp";

type CustomerOrder = { id: string; phone: string; createdAt: string };

/** Derive repeat customers from the full history, before applying table filters. */
export function getReturningCustomers(orders: CustomerOrder[]) {
  const firstByPhone = new Map<string, CustomerOrder>();
  const returningPhones = new Set<string>();
  const returningOrderIds = new Set<string>();

  for (const order of orders) {
    const phone = normalizeBdNumber(order.phone);
    // Do not group empty or malformed legacy phone values as one customer.
    if (!/^8801[3-9]\d{8}$/.test(phone)) continue;
    const first = firstByPhone.get(phone);
    if (!first) {
      firstByPhone.set(phone, order);
      continue;
    }
    returningPhones.add(phone);
    const timeDifference = Date.parse(order.createdAt) - Date.parse(first.createdAt);
    const isEarlier = timeDifference < 0 || (timeDifference === 0 && order.id < first.id);
    if (isEarlier) {
      returningOrderIds.add(first.id);
      firstByPhone.set(phone, order);
    } else {
      returningOrderIds.add(order.id);
    }
  }

  return { total: returningPhones.size, orderIds: returningOrderIds };
}
