import { Prisma, type OrderStatus } from "@prisma/client";

const statuses = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"];

export function orderFilters(params: URLSearchParams): Prisma.OrderWhereInput {
  const q = (params.get("q") ?? "").trim().slice(0, 150).replace(/[\\%_]/g, "\\$&");
  const status = params.get("status") ?? "ALL";
  if (status !== "ALL" && !statuses.includes(status)) throw new Error("Invalid order status");
  return {
    ...(status !== "ALL" ? { status: status as OrderStatus } : {}),
    ...(q ? { OR: ["ref", "name", "phone", "productName"].map((field) => ({ [field]: { contains: q, mode: "insensitive" } })) } : {}),
  };
}

// Historical formatting remains equivalent to the returning-customer helper.
// New storefront input is still the local 11-digit form.
const digits = Prisma.sql`regexp_replace(regexp_replace("phone", '[^0-9]', '', 'g'), '^00', '')`;
export const phoneKeySql = Prisma.sql`CASE
  WHEN ${digits} LIKE '880%' THEN ${digits}
  WHEN ${digits} LIKE '0%' THEN '880' || substring(${digits} from 2)
  WHEN length(${digits}) = 10 THEN '880' || ${digits}
  ELSE ${digits} END`;

export const orderValueSql = Prisma.sql`COALESCE(NULLIF(regexp_replace("total", '[^0-9]', '', 'g'), '')::numeric, 0) * "qty"`;
