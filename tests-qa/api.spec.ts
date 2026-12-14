import { test, expect } from "@playwright/test";

test.describe("Orders API validation", () => {
  test("rejects missing required fields", async ({ request }) => {
    const res = await request.post("/api/orders", { data: {} });
    expect(res.status()).toBe(400);
  });

  test("rejects invalid phone number", async ({ request }) => {
    const res = await request.post("/api/orders", {
      data: {
        productSlot: "qa-test-product",
        productName: "QA Test Polo",
        size: "M",
        qty: 1,
        total: "Tk 999",
        name: "QA Tester",
        phone: "123",
        addr: "Somewhere, Dhaka",
      },
    });
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/phone/i);
  });

  test("rejects invalid quantity", async ({ request }) => {
    const res = await request.post("/api/orders", {
      data: {
        productSlot: "qa-test-product",
        productName: "QA Test Polo",
        size: "M",
        qty: 999,
        total: "Tk 999",
        name: "QA Tester",
        phone: "01712345678",
        addr: "Somewhere, Dhaka",
      },
    });
    expect(res.status()).toBe(400);
  });

  test("rejects short/invalid address and name", async ({ request }) => {
    const res = await request.post("/api/orders", {
      data: {
        productSlot: "qa-test-product",
        productName: "QA Test Polo",
        size: "M",
        qty: 1,
        total: "Tk 999",
        name: "Q",
        phone: "01712345678",
        addr: "x",
      },
    });
    expect(res.status()).toBe(400);
  });

  // Runs last in this file (and resets its own bucket after) so it doesn't
  // eat into the shared per-IP order-creation budget other tests rely on.
  test("order create is rate-limited under burst traffic", async ({ request }) => {
    let sawLimit = false;
    for (let i = 0; i < 8; i++) {
      const res = await request.post("/api/orders", {
        data: {
          productSlot: "qa-test-product",
          productName: "QA Test Polo",
          size: "M",
          qty: 1,
          total: "Tk 999",
          name: "QA Burst Tester",
          phone: "01788888888",
          addr: "Burst Address, Dhaka",
        },
      });
      if (res.status() === 429) {
        sawLimit = true;
        break;
      }
    }
    expect(sawLimit, "expected order creation to rate-limit under burst").toBe(true);
  });
});

test.afterAll(async () => {
  // Clear the shared order-creation rate-limit bucket so other test files
  // (which hit the same endpoint from the same local IP) aren't starved by
  // the burst test above.
  const { prisma } = await import("../lib/prisma");
  await prisma.rateLimitBucket.deleteMany({ where: { key: { startsWith: "order:" } } });
});

test.describe("Order lookup / tracking API", () => {
  test("lookup requires both ref and matching phone", async ({ request }) => {
    const missingPhone = await request.get("/api/orders/lookup?ref=ML-10480");
    expect(missingPhone.status()).toBe(400);

    const wrongPhone = await request.get("/api/orders/lookup?ref=ML-10480&phone=01700000000");
    expect(wrongPhone.status()).toBe(404);
  });

  test("track requires a valid phone", async ({ request }) => {
    const res = await request.get("/api/orders/track?phone=123");
    expect(res.status()).toBe(400);
  });

  test("track returns orders array for a valid phone (empty or populated)", async ({ request }) => {
    const res = await request.get("/api/orders/track?phone=01700000000");
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.orders)).toBe(true);
  });
});

test.describe("Search API", () => {
  test("search responds to a query", async ({ request }) => {
    const res = await request.get("/api/search?q=polo");
    expect(res.status()).toBe(200);
  });

  test("search handles empty query without error", async ({ request }) => {
    const res = await request.get("/api/search?q=");
    expect(res.status()).toBeLessThan(500);
  });
});

test.describe("Upload API without auth", () => {
  test("admin upload endpoint is blocked for unauthenticated requests", async ({ request }) => {
    const res = await request.post("/api/admin/upload", { multipart: { file: { name: "x.png", mimeType: "image/png", buffer: Buffer.from([]) } } });
    expect(res.status()).toBe(401);
  });
});
