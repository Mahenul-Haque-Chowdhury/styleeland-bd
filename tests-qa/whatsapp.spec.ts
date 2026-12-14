import { test, expect } from "@playwright/test";

const productSlot = process.env.QA_WHATSAPP_PRODUCT_SLOT || "qa-test-product";

for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
  test(`product WhatsApp order opens with and without a size (${viewport.width}px)`, async ({ page, context }) => {
    await page.setViewportSize(viewport);
    // Check the external navigation without contacting WhatsApp or sending a message.
    await context.route("https://wa.me/**", (route) => route.fulfill({ body: "WhatsApp destination" }));
    await page.goto(`/product/${productSlot}`);
    const productName = (await page.locator("h1").textContent())!.trim();
    const sizeButtons = page.locator("button[aria-pressed]");
    await expect(sizeButtons.first()).toBeVisible();
    await expect(page.locator('button[aria-pressed="true"]')).toHaveCount(0);
    const orderLink = page.getByText("WhatsApp-এ অর্ডার করুন", { exact: true });

    async function openOrder() {
      const popupPromise = page.waitForEvent("popup");
      await orderLink.click();
      const popup = await popupPromise;
      await popup.waitForURL("https://wa.me/**");
      const url = new URL(popup.url());
      expect(url.pathname).toMatch(/^\/\d+$/);
      const message = url.searchParams.get("text")!;
      expect(message).toContain(`পণ্য: ${productName}`);
      expect(message).toContain(`লিংক: ${page.url()}`);
      await popup.close();
      return message;
    }

    expect(await openOrder()).toContain("সাইজ: আলোচনা করে ঠিক করব");
    // Cart checkout still requires an explicit size.
    await page.getByRole("button", { name: "Buy Now", exact: true }).click();
    await expect(page).toHaveURL(`/product/${productSlot}`);
    const firstSize = page.locator("button[aria-pressed]:enabled").first();
    const size = (await firstSize.textContent())!.trim();
    await firstSize.click();
    await page.getByRole("button", { name: "Increase quantity" }).click();
    const message = await openOrder();
    expect(message).toContain(`সাইজ: ${size}`);
    expect(message).toContain("পরিমাণ: 2");
  });
}
