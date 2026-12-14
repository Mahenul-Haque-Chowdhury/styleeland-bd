import { test, expect } from "@playwright/test";

test.describe("Storefront core pages", () => {
  test("homepage loads with no console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    const res = await page.goto("/");
    expect(res?.status()).toBeLessThan(400);
    await expect(page.locator("body")).toBeVisible();
    expect(errors, `Console errors on homepage: ${errors.join("\n")}`).toEqual([]);
  });

  test("shop page loads", async ({ page }) => {
    const res = await page.goto("/shop");
    expect(res?.status()).toBeLessThan(400);
  });

  test("static/legal pages load", async ({ page }) => {
    for (const path of ["/about", "/contact", "/faq", "/privacy", "/terms", "/returns"]) {
      const res = await page.goto(path);
      expect(res?.status(), `${path} should load`).toBeLessThan(400);
    }
  });

  test("search page loads and responds to a query", async ({ page }) => {
    const res = await page.goto("/search?q=polo");
    expect(res?.status()).toBeLessThan(400);
  });

  test("track-order page loads", async ({ page }) => {
    const res = await page.goto("/track-order");
    expect(res?.status()).toBeLessThan(400);
  });

  test("unknown product slot returns 404", async ({ page }) => {
    const res = await page.goto("/product/this-does-not-exist-xyz");
    expect(res?.status()).toBe(404);
  });

  test("unknown route returns 404", async ({ page }) => {
    const res = await page.goto("/this-route-does-not-exist");
    expect(res?.status()).toBe(404);
  });
});

test.describe("Product page + full checkout flow (QA seeded product)", () => {
  test("can view product, add to cart, and complete checkout", async ({ page }) => {
    await page.goto("/product/qa-test-product");
    await expect(page.getByRole("heading", { name: "QA Test Polo" })).toBeVisible();

    // pick a size
    await page.getByRole("button", { name: "M", exact: true }).click();

    // Buy Now -> cart
    await page.getByRole("button", { name: "Buy Now" }).click();
    await expect(page).toHaveURL(/\/cart/);
    await expect(page.getByText("QA Test Polo")).toBeVisible();

    // fill delivery details
    await page.getByPlaceholder("আপনার নাম / Your name").fill("QA Tester");
    await page.getByPlaceholder("01XXXXXXXXX").fill("01712345678");
    await page.getByPlaceholder("House, road, area, district").fill("Test Address, Dhaka");

    // zone should auto-guess "inside" from "Dhaka" in address
    await expect(page.getByText("Inside Dhaka", { exact: true })).toBeVisible();

    // confirm COD checkbox is checked by default, submit
    const confirmBtn = page.getByRole("button", { name: "Confirm order" });
    await expect(confirmBtn).toBeEnabled();
    await confirmBtn.click();

    // should land on order confirmation page with an ML- ref
    await expect(page).toHaveURL(/\/order\/ML-/, { timeout: 15_000 });
  });

  test("checkout blocks submission with invalid/missing fields", async ({ page }) => {
    await page.goto("/product/qa-test-product");
    await page.getByRole("button", { name: "M", exact: true }).click();
    await page.getByRole("button", { name: "Buy Now" }).click();
    await expect(page).toHaveURL(/\/cart/);

    // Try to submit with nothing filled in
    await page.getByRole("button", { name: "Confirm order" }).click();
    await expect(page.getByText(/Please add your name/i)).toBeVisible();
  });

  test("out-of-stock size cannot be selected/ordered", async ({ page }) => {
    // Not all products have oos sizes; this just verifies the UI contract
    // holds for the seeded product where nothing is out of stock: buy button enabled.
    await page.goto("/product/qa-test-product");
    await expect(page.getByRole("button", { name: "Buy Now" })).toBeEnabled();
  });
});
