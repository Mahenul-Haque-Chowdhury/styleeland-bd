import { test, expect } from "@playwright/test";
import { loadEnvConfig } from "@next/env";
import { getReturningCustomers } from "../lib/returningCustomers";
import { COOKIE_NAME, createSessionToken } from "../lib/adminAuth";

const order = (id: string, phone: string, day: number) => ({
  id, phone, createdAt: `2026-10-${String(day).padStart(2, "0")}T10:00:00.000Z`,
});

test("normalizes phones, counts unique customers, and badges only later orders", () => {
  const orders = [
    order("third", "008801712345678", 3),
    order("first", "01712345678", 1),
    order("second", "+880 1712-345678", 2),
    order("other-first", "01912345678", 1),
    order("other-second", "1912345678", 2),
    order("new", "01812345678", 1),
    order("blank-1", "", 1), order("blank-2", "", 2),
    order("invalid-1", "123", 1), order("invalid-2", "123", 2),
  ];
  const result = getReturningCustomers(orders);
  expect(result.total).toBe(2);
  expect([...result.orderIds].sort()).toEqual(["other-second", "second", "third"]);
  expect(getReturningCustomers([...orders].reverse())).toEqual(result);
  expect(getReturningCustomers(orders.filter((o) => !["second", "third"].includes(o.id))).total).toBe(1);
  expect(getReturningCustomers([]).total).toBe(0);
});

test("orders page shows badges and keeps the total while filtering", async ({ page, context }) => {
  loadEnvConfig(process.cwd());
  test.skip(!process.env.ADMIN_SESSION_SECRET, "Local admin session secret required");
  await context.addCookies([{ name: COOKIE_NAME, value: createSessionToken(), url: "http://localhost:3000" }]);
  const orders = [order("repeat", "+880 1712-345678", 2), order("first", "01712345678", 1), order("new", "01812345678", 3)]
    .map((o) => ({ ...o, isReturningCustomer: o.id === "repeat", ref: `ML-${o.id}`, name: o.id === "new" ? "New Customer" : "Repeat Customer", productName: "Test Polo", productSlot: "test", size: "M", qty: 1, total: "Tk 500", deliveryFee: 0, addr: "Dhaka", note: null, internalNote: null, status: o.id === "first" ? "CANCELLED" : "PENDING" }));
  await page.route("**/api/admin/orders?*", (route) => {
    const query = new URL(route.request().url()).searchParams.get("q") || "";
    const filtered = orders.filter((o) => o.name.toLowerCase().includes(query.toLowerCase()));
    return route.fulfill({ json: { orders: filtered, total: 3, filteredTotal: filtered.length, page: 1, pageSize: 50, totalReturningCustomers: 1, statusCounts: { PENDING: 2, CANCELLED: 1 } } });
  });
  await page.goto("/management/orders");
  await expect(page.getByText("3 total orders", { exact: true })).toBeVisible();
  await expect(page.getByText("1 total returning customers", { exact: true })).toBeVisible();
  const repeatRow = page.getByRole("row").filter({ hasText: "ML-repeat" });
  await expect(repeatRow.getByText("Returning", { exact: true })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: "ML-first" }).getByText("Returning", { exact: true })).toHaveCount(0);
  await repeatRow.click();
  await expect(page.getByText("Returning", { exact: true })).toHaveCount(2);
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByPlaceholder("Search ref, name, phone, product…").fill("New Customer");
  await expect(page.getByText("Returning", { exact: true })).toHaveCount(0);
  await expect(page.getByText("1 total returning customers", { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByText("1 total returning customers", { exact: true })).toBeVisible();
});
