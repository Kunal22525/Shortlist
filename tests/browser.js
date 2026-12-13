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
    await page.evaluate(() => document.fonts.ready);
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
    await page.setViewportSize({ width: 1360, height: 900 });
    await page
      .locator(".item")
      .filter({ hasText: "Figma" })
      .dragTo(page.locator("section.Applied"));
    await page.locator(".Applied .item").filter({ hasText: "Figma" }).waitFor();

    const figma = page.locator(".item").filter({ hasText: "Figma" });
    const figmaActions = figma.getByRole("button", {
      name: "Actions for Figma",
    });
    await figmaActions.click();
    await figma.getByRole("menu", { name: "Actions for Figma" }).waitFor();
    await figma.getByRole("menuitem", { name: "Edit application" }).focus();
    await figma.getByRole("menu").press("ArrowDown");
    assert.equal(
      await page.evaluate(() => document.activeElement?.textContent?.trim()),
      "Saved",
    );
    await page.keyboard.press("Escape");
    await figmaActions.waitFor();
    assert.equal(
      await figmaActions.evaluate(
        (button) => button === document.activeElement,
      ),
      true,
    );

    await figmaActions.click();
    await page.getByRole("heading", { level: 1 }).click();
    await figma.getByRole("menu").waitFor({ state: "hidden" });

    await figmaActions.click();
    await figma.getByRole("menuitem", { name: "Interview" }).click();
    await page
      .locator(".Interview .item")
      .filter({ hasText: "Figma" })
      .waitFor();

    await page.waitForSelector(".Interview .more:focus");
    await button(/Follow-ups/).click();
    assert.ok(
      await page
        .locator(".agenda .row button")
        .evaluateAll((nodes) =>
          nodes.every(
            (n) => n.scrollWidth <= n.clientWidth && n.clientHeight < 46,
          ),
        ),
    );
    await page.screenshot({ path: "docs/agenda.png", fullPage: true });
    await button("Tomorrow").first().click();
    await page.getByText("Overdue · 1").waitFor({ state: "hidden" });
    await button("Done").first().click();
    await page
      .locator(".agenda")
      .filter({ hasText: "Stripe" })
      .waitFor({ state: "hidden" });

    await button("Pipeline").click();
    const archiveFigma = page.locator(".item").filter({ hasText: "Figma" });
    await archiveFigma
      .getByRole("button", { name: "Actions for Figma" })
      .click();
    await archiveFigma
      .getByRole("menuitem", { name: "Archive application" })
      .click();
    await archiveFigma.waitFor({ state: "hidden" });

    await page.waitForSelector(".more:focus");
    await button("Archive").click();
    await figmaActions.click();
    await figma.getByRole("menuitem", { name: "Applied" }).press("Enter");
    await figma.waitFor({ state: "hidden" });
    await page.getByText("Dropbox").waitFor();
    const file = page.waitForEvent("download");
    await button("Export CSV").click();
    assert.ok((await file).suggestedFilename().endsWith(".csv"));
    await button("Pipeline").click();
    await button("List").click();
    await page.setViewportSize({ width: 390, height: 900 });
    await figmaActions.click();
    await figma.getByRole("menuitem", { name: "Interview" }).click();
    await figma.locator(".status.Interview").waitFor();
    await page.reload();
    await figma.locator(".status.Interview").waitFor();
    const mobileAirbnb = page.locator(".item").filter({ hasText: "Airbnb" });
    await mobileAirbnb
      .getByRole("button", { name: "Actions for Airbnb" })
      .click();
    await mobileAirbnb
      .getByRole("menu", { name: "Actions for Airbnb" })
      .waitFor();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.keyboard.press("Escape");
    const sort = page.getByLabel("Sort by");
    await sort.selectOption("Company");
    await page.locator(".item").first().getByText("Airbnb").waitFor();
    await sort.selectOption("Follow-up");
    await page.locator(".item").first().getByText("Linear").waitFor();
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
    await page.getByLabel("Stage filter").selectOption("Offer");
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
