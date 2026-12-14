import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";

test.describe("Checkout production regressions", () => {
  test.skip(process.env.QA_TRACKING_DB !== "1", "Requires a disposable local database and app server");
  let db: PrismaClient;
  const details = { name: "QA Resilience", phone: "01712345678", addr: "Test Address, Dhaka", deliveryFee: 70 };
  const item = { productSlot: "qa-test-product", size: "M", qty: 1 };
  test.beforeAll(() => {
    if (!["localhost", "127.0.0.1"].includes(new URL(process.env.DATABASE_URL || "http://invalid").hostname)) throw new Error("Refusing a non-local database");
    db = new PrismaClient();
  });
  test.beforeEach(async () => {
    await db.order.deleteMany();
    await db.incompleteOrder.deleteMany();
    await db.rateLimitBucket.deleteMany();
  });
  test.afterAll(async () => { await db?.$disconnect(); });

  test("six cart lines use one rate-limit budget and save atomically", async ({ request }) => {
    const response = await request.post("/api/orders", { data: { ...details, items: Array.from({ length: 6 }, () => item), checkoutDraftId: randomUUID() } });
    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.refs).toHaveLength(6);
    expect(await db.order.count()).toBe(6);
    expect((await db.order.aggregate({ _sum: { deliveryFee: true } }))._sum.deliveryFee).toBe(70);
    expect((await db.rateLimitBucket.findFirst({ where: { key: { startsWith: "order:" } } }))?.count).toBe(1);
    const lookup = await request.get(`/api/orders/lookup?ref=${data.ref}&phone=${details.phone}`);
    expect((await lookup.json()).checkout).toMatchObject({ ref: data.ref, value: 3070, num_items: 6 });
  });

  test("a missing or unavailable cart line saves no partial orders", async ({ request }) => {
    for (const invalid of [{ ...item, productSlot: "not-a-product" }, { ...item, size: "L" }]) {
      const response = await request.post("/api/orders", { data: { ...details, items: [item, invalid], checkoutDraftId: randomUUID() } });
      expect(response.status()).toBe(400);
      expect(await db.order.count()).toBe(0);
    }
  });

  test("concurrent retries reuse orders and prices come from the catalog", async ({ request }) => {
    // A stale/tampered client price is accepted but always charged at the DB price.
    const tampered = await request.post("/api/orders", { data: { ...details, ...item, total: "1" } });
    expect(tampered.ok()).toBeTruthy();
    expect(await db.order.findFirst()).toMatchObject({ total: "500" });
    await db.order.deleteMany();
    await db.rateLimitBucket.deleteMany();
    const data = { ...details, ...item, productName: "Fake name", total: "500", checkoutDraftId: randomUUID() };
    const responses = await Promise.all([request.post("/api/orders", { data }), request.post("/api/orders", { data })]);
    expect(responses.every((r) => r.ok())).toBeTruthy();
    expect((await responses[0].json()).ref).toBe((await responses[1].json()).ref);
    expect(await db.order.count()).toBe(1);
    expect(await db.order.findFirst()).toMatchObject({ productName: "QA Test Polo", total: "500" });
  });

  test("an optional lead-table failure cannot cancel a saved order", async ({ request }) => {
    await db.$executeRawUnsafe('ALTER TABLE "IncompleteOrder" RENAME TO "IncompleteOrder_qa_unavailable"');
    try {
      const response = await request.post("/api/orders", { data: { ...details, ...item, checkoutDraftId: randomUUID() } });
      expect(response.ok()).toBeTruthy();
      expect(await db.order.count()).toBe(1);
    } finally {
      await db.$executeRawUnsafe('ALTER TABLE "IncompleteOrder_qa_unavailable" RENAME TO "IncompleteOrder"');
    }
  });

  test("broken Pixel, malformed cookie, and older UUID support do not block checkout", async ({ page, context }) => {
    await context.addCookies([{ name: "_fbp", value: "%E0%A4%A", url: "http://localhost:3000" }]);
    await page.addInitScript(() => {
      Object.defineProperty(Crypto.prototype, "randomUUID", { configurable: true, value: undefined });
      Object.defineProperty(window, "fbq", { configurable: true, get: () => () => { throw new Error("Blocked third-party tracker"); }, set: () => {} });
      window.__mpPixelId = "qa";
    });
    await page.goto("/product/qa-test-product");
    await page.getByRole("button", { name: "M", exact: true }).click();
    await page.getByRole("button", { name: "Buy Now", exact: true }).click();
    await expect(page).toHaveURL(/\/cart/);
    await page.getByPlaceholder("আপনার নাম / Your name").fill(details.name);
    await page.getByPlaceholder("01XXXXXXXXX").fill(details.phone);
    await page.getByPlaceholder("House, road, area, district").fill(details.addr);
    await page.getByRole("button", { name: "Confirm order", exact: true }).click();
    await expect(page).toHaveURL(/\/order\/ML-/);
    expect(await db.order.count()).toBe(1);
  });
});
