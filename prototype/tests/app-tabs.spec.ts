import { expect, test } from "@playwright/test";
import { STORAGE_KEY } from "../src/lib/storage";
import type { Measurement } from "../src/lib/types";

test("Home directs new users to Stappen and its optional guide", async ({ page }, testInfo) => {
  await page.goto("/home");
  const nav = page.getByRole("navigation", { name: "Hoofdnavigatie" });
  await expect(nav.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { name: "Nog geen activiteit" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("home-390.png") });

  await page.getByRole("link", { name: "Naar Stappen" }).click();
  await expect(nav.getByRole("link", { name: "Stappen" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { name: "Nieuw bij Fitphone?" })).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(4);
  await page.screenshot({ path: testInfo.outputPath("stappen-390.png") });

  await page.getByRole("link", { name: "Help mij op weg" }).click();
  await expect(page.getByRole("heading", { name: "Hoe werkt het?" })).toBeVisible();
  await page.getByRole("link", { name: "Terug naar stappen" }).click();
  await page.getByRole("link", { name: /^Check / }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Check", exact: true })).toBeVisible();
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  await page.getByRole("link", { name: "Terug naar stappen" }).click();

  await page.setViewportSize({ width: 320, height: 568 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expect(nav).toBeInViewport();
  await page.getByRole("link", { name: /^Change / }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Change", exact: true })).toBeVisible();
});

test("uses confirmed measurements for Home and hides the Stappen introduction", async ({ page }) => {
  const measurement: Measurement = {
    date: "2026-01-15",
    platform: "ios",
    source: "manual",
    screenTimeMinutes: 135,
    pickups: null,
    pickupMetric: null,
    apps: [],
  };
  await page.goto("/home");
  await page.evaluate(({ key, measurement }) => {
    localStorage.setItem(key, JSON.stringify({ version: 1, measurements: [measurement] }));
  }, { key: STORAGE_KEY, measurement });
  await page.reload();

  await expect(page.getByRole("heading", { name: "Laatste meting" })).toBeVisible();
  await expect(page.getByText("2 u 15 min schermtijd")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Nog geen activiteit" })).toHaveCount(0);
  await page.getByRole("link", { name: "Stappen", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Nieuw bij Fitphone?" })).toHaveCount(0);
  await expect(page.getByRole("listitem")).toHaveCount(4);
});

test("Gegevens invullen saves the entered date and values to Check", async ({ page }, testInfo) => {
  await page.goto("/stappen");
  await page.getByRole("link", { name: /^Check / }).click();
  await page.getByRole("link", { name: "Gegevens invullen" }).click();
  await page.getByRole("button", { name: "Opslaan", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Vul ten minste één meting in");
  await page.getByLabel("Datum", { exact: true }).fill("2026-01-14");
  await page.getByLabel("Uren", { exact: true }).fill("4");
  await page.getByLabel("Minuten", { exact: true }).fill("32");
  await page.getByLabel("Aantal", { exact: true }).fill("0");
  await page.getByRole("button", { name: "App toevoegen" }).click();
  await page.getByLabel("Naam app").fill("Voorbeeldapp");
  const app = page.locator(".entry-app");
  await app.getByLabel("Minuten", { exact: true }).fill("24");
  await page.screenshot({ path: testInfo.outputPath("gegevens-invullen-390.png"), fullPage: true });
  await page.getByRole("button", { name: "Opslaan", exact: true }).click();
  await expect(page).toHaveURL(/\/check\?.*datum=2026-01-14/);
  await expect(page.getByLabel("Meetdatum")).toHaveValue("2026-01-14/ios");
  await expect(page.getByText("4 u 32 min", { exact: true })).toBeVisible();
  await expect(page.getByText("0", { exact: true })).toBeVisible();
  await expect(page.getByText("Voorbeeldapp")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("check-390.png") });
  await page.getByRole("button", { name: "Week", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Je schermtijd per dag" })).toBeVisible();
  await expect(page.getByText("Geen meting", { exact: true })).toHaveCount(6);
  await page.getByRole("link", { name: "Terug naar stappen" }).click();
  await expect(page.getByRole("heading", { name: "Nieuw bij Fitphone?" })).toHaveCount(0);
});

test("Dagboek, Kennis and Instellingen use the shared app navigation", async ({ page }, testInfo) => {
  await page.goto("/home");
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "/fitphone-logo.png");
  const nav = page.getByRole("navigation", { name: "Hoofdnavigatie" });
  await expect(nav.getByRole("link")).toHaveCount(4);
  await nav.getByRole("link", { name: "Dagboek" }).click();
  const mood = page.getByRole("group", { name: "Hoe voel je je?" }).getByRole("radio", { name: "4 van 5" });
  await mood.check();
  await page.getByRole("button", { name: "Opslaan", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Je dagboek is opgeslagen");
  await page.reload();
  await expect(mood).toBeChecked();
  await page.screenshot({ path: testInfo.outputPath("dagboek-390.png") });
  await nav.getByRole("link", { name: "Stappen" }).click();
  await expect(page.getByRole("heading", { name: "Nieuw bij Fitphone?" })).toHaveCount(0);
  await nav.getByRole("link", { name: "Kennis" }).click();
  await page.screenshot({ path: testInfo.outputPath("kennis-390.png") });
  await page.getByRole("link", { name: "Slaap", exact: true }).click();
  const reader = page.getByRole("dialog", { name: "Slaap" });
  await expect(reader).toBeVisible();
  await page.setViewportSize({ width: 320, height: 568 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await reader.getByRole("button", { name: "Terug naar Kennis" }).click();
  await page.getByRole("link", { name: "Instellingen" }).click();
  await page.getByText("Privacy", { exact: true }).click();
  await expect(page.getByText("Je naam, metingen en andere Fitphone-gegevens worden lokaal in deze browser opgeslagen.")).toBeVisible();
});

test("saves chosen goals, a challenge and a reflection", async ({ page }) => {
  await page.goto("/choose");
  await page.getByRole("checkbox", { name: "Studie" }).check();
  await page.getByRole("button", { name: "Doelen opslaan (1)", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Je doelen zijn opgeslagen");
  await page.goto("/challenge");
  await page.getByRole("link", { name: "Doorbreek de gewoonte" }).click();
  await page.getByRole("button", { name: "Start challenge" }).click();
  await expect(page.getByText("Challenge loopt")).toBeVisible();
  await page.goto("/change");
  await expect(page.getByText("Leg je telefoon uit het zicht")).toBeVisible();
  await page.getByLabel("Wat heb je geleerd?").fill("Een vaste plek helpt me.");
  await page.getByRole("button", { name: "Reflectie opslaan" }).click();
  await expect(page.getByRole("status")).toContainText("Je reflectie is opgeslagen");
  await page.reload();
  await expect(page.getByLabel("Wat heb je geleerd?")).toHaveValue("Een vaste plek helpt me.");
});
