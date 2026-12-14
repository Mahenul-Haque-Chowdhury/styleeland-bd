import { test, expect } from "@playwright/test";
import { loadEnvConfig } from "@next/env";
import { COOKIE_NAME, createSessionToken } from "../lib/adminAuth";

test.beforeEach(async ({ context, page }) => {
  loadEnvConfig(process.cwd());
  await context.addCookies([{ name: COOKIE_NAME, value: createSessionToken(), url: "http://localhost:3000" }]);
  await page.route("**/api/admin/notifications", (route) => route.fulfill({ json: { orders: 0, failedOrders: 0 } }));
});

function orders() {
  return ["one", "two"].map((id) => ({
    id, ref: `ML-${id}`, productSlot: "test", productName: "Test Polo", size: "M", qty: 1,
    total: "Tk 500", deliveryFee: 70, name: `Customer ${id}`, phone: "01712345678", addr: "Dhaka",
    note: null, internalNote: null, status: "PENDING", createdAt: "2026-11-03T00:00:00Z", isReturningCustomer: false,
  }));
}

test("status saves in place with updated counts; only manual Refresh reloads the list", async ({ page }) => {
  const entries = orders();
  let listRequests = 0;
  let finishSave!: () => void;
  const saving = new Promise<void>((resolve) => { finishSave = resolve; });
  await page.route("**/api/admin/orders?*", (route) => {
    listRequests++;
    const statusCounts = Object.fromEntries(["PENDING", "CONFIRMED"].map((status) => [status, entries.filter((o) => o.status === status).length]));
    return route.fulfill({ json: { orders: entries, total: 2, filteredTotal: 2, page: 1, pageSize: 50, totalReturningCustomers: 0, statusCounts } });
  });
  await page.route("**/api/admin/orders/one", async (route) => {
    await saving;
    entries[0].status = route.request().postDataJSON().status;
    await route.fulfill({ json: { order: entries[0] } });
  });
  await page.goto("/management/orders");
  const status = page.getByLabel("Status for ML-one", { exact: true });
  await expect(status).toHaveValue("PENDING");
  await status.selectOption("CONFIRMED");
  await expect(status).toHaveValue("CONFIRMED");
  await expect(status).toBeDisabled();
  await expect(page.locator("tbody tr")).toHaveCount(2);
  await expect(page.getByRole("button", { name: "1 confirmed", exact: true })).toBeVisible();
  finishSave();
  await expect(status).toBeEnabled();
  // The removed reload previously started after the 250 ms list debounce.
  await page.waitForTimeout(400);
  expect(listRequests).toBe(1);
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await expect.poll(() => listRequests).toBe(2);
  await expect(status).toHaveValue("CONFIRMED");
});

test("failed status save rolls back that row and drawer without undoing another saved row", async ({ page }) => {
  const entries = orders();
  let listRequests = 0;
  let failFirst!: () => void;
  const saving = new Promise<void>((resolve) => { failFirst = resolve; });
  await page.route("**/api/admin/orders?*", (route) => {
    listRequests++;
    return route.fulfill({ json: { orders: entries, total: 2, filteredTotal: 2, page: 1, pageSize: 50, totalReturningCustomers: 0, statusCounts: { PENDING: 2 } } });
  });
  await page.route("**/api/admin/orders/*", async (route) => {
    if (route.request().url().endsWith("/one")) {
      await saving;
      await route.fulfill({ status: 500, json: { error: "Could not save" } });
    } else {
      entries[1].status = route.request().postDataJSON().status;
      await route.fulfill({ json: { order: entries[1] } });
    }
  });
  await page.goto("/management/orders");
  const first = page.getByLabel("Status for ML-one", { exact: true });
  const second = page.getByLabel("Status for ML-two", { exact: true });
  await first.selectOption("CONFIRMED");
  await second.selectOption("SHIPPED");
  await expect(second).toBeEnabled();
  await page.getByRole("row").filter({ hasText: "ML-one" }).click();
  await expect(page.getByRole("button", { name: "CONFIRMED", exact: true })).toBeDisabled();
  failFirst();
  await expect(first).toHaveValue("PENDING");
  await expect(second).toHaveValue("SHIPPED");
  await expect(page.locator("span").filter({ hasText: /^PENDING$/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "1 pending", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "1 shipped", exact: true })).toBeVisible();
  expect(listRequests).toBe(1);
});
