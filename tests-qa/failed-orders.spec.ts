import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { COOKIE_NAME, createSessionToken } from "../lib/adminAuth";
import { parseCheckoutDraft } from "../lib/incompleteOrders";

test("partial checkout validation requires a local 11-digit number", () => {
  const draft = { id: randomUUID(), phone: "01712345678", revision: Date.now(), items: [{ productSlot: "qa-test-product", productName: "QA Test Polo", qty: 1 }] };
  expect(parseCheckoutDraft(draft)?.name).toBe("");
  for (const phone of ["", "01712", "+8801712345678", "8801712345678", "01212345678"]) {
    expect(parseCheckoutDraft({ ...draft, phone })).toBeNull();
  }
  expect(parseCheckoutDraft({ ...draft, id: "guessable-id" })).toBeNull();
  expect(parseCheckoutDraft({ ...draft, items: [] })).toBeNull();
});

test.describe("Failed order tracking against an isolated database", () => {
  test.skip(process.env.QA_TRACKING_DB !== "1", "Requires an explicitly isolated local database and test server");
  let db: PrismaClient;

  test.beforeAll(() => {
    const url = new URL(process.env.DATABASE_URL || "http://invalid");
    if (!["localhost", "127.0.0.1"].includes(url.hostname)) throw new Error("Refusing to reset a non-local database");
    db = new PrismaClient();
  });
  test.beforeEach(async ({ context }) => {
    await db.incompleteOrder.deleteMany();
    await db.order.deleteMany();
    await db.rateLimitBucket.deleteMany();
    for (const section of ["orders", "failed-orders"]) {
      await db.siteSetting.upsert({ where: { key: `adminSeen:${section}` }, create: { key: `adminSeen:${section}`, value: new Date(0).toISOString() }, update: { value: new Date(0).toISOString() } });
    }
    await context.addCookies([{ name: COOKIE_NAME, value: createSessionToken(), url: "http://localhost:3000" }]);
  });
  test.afterAll(async () => { await db?.$disconnect(); });

  test("updates one draft, rejects old snapshots, and completion cannot be reopened", async ({ context }) => {
    const request = context.request;
    const id = randomUUID();
    const draft = { id, phone: "01712345678", revision: 1, name: "", items: [{ productSlot: "qa-test-product", productName: "QA Test Polo", size: "M", qty: 1 }] };
    expect((await request.post("/api/incomplete-orders", { data: { ...draft, phone: "01712" } })).status()).toBe(400);
    expect((await request.post("/api/incomplete-orders", { data: draft })).ok()).toBeTruthy();
    expect((await request.post("/api/incomplete-orders", { data: { ...draft, revision: 3, name: "Latest name", addr: "Dhaka" } })).ok()).toBeTruthy();
    await request.post("/api/incomplete-orders", { data: { ...draft, revision: 2, name: "Old name" } });
    const list = await (await request.get("/api/admin/failed-orders")).json();
    expect(list.total).toBe(1);
    expect(list.entries[0]).toMatchObject({ id, name: "Latest name", phone: "01712345678", addr: "Dhaka" });
    expect(await (await request.get("/api/admin/notifications")).json()).toEqual({ orders: 0, failedOrders: 1 });
    await request.post("/api/admin/notifications", { data: { section: "failed-orders", seenThrough: list.seenThrough } });
    // A stale acknowledgement cannot move the unread marker backwards.
    await request.post("/api/admin/notifications", { data: { section: "failed-orders", seenThrough: new Date(0).toISOString() } });
    expect((await (await request.get("/api/admin/notifications")).json()).failedOrders).toBe(0);
    const checkout = await request.post("/api/orders", { data: { productSlot: "qa-test-product", productName: "QA Test Polo", size: "M", qty: 1, total: "500", name: "QA Customer", phone: draft.phone, addr: "Test Address, Dhaka", checkoutDraftId: id } });
    expect(checkout.ok()).toBeTruthy();
    await expect.poll(async () => (await db.incompleteOrder.findUniqueOrThrow({ where: { id } })).status).toBe("CONVERTED");
    await request.post("/api/incomplete-orders", { data: { ...draft, revision: 4 } });
    expect((await (await request.get("/api/admin/failed-orders")).json()).total).toBe(0);
    expect((await db.incompleteOrder.findUniqueOrThrow({ where: { id } })).status).toBe("CONVERTED");
    expect(await (await request.get("/api/admin/notifications")).json()).toEqual({ orders: 1, failedOrders: 0 });
    const orders = await (await request.get("/api/admin/orders")).json();
    await request.post("/api/admin/notifications", { data: { section: "orders", seenThrough: orders.seenThrough } });
    expect((await (await request.get("/api/admin/notifications")).json()).orders).toBe(0);
    expect((await request.patch("/api/admin/failed-orders", { data: { id, status: "OPEN", internalNote: "" } })).status()).toBe(409);
  });

  test("landing form captures phone-only details, edits update, and reload keeps one attempt", async ({ page }) => {
    await page.goto("/lp/qa-test-product");
    await page.getByPlaceholder("01XXXXXXXXX").fill("01712345678");
    await expect.poll(() => db.incompleteOrder.count()).toBe(1);
    const phone = page.getByPlaceholder("01XXXXXXXXX");
    await expect(phone).toHaveValue("01712345678");
    const nameInput = page.getByPlaceholder(/নাম/).first();
    await nameInput.fill("QA Follow-up");
    await expect.poll(async () => (await db.incompleteOrder.findFirst())?.name).toBe("QA Follow-up");
    await page.reload();
    await expect(page.getByPlaceholder("01XXXXXXXXX")).toHaveValue("01712345678");
    await expect.poll(() => db.incompleteOrder.count()).toBe(1);
    await page.screenshot({ path: "test-results/tracking-landing.png", fullPage: true });
  });

  test("concurrent captures keep the latest snapshot without duplicates or reopening dismissed leads", async ({ context }) => {
    const id = randomUUID();
    const responses = await Promise.all([1, 5, 2, 4, 3].map((revision) => context.request.post("/api/incomplete-orders", {
      data: { id, revision, phone: "01712345678", name: `Snapshot ${revision}`, items: [{ productSlot: "qa-test-product", productName: "QA Test Polo", qty: 1 }] },
    })));
    expect(responses.every((res) => res.ok())).toBeTruthy();
    expect(await db.incompleteOrder.count()).toBe(1);
    expect((await db.incompleteOrder.findUniqueOrThrow({ where: { id } })).name).toBe("Snapshot 5");
    await context.request.patch("/api/admin/failed-orders", { data: { id, status: "CONTACTED", internalNote: "Called" } });
    const data = { id, revision: 6, phone: "01712345678", name: "Updated after contact", items: [{ productSlot: "qa-test-product", productName: "QA Test Polo", qty: 1 }] };
    await context.request.post("/api/incomplete-orders", { data });
    expect((await db.incompleteOrder.findUniqueOrThrow({ where: { id } })).status).toBe("CONTACTED");
    await context.request.patch("/api/admin/failed-orders", { data: { id, status: "DISMISSED", internalNote: "Not interested" } });
    await context.request.post("/api/incomplete-orders", { data: { ...data, revision: 7 } });
    expect((await db.incompleteOrder.findUniqueOrThrow({ where: { id } })).status).toBe("DISMISSED");
    expect((await (await context.request.get("/api/admin/failed-orders")).json()).total).toBe(0);
  });

  test("cart captures partial details and admin can save a follow-up with unread badges", async ({ page }) => {
    await page.goto("/product/qa-test-product");
    await page.getByRole("button", { name: "M", exact: true }).click();
    await page.getByRole("button", { name: "Buy Now", exact: true }).click();
    await page.getByPlaceholder("01XXXXXXXXX").fill("01712345678");
    await expect.poll(() => db.incompleteOrder.count()).toBe(1);
    await page.getByPlaceholder("আপনার নাম / Your name").fill("QA Follow-up");
    await expect.poll(async () => (await db.incompleteOrder.findFirst())?.name).toBe("QA Follow-up");
    await page.goto("/management");
    const failedNav = page.getByRole("link", { name: /Failed Order Tracking/ });
    await expect(failedNav).toContainText("(1)");
    await failedNav.click();
    await expect(page.getByRole("heading", { name: "Failed Order Tracking" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Failed Order Tracking/ })).not.toContainText("(1)");
    await page.getByRole("button", { name: "QA Follow-up", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Status", { exact: true }).selectOption("CONTACTED");
    await dialog.getByLabel("Internal note").fill("Called, customer will order tomorrow");
    await dialog.getByRole("button", { name: "Save follow-up" }).click();
    await expect(dialog).toHaveCount(0);
    await expect.poll(async () => (await db.incompleteOrder.findFirst())?.status).toBe("CONTACTED");
    await expect(page.getByRole("cell", { name: "Contacted", exact: true })).toBeVisible();
    await page.screenshot({ path: "test-results/tracking-admin.png", fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole("heading", { name: "Failed Order Tracking" })).toBeVisible();
    await page.screenshot({ path: "test-results/tracking-admin-mobile.png", fullPage: true });
  });

  test("a completed cart closes its draft and orders badge clears when opened", async ({ page }) => {
    await page.goto("/product/qa-test-product");
    await page.getByRole("button", { name: "M", exact: true }).click();
    await page.getByRole("button", { name: "Buy Now", exact: true }).click();
    await page.getByPlaceholder("01XXXXXXXXX").fill("01712345678");
    await expect.poll(() => db.incompleteOrder.count()).toBe(1);
    await page.getByPlaceholder("আপনার নাম / Your name").fill("QA Completed");
    await page.getByPlaceholder("House, road, area, district").fill("Test Address, Dhaka");
    await page.getByRole("button", { name: "Confirm order", exact: true }).click();
    await expect(page).toHaveURL(/\/order\/ML-/);
    await expect.poll(async () => (await db.incompleteOrder.findFirst())?.status).toBe("CONVERTED");
    await page.goto("/management");
    const ordersNav = page.getByRole("link", { name: /^Orders/ });
    await expect(ordersNav).toContainText("(1)");
    await ordersNav.click();
    await expect(page.getByRole("heading", { name: "Orders", exact: true })).toBeVisible();
    await expect(page.getByText("QA Completed", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Orders/ })).not.toContainText("(1)");
    await page.getByRole("link", { name: /Failed Order Tracking/ }).click();
    await expect(page.getByText("No incomplete orders found", { exact: true })).toBeVisible();
  });
});
