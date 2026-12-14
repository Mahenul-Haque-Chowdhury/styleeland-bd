import { test, expect } from "@playwright/test";
import { PrismaClient, type OrderStatus } from "@prisma/client";
import { COOKIE_NAME, createSessionToken } from "../lib/adminAuth";
import { ADMIN_PAGE_SIZE, clampPage, requestedPage } from "../lib/adminPagination";

test("admin pages use a fixed size and clamp invalid page values", () => {
  expect(ADMIN_PAGE_SIZE).toBe(50);
  for (const page of ["0", "-1", "invalid", "1.5"]) expect(requestedPage(new URLSearchParams({ page }))).toBe(1);
  expect(clampPage(99, 101)).toBe(3);
  expect(clampPage(3, 0)).toBe(1);
});

test.describe("Server pagination and admin color accents", () => {
  test.skip(process.env.QA_TRACKING_DB !== "1", "Requires an isolated local test database and app server");
  let db: PrismaClient;
  const phone = (i: number) => `017${String(i).padStart(8, "0")}`;
  test.beforeAll(async () => {
    if (!["localhost", "127.0.0.1"].includes(new URL(process.env.DATABASE_URL || "http://invalid").hostname)) throw new Error("Refusing to reset a non-local database");
    db = new PrismaClient();
  });
  test.beforeEach(async ({ context }) => {
    await db.order.deleteMany();
    const base = Date.now() - 180000;
    const orders = Array.from({ length: 113 }, (_, i) => ({
      id: `qa-page-${String(i).padStart(3, "0")}`, ref: `ML-QA-${String(i).padStart(3, "0")}`,
      name: `Customer ${String(i).padStart(3, "0")}`, phone: phone(i), addr: "Original address, Dhaka",
      productSlot: "qa-test-product", productName: "QA Test Polo", size: "M", qty: 1, total: "Tk 500",
      status: (i % 3 === 0 ? "CANCELLED" : "PENDING") as OrderStatus, createdAt: new Date(base + i * 1000),
    }));
    orders.push({ ...orders[0], id: "qa-repeat-1", ref: "ML-QA-repeat-1", name: "Returning Customer", addr: "Updated address, Dhaka", total: "Tk 1,200", qty: 2, status: "CONFIRMED", createdAt: new Date(base + 114000) });
    orders.push({ ...orders[0], id: "qa-repeat-2", ref: "ML-QA-repeat-2", name: "Returning Latest", addr: "Latest address, Dhaka", status: "SHIPPED", createdAt: new Date(base + 115000) });
    await db.order.createMany({ data: orders });
    await context.addCookies([{ name: COOKIE_NAME, value: createSessionToken(), url: "http://localhost:3000" }]);
  });
  test.afterAll(async () => { await db?.$disconnect(); });

  test("orders return 50 rows, stable pages, global totals, and lifetime returning badges", async ({ context }) => {
    const get = async (params = "") => (await context.request.get(`/api/admin/orders${params}`)).json();
    const pages = await Promise.all([1, 2, 3].map((page) => get(`?page=${page}`)));
    expect(pages.map((p) => p.orders.length)).toEqual([50, 50, 15]);
    expect(new Set(pages.flatMap((p) => p.orders.map((o: { id: string }) => o.id))).size).toBe(115);
    expect(pages[0]).toMatchObject({ total: 115, filteredTotal: 115, totalReturningCustomers: 1, pageSize: 50, statusCounts: { PENDING: 75, CANCELLED: 38, CONFIRMED: 1, SHIPPED: 1 } });
    expect(pages[0].orders.slice(0, 2).every((o: { isReturningCustomer: boolean }) => o.isReturningCustomer)).toBeTruthy();
    expect(pages[2].orders.find((o: { id: string }) => o.id === "qa-page-000").isReturningCustomer).toBe(false);
    expect((await get("?page=999")).page).toBe(3);
    const search = await get("?page=3&q=ML-QA-001");
    expect(search).toMatchObject({ page: 1, total: 115, filteredTotal: 1, totalReturningCustomers: 1 });
    expect(search.orders[0].ref).toBe("ML-QA-001");
    expect((await get("?q=%25")).filteredTotal).toBe(0);
    expect((await get("?status=CANCELLED")).filteredTotal).toBe(38);
    expect((await context.request.get("/api/admin/orders?status=INVALID")).status()).toBe(400);
  });

  test("customers are paged after grouping, with lifetime spend and latest details", async ({ context }) => {
    const get = async (params = "") => (await context.request.get(`/api/admin/customers${params}`)).json();
    const pages = await Promise.all([1, 2, 3].map((page) => get(`?page=${page}`)));
    expect(pages.map((p) => p.customers.length)).toEqual([50, 50, 13]);
    expect(new Set(pages.flatMap((p) => p.customers.map((c: { phone: string }) => c.phone))).size).toBe(113);
    expect(pages[0]).toMatchObject({ total: 113, filteredTotal: 113, page: 1, pageSize: 50 });
    expect(pages[0].customers[0]).toMatchObject({ phone: phone(0), name: "Returning Latest", addr: "Latest address, Dhaka", orders: 3, spent: 2900 });
    expect((await get("?page=999")).page).toBe(3);
    expect(await get(`?page=3&q=${phone(1)}`)).toMatchObject({ total: 113, filteredTotal: 1, page: 1 });
    expect((await get("?q=returning%20latest")).customers[0].orders).toBe(3);
    expect((await get("?q=missing")).customers).toEqual([]);
  });

  test("CSV exports every match across pages and download batches", async ({ context }) => {
    const sample = await db.order.findFirstOrThrow();
    await db.order.createMany({ data: Array.from({ length: 501 }, (_, i) => ({ ...sample, id: `export-${i}`, ref: `ML-EXPORT-${i}` })) });
    const response = await context.request.get("/api/admin/orders/export");
    expect(response.ok()).toBeTruthy();
    expect(response.headers()["content-disposition"]).toContain("attachment");
    expect((await response.text()).trim().split("\r\n")).toHaveLength(617);
    const filtered = await context.request.get("/api/admin/orders/export?q=ML-QA-001");
    expect((await filtered.text()).trim().split("\r\n")).toHaveLength(2);
  });

  test("table controls page and search across all records; dashboard totals stay correct", async ({ page }) => {
    await page.goto("/management/orders");
    await expect(page.getByText("1–50 of 115", { exact: true })).toBeVisible();
    await expect(page.locator("tbody tr")).toHaveCount(50);
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText("51–100 of 115", { exact: true })).toBeVisible();
    await expect(page.locator("tbody tr")).toHaveCount(50);
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText("101–115 of 115", { exact: true })).toBeVisible();
    await expect(page.locator("tbody tr")).toHaveCount(15);
    await page.getByPlaceholder("Search ref, name, phone, product…").fill("ML-QA-001");
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await expect(page.getByText("Page 1 of 1", { exact: true })).toBeVisible();
    await expect(page.getByText("115 total orders", { exact: true })).toBeVisible();
    await page.getByPlaceholder("Search ref, name, phone, product…").fill("");
    await expect(page.locator("tbody tr")).toHaveCount(50);
    await page.screenshot({ path: "test-results/admin-orders-colors.png", fullPage: true });
    await page.goto("/management/customers");
    await expect(page.getByText("1–50 of 113", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText("51–100 of 113", { exact: true })).toBeVisible();
    await page.getByPlaceholder("Search name or phone…").fill(phone(1));
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await expect(page.getByText("Page 1 of 1", { exact: true })).toBeVisible();
    await page.screenshot({ path: "test-results/admin-customers-colors.png", fullPage: true });
    await page.goto("/management");
    const cards = page.locator(".admin-stat-card");
    await expect(cards).toHaveCount(4);
    await expect(cards.nth(0)).toContainText("115");
    await expect(cards.nth(1)).toContainText("Tk 40,400");
    await expect(cards.nth(2)).toContainText("75");
    await expect(cards.nth(3)).toContainText("113");
    await expect(page.locator("tbody tr")).toHaveCount(6);
    await page.screenshot({ path: "test-results/admin-dashboard-colors.png", fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: "test-results/admin-dashboard-mobile.png", fullPage: true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  });

  test("deleting the last page clamps the next load to an existing page", async ({ page }) => {
    await page.goto("/management/orders");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText("51–100 of 115", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText("101–115 of 115", { exact: true })).toBeVisible();
    const ids = (await db.order.findMany({ orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: 100 })).map((o) => o.id);
    await db.order.deleteMany({ where: { id: { in: ids } } });
    await page.getByRole("button", { name: "Refresh", exact: true }).click();
    await expect(page.getByText("Page 2 of 2", { exact: true })).toBeVisible();
    await expect(page.locator("tbody tr")).toHaveCount(50);
  });
});
