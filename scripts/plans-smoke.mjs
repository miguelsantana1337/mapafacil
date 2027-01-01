import { chromium, expect } from "@playwright/test";
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL });
const base = "http://localhost:" + (process.env.PORT || 3000);
try {
  for (const width of [1440, 390, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto(base);
    await expect(page.getByRole("link", { name: "Planos" })).toBeVisible();
    expect(
      await page.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.getByRole("link", { name: "Planos" }).click();
    await expect(page.getByText("R$ 59,90", { exact: true })).toBeVisible();
    await expect(page.getByText("R$ 9,90", { exact: true })).toBeVisible();
    await expect(page.getByText(/58,90/)).toBeVisible();
    await expect(page.locator("input[value=ANNUALLY]")).toBeChecked();
    await page.locator("input[value=MONTHLY]").check();
    await expect(page.locator("input[value=MONTHLY]")).toBeChecked();
    expect(
      await page.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(width);
    if (process.env.SCREEN_DIR)
      await page.screenshot({
        path: process.env.SCREEN_DIR + "/" + width + ".png",
        fullPage: true,
      });
    await page.close();
    console.log("Planos OK", width);
  }
} finally {
  await browser.close();
}
