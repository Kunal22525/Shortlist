import { chromium } from "playwright";
import { fixture } from "./fixture.js";
import { sample } from "../server/sample.js";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

await fixture(async (url, jobs) => {
  await jobs.insertMany(sample());
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
  });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    const button = (name) => page.getByRole("button", { name });
    const row = page.locator(".item").filter({ hasText: "Orbit" });
    await page.goto(url);
    await page.locator(".item").first().waitFor();
    await mkdir("docs", { recursive: true });
    for (const width of [1360, 390]) {
      await page.setViewportSize({ width, height: 900 });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await page.screenshot({
        path: "docs/view-" + width + ".png",
        fullPage: true,
      });
    }
    const sort = page.getByLabel("Sort by");
    await sort.selectOption("Company");
    await page.locator(".item").first().getByText("Airbnb").waitFor();
    await sort.selectOption("Follow-up");
    await page.locator(".item").first().getByText("Spotify").waitFor();
    await button("Add application").click();
    await page.locator("[name=company]").fill("Orbit");
    await page.locator("[name=role]").fill("  ");
    await button("Save application").click();
    await page.getByRole("alert").waitFor();
    await page.locator("[name=role]").fill("Product Manager");
    await button("Save application").click();
    await row.click();
    await page.locator("[name=stage]").selectOption("Offer");
    await page.locator("[name=role]").press("Enter");
    await row.getByText("Offer").waitFor();
    await page.reload();
    await button(/^Offer/).click();
    await page.getByRole("searchbox").fill("orbit");
    await row.waitFor();
    assert.equal(await page.locator(".item").count(), 1);
    await row.click();
    page.once("dialog", (dialog) => dialog.accept());
    await button("Delete").click();
    await page.getByText(/No matches/).waitFor();
    await page.reload();
    await page.locator(".item").first().waitFor();
    assert.equal(await row.count(), 0);
    console.log("Browser workflow passed");
  } finally {
    await browser.close();
  }
});
