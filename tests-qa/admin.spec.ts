import { test, expect } from "@playwright/test";

test.describe("Admin access control", () => {
  test("management dashboard redirects to login when unauthenticated", async ({ page }) => {
    await page.goto("/management");
    await expect(page).toHaveURL(/\/management\/login/);
  });

  test("management sub-pages redirect to login when unauthenticated", async ({ page }) => {
    for (const path of ["/management/orders", "/management/failed-orders", "/management/products", "/management/categories", "/management/groups", "/management/customers", "/management/frontend"]) {
      await page.goto(path);
      await expect(page, `${path} should redirect to login`).toHaveURL(/\/management\/login/);
    }
  });

  test("admin API rejects unauthenticated requests", async ({ request }) => {
    const endpoints = [
      "/api/admin/products",
      "/api/admin/orders",
      "/api/admin/failed-orders",
      "/api/admin/notifications",
      "/api/admin/categories",
      "/api/admin/groups",
      "/api/admin/hero",
      "/api/admin/settings",
      "/api/admin/customers",
    ];
    for (const url of endpoints) {
      const res = await request.get(url);
      expect(res.status(), `${url} should be 401 without auth`).toBe(401);
    }
  });

  test("admin login page loads and rejects wrong password", async ({ page }) => {
    await page.goto("/management/login");
    await page.getByLabel("Password").fill("definitely-wrong-password");
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page.getByText(/incorrect password/i)).toBeVisible();
    // should NOT navigate away from login
    await expect(page).toHaveURL(/\/management\/login/);
  });

  test("admin login rate limit trips after repeated failures", async ({ request }) => {
    let last429 = false;
    for (let i = 0; i < 12; i++) {
      const res = await request.post("/api/admin/login", { data: { password: "wrong-" + i } });
      if (res.status() === 429) {
        last429 = true;
        break;
      }
    }
    expect(last429, "expected admin login to eventually rate-limit (429)").toBe(true);
  });
});
