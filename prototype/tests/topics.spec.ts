import { expect, test } from "@playwright/test";

test("Kennis opens a full-screen mobile reader and restores focus and scroll", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 480 });
  await page.goto("/kennis");
  const grid = page.getByRole("list");
  await expect(grid.getByRole("link")).toHaveCount(6);
  await expect(page.getByRole("heading", { name: "Zelf aan de slag" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Aanbevolen apps" })).toHaveCount(0);
  const opener = grid.getByRole("link", { name: "Hoe technologie je aandacht vasthoudt" });
  await opener.scrollIntoViewIfNeeded();
  await opener.evaluate((link) => link.focus({ preventScroll: true }));
  const content = page.getByRole("main");
  const startingScroll = await content.evaluate((element) => element.scrollTop);
  expect(startingScroll).toBeGreaterThan(0);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/onderwerp=technologie-en-aandacht$/);
  const reader = page.getByRole("dialog", { name: "Hoe technologie je aandacht vasthoudt" });
  await expect(reader).toBeVisible();
  expect(await reader.boundingBox()).toEqual({ x: 0, y: 0, width: 390, height: 480 });
  await expect(page.getByRole("navigation", { name: "Hoofdnavigatie" })).toHaveCount(0);
  await expect(reader.getByText("Voorbeeldartikel")).toBeVisible();
  await expect(reader.getByRole("link", { name: "Bezoek de Fitphone-website" })).toHaveAttribute("href", "https://fitphone.nl/");
  await page.screenshot({ path: testInfo.outputPath("kennis-reader-390.png") });
  await reader.getByRole("button", { name: "Terug naar Kennis" }).click();
  await expect(page).toHaveURL(/\/kennis$/);
  await expect(opener).toBeFocused();
  await expect.poll(() => content.evaluate((element, y) => Math.abs(element.scrollTop - y), startingScroll)).toBeLessThanOrEqual(1);
});

test("the desktop reader is modal and supports Escape, browser Back and direct links", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/kennis");
  const sleep = page.getByRole("link", { name: "Slaap", exact: true });
  await sleep.focus();
  await page.keyboard.press("Enter");
  const reader = page.getByRole("dialog", { name: "Slaap" });
  await expect(reader.getByRole("button", { name: "Terug naar Kennis" })).toBeFocused();
  const bounds = (await reader.boundingBox())!;
  expect(bounds.width).toBeLessThan(800);
  expect(bounds.x).toBeCloseTo((1280 - bounds.width) / 2, 0);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).toBe("hidden");
  await page.screenshot({ path: testInfo.outputPath("kennis-reader-desktop.png") });
  await page.keyboard.press("Escape");
  await expect(reader).toBeHidden();
  await expect(sleep).toBeFocused();
  await sleep.click();
  await page.goBack();
  await expect(reader).toBeHidden();
  await expect(sleep).toBeFocused();
  await page.goForward();
  await expect(reader).toBeVisible();

  await page.goto("/kennis?bron=overzicht&onderwerp=aanbevolen-apps#bronnen");
  await expect(page.getByRole("dialog", { name: "Aanbevolen apps" })).toBeVisible();
  await page.getByRole("button", { name: "Terug naar Kennis" }).click();
  await expect(page).toHaveURL(/\/kennis\?bron=overzicht#bronnen$/);
  await expect(sleep).toBeVisible();
});
