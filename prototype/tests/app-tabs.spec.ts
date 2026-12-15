import { expect, test } from "@playwright/test";
import { dayHabits } from "../src/lib/day-habits";
import { STORAGE_KEY } from "../src/lib/storage";
import type { Measurement } from "../src/lib/types";
import { WELLBEING_KEY } from "../src/lib/wellbeing";

test("tab navigation updates the active screen and browser history in the same document", async ({ page }) => {
  await page.goto("/home");
  const nav = page.getByRole("navigation", { name: "Hoofdnavigatie" });
  const header = await page.getByRole("banner").elementHandle();
  const tabBar = await nav.elementHandle();
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) requests.push(request.url());
  });

  await nav.getByRole("link", { name: "Dagboek" }).click();
  await expect(page).toHaveURL(/\/dagboek$/);
  await expect(nav.getByRole("link", { name: "Dagboek" })).toHaveAttribute("aria-current", "page");
  await expect(page).toHaveTitle("Dagboek · Fitphone");
  await nav.getByRole("link", { name: "Kennis" }).click();
  await expect(page.getByRole("heading", { name: "Kennis", exact: true })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Kennis" })).toHaveAttribute("aria-current", "page");

  await page.goBack();
  await expect(page.getByRole("heading", { name: "Hoe was jouw dag?" })).toBeVisible();
  await page.goForward();
  await expect(page).toHaveTitle("Kennis · Fitphone");
  expect(requests).toEqual([]);
  expect(await header.evaluate((element) => element === document.querySelector(".fitphone-header"))).toBe(true);
  expect(await tabBar.evaluate((element) => element === document.querySelector(".fitphone-tabs"))).toBe(true);
});

test("the theme follows the system and can be changed in Settings", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/welkom");
  const root = page.locator("html");
  const toggle = page.getByRole("button", { name: "Donkere modus" });
  await expect(root).toHaveCSS("color-scheme", "dark");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(toggle.locator(".lucide-sun")).toBeVisible();

  await page.emulateMedia({ colorScheme: "light" });
  await expect(root).toHaveCSS("color-scheme", "light");
  await expect(toggle.locator(".lucide-moon")).toBeVisible();
  await toggle.focus();
  await page.keyboard.press("Space");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");

  await page.goto("/home");
  await expect(root).toHaveCSS("color-scheme", "dark");
  await expect(toggle).toHaveCount(0);
  await page.getByRole("link", { name: "Kennis", exact: true }).click();
  await page.getByRole("link", { name: "Slaap", exact: true }).click();
  const reader = page.getByRole("dialog", { name: "Slaap" });
  await expect(reader).toHaveCSS("color-scheme", "dark");
  await reader.getByRole("button", { name: "Terug naar Kennis" }).click();

  await page.emulateMedia({ colorScheme: "dark" });
  await page.getByRole("link", { name: "Instellingen" }).click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.click();
  await page.reload();
  await expect(root).toHaveCSS("color-scheme", "light");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("link", { name: "Terug naar Home" }).click();
  await expect(root).toHaveCSS("color-scheme", "light");
});

test("the theme toggle stays at the right edge on a scrolling screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/choose");
  const header = page.getByRole("banner");
  const brand = header.getByRole("link", { name: "Fitphone" });
  const toggle = header.getByRole("button", { name: "Donkere modus" });
  await expect(toggle).toBeInViewport();
  const headerBounds = await header.boundingBox();
  const brandBounds = await brand.boundingBox();
  const toggleBounds = await toggle.boundingBox();
  const padding = await header.evaluate((element) => {
    const style = getComputedStyle(element);
    return { left: parseFloat(style.paddingLeft), right: parseFloat(style.paddingRight) };
  });
  expect(brandBounds!.x).toBeCloseTo(headerBounds!.x + padding.left);
  expect(toggleBounds!.x + toggleBounds!.width).toBeCloseTo(headerBounds!.x + headerBounds!.width - padding.right);

  const content = page.getByRole("main");
  await content.evaluate((element) => element.scrollTo(0, 250));
  await expect.poll(() => content.evaluate((element) => element.scrollTop)).toBeGreaterThan(200);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await expect(toggle).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("the app frame keeps the same bounds across tabs and Check", async ({ page }) => {
  for (const viewport of [{ width: 390, height: 480 }, { width: 1280, height: 900 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/home");
    const shell = page.locator(".fitphone-shell");
    const bounds = await shell.boundingBox();
    const nav = page.getByRole("navigation", { name: "Hoofdnavigatie" });
    for (const tab of ["Dagboek", "Kennis", "Stappen"]) {
      await nav.getByRole("link", { name: tab }).click();
      await expect(nav.getByRole("link", { name: tab })).toHaveAttribute("aria-current", "page");
      expect(await shell.boundingBox()).toEqual(bounds);
      await expect(nav).toBeInViewport({ ratio: 1 });
    }
    await page.getByRole("link", { name: /^Check / }).click();
    await page.getByRole("link", { name: "Gegevens invullen" }).click();
    await expect(page.getByRole("heading", { name: "Jouw schermgebruik" })).toBeVisible();
    expect(await shell.boundingBox()).toEqual(bounds);
    const content = page.getByRole("main");
    await content.getByRole("button", { name: "Verder naar gewoontes" }).scrollIntoViewIfNeeded();
    expect(await content.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expect(page.getByRole("banner")).toBeInViewport({ ratio: 1 });
  }
});

test("Home leads with the clock and the Stappen tab still offers its guide", async ({ page }, testInfo) => {
  await page.goto("/home");
  const nav = page.getByRole("navigation", { name: "Hoofdnavigatie" });
  await expect(nav.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { name: "Jouw 24 uur" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Naar Stappen" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Vul je dagboek in" })).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath("home-390.png") });

  await nav.getByRole("link", { name: "Stappen" }).click();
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
  await expect(page.getByRole("heading", { name: "Change", exact: true })).toBeVisible();
  await page.getByLabel("Wat heb je geleerd?").fill("Een vaste plek helpt me.");
  await page.getByRole("button", { name: "Reflectie opslaan" }).click();
  await expect(page.getByRole("status")).toContainText("Je reflectie is opgeslagen");
  await page.reload();
  await expect(page.getByLabel("Wat heb je geleerd?")).toHaveValue("Een vaste plek helpt me.");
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
  await page.getByRole("link", { name: "Stappen", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Nieuw bij Fitphone?" })).toHaveCount(0);
  await expect(page.getByRole("listitem")).toHaveCount(4);
});

test("Check groups its questions, reuses the clock and saves a completed daily measurement", async ({ page }, testInfo) => {
  await page.goto("/stappen");
  const timeOrigin = await page.evaluate(() => performance.timeOrigin);
  await page.getByRole("link", { name: /^Check / }).click();
  const graph = page.getByRole("region", { name: "Gebruik over tijd" });
  await expect(graph).toContainText("Geen gegevens voor deze meting in deze maand.");
  await expect(page.getByRole("heading", { name: "Jouw voortgang" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /^24 uur challenge/ })).toHaveCount(0);
  await page.getByRole("link", { name: "Gegevens invullen" }).click();
  const sections = page.getByRole("list", { name: "Onderdelen van Check" });
  await expect(sections.locator('[aria-current="step"]')).toHaveText("Gedrag");
  await page.getByRole("button", { name: "Verder naar gewoontes" }).click();
  await expect(page.getByRole("alert")).toContainText("Vul ten minste één meting in");
  await page.getByLabel("Datum", { exact: true }).fill("2026-01-14");
  await page.getByLabel("Uren", { exact: true }).fill("4");
  await page.getByLabel("Minuten", { exact: true }).fill("32");
  await page.getByLabel("Meldingen", { exact: true }).fill("32");
  await page.getByLabel("Pick-ups", { exact: true }).fill("0");
  await page.getByRole("button", { name: "WhatsApp", exact: true }).click();
  await page.getByLabel("Zoek een app").fill("Voorbeeldapp");
  await page.getByLabel("Zoek een app").press("Enter");
  await expect(page.getByRole("button", { name: "Verwijder Voorbeeldapp", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Verwijder WhatsApp" }).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: testInfo.outputPath("gegevens-invullen-390.png"), fullPage: true });
  await page.getByRole("button", { name: "Verder naar gewoontes" }).click();
  await expect(sections.locator('[aria-current="step"]')).toHaveText("Gewoontes");
  await expect(page.getByRole("button", { name: "Verder naar reflectie" })).toBeDisabled();
  await page.getByRole("link", { name: /^24 uur challenge/ }).click();
  await page.getByRole("button", { name: "Aan de slag!" }).click();
  for (let index = 0; index < 8; index++) {
    await page.getByRole("button", { name: index % 2 ? "Ja" : "Nee", exact: true }).click();
    await page.getByRole("button", { name: index === 7 ? "Bekijk mijn dag" : "Volgende", exact: true }).click();
  }
  await expect(page.locator("svg.day-clock")).toBeVisible();
  await page.getByRole("link", { name: "Verder naar reflectie" }).click();
  await expect(sections.locator('[aria-current="step"]')).toHaveText("Reflectie");
  const sliders = page.getByRole("slider");
  await expect(sliders).toHaveCount(3);
  for (const slider of await sliders.all()) await expect(slider).toHaveAttribute("aria-valuetext", "Nog niet beantwoord");
  await page.getByRole("button", { name: "Check afronden" }).click();
  await expect(page.getByRole("alert")).toContainText("Beantwoord alle drie");
  await sliders.nth(0).press("Home");
  await sliders.nth(1).press("End");
  await sliders.nth(2).click();
  await expect(sliders.nth(2)).toHaveAttribute("aria-valuetext", "5 van 10");
  await page.getByRole("link", { name: "Terug naar gewoontes" }).click();
  await page.getByRole("link", { name: "Terug naar gedrag" }).click();
  await expect(page.getByLabel("Meldingen", { exact: true })).toHaveValue("32");
  await expect(page.getByRole("button", { name: "Verwijder Voorbeeldapp" })).toBeVisible();
  await page.getByRole("button", { name: "Verder naar gewoontes" }).click();
  await page.getByRole("link", { name: "Verder naar reflectie" }).click();
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(timeOrigin);
  await page.reload();
  await expect(sliders.nth(0)).toHaveValue("0");
  await expect(sliders.nth(1)).toHaveValue("10");
  await expect(sliders.nth(2)).toHaveValue("5");
  const resumedOrigin = await page.evaluate(() => performance.timeOrigin);
  await page.getByRole("button", { name: "Check afronden" }).click();
  await expect(page).toHaveURL(/\/check\?.*datum=2026-01-14/);
  await expect(page.getByRole("status")).toContainText("Je Check is afgerond");
  await expect(page.getByRole("combobox", { name: "Meetdatum" })).toHaveValue("2026-01-14/ios");
  await expect(page.getByRole("table").getByRole("button", { name: /14 januari 2026, meting opgeslagen/, pressed: true })).toBeVisible();
  await expect(graph).toContainText("4 u 32 min");
  await graph.getByRole("button", { name: "Pick-ups" }).click();
  await expect(graph.getByText("0", { exact: true })).toBeVisible();
  await graph.getByRole("button", { name: "Meldingen" }).click();
  await expect(graph.getByText("32", { exact: true })).toBeVisible();
  await expect(page.getByText("Voorbeeldapp")).toBeVisible();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).measurements, STORAGE_KEY);
  expect(saved).toMatchObject([{ pickups: 0, notifications: 32, topApps: ["Voorbeeldapp"], reflection: { satisfaction: 0, relationship: 10, impact: 5 } }]);
  await page.screenshot({ path: testInfo.outputPath("check-390.png") });
  await page.getByRole("link", { name: "Gegevens invullen" }).click();
  await expect(page.getByRole("button", { name: "Verwijder Voorbeeldapp" })).toBeVisible();
  await expect(page.getByLabel("Uren", { exact: true })).toHaveValue("");
  await page.getByRole("link", { name: "Terug naar Check" }).click();
  await page.getByRole("link", { name: "Terug naar stappen" }).click();
  await expect(page.getByRole("heading", { name: "Nieuw bij Fitphone?" })).toHaveCount(0);
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(resumedOrigin);
});

test.describe("Check on a small touch screen", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 740 }, colorScheme: "dark" });

  test("weekly averages coexist with a legacy day, and sliders accept touch", async ({ page }, testInfo) => {
    await page.goto("/check");
    await page.evaluate(({ storageKey, wellbeingKey, answers }) => {
      localStorage.setItem(storageKey, JSON.stringify({ version: 1, measurements: [{
        date: "2026-01-15", platform: "android", source: "screenshot", screenTimeMinutes: 45,
        pickups: 42, pickupMetric: "unlocks", apps: [{ name: "Spotify", durationMinutes: 23 }],
      }] }));
      localStorage.setItem(wellbeingKey, JSON.stringify({
        dayHabits: { assessment: { answers, position: "sleeping", startedAt: 1, updatedAt: 2, completedAt: 2 } },
      }));
    }, { storageKey: STORAGE_KEY, wellbeingKey: WELLBEING_KEY, answers: Object.fromEntries(dayHabits.map(({ id }) => [id, true])) });
    await page.reload();
    await expect(page.getByText("0 u 23 min")).toBeVisible();
    await page.getByRole("link", { name: "Gegevens invullen" }).tap();
    await expect(page.getByLabel("Toestel")).toHaveValue("android");
    await page.getByRole("button", { name: "Week", exact: true }).tap();
    await page.getByLabel("Laatste dag van de week").fill("2026-01-15");
    await page.getByText("Waar vind ik deze gegevens?").tap();
    await expect(page.getByText(/Open op Android Instellingen/)).toBeVisible();
    await page.getByLabel("Uren", { exact: true }).fill("2");
    await page.getByLabel("Meldingen per dag").fill("12,5");
    await page.getByLabel("Ontgrendelingen per dag").fill("8.25");
    for (const app of ["WhatsApp", "Instagram", "TikTok", "YouTube"]) {
      await page.getByRole("button", { name: app, exact: true }).tap();
    }
    await expect(page.getByRole("list", { name: "Gekozen apps" }).getByRole("listitem")).toHaveCount(5);
    await expect(page.getByRole("button", { name: "Snapchat", exact: true })).toBeDisabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: testInfo.outputPath("check-week-dark-320.png"), fullPage: true });
    await page.getByRole("button", { name: "Verder naar gewoontes" }).tap();
    await page.getByRole("link", { name: "Verder naar reflectie" }).tap();
    await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
    const sliders = page.getByRole("slider");
    await expect(sliders).toHaveCount(3);
    for (const slider of await sliders.all()) {
      await slider.tap({ position: { x: 30, y: 22 } });
      await expect(slider).toHaveAttribute("aria-valuetext", /^\d+ van 10$/);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: testInfo.outputPath("check-reflection-dark-320.png"), fullPage: true });
    await page.getByRole("button", { name: "Check afronden" }).tap();
    const graph = page.getByRole("region", { name: "Gebruik over tijd" });
    await expect(graph).toContainText("2 u 0 min");
    await graph.getByRole("button", { name: "Meldingen" }).tap();
    await expect(graph.getByText("12,5", { exact: true })).toBeVisible();
    await graph.getByRole("button", { name: "Ontgrendelingen" }).tap();
    await expect(graph.getByText("8,25", { exact: true })).toBeVisible();
    await graph.getByRole("button", { name: "Dag", exact: true }).tap();
    await expect(graph.getByText("42", { exact: true })).toBeVisible();
    await graph.getByRole("button", { name: "Schermtijd" }).tap();
    await expect(graph).toContainText("0 u 45 min");
    await expect(graph).not.toContainText("2 u 0 min");
    expect(await page.getByRole("main").evaluate((main) => main.scrollWidth)).toBeLessThanOrEqual(320);
    await page.getByRole("combobox", { name: "Meetdatum" }).selectOption("2026-01-15/android");
    await expect(page.getByText("0 u 23 min")).toBeVisible();
  });
});

test("the Check calendar browses a month of saved entries and graphs partial data in date order", async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 14, 12));
  const base: Measurement = {
    date: "2026-12-14", platform: "ios", source: "manual", period: "daily", screenTimeMinutes: 45,
    pickups: null, pickupMetric: null, notifications: 12, apps: [], topApps: ["Spotify"],
    reflection: { satisfaction: 5, relationship: 5, impact: 5 }, completedAt: 1,
  };
  await page.addInitScript(({ key, measurements }) => {
    localStorage.setItem(key, JSON.stringify({ version: 1, measurements }));
  }, { key: STORAGE_KEY, measurements: [
    base,
    { ...base, date: "2026-12-12", screenTimeMinutes: null, notifications: 0, topApps: ["WhatsApp"] },
    { ...base, date: "2026-11-30", screenTimeMinutes: 120, notifications: null },
  ] });
  await page.goto("/check");

  const calendar = page.getByRole("table");
  const graph = page.getByRole("region", { name: "Gebruik over tijd" });
  await expect(page.getByText("Vandaag, 14 december 2026")).toBeVisible();
  await expect(calendar).toHaveAccessibleName("december 2026");
  await expect(calendar.getByRole("button", { name: /14 december 2026/, pressed: true })).toHaveAttribute("aria-current", "date");
  await expect(calendar.getByRole("button", { name: /15 december 2026/ })).toBeDisabled();
  const bars = graph.getByRole("listitem");
  await expect(bars).toHaveCount(2);
  await expect(bars.first().locator("time")).toHaveAttribute("datetime", "2026-12-12");
  await expect(bars.first()).toContainText("Onbekend");
  await expect(bars.last()).toContainText("0 u 45 min");

  await graph.getByRole("button", { name: "Meldingen" }).click();
  await expect(bars.first().getByText("0", { exact: true })).toBeVisible();
  await expect(bars.last().getByText("12", { exact: true })).toBeVisible();
  await calendar.getByRole("button", { name: /12 december 2026, meting opgeslagen/ }).click();
  await expect(page.getByRole("list", { name: "Meest gebruikte apps" })).toContainText("WhatsApp");

  await page.getByRole("button", { name: "Vorige maand" }).click();
  await expect(calendar).toHaveAccessibleName("november 2026");
  await expect(calendar.getByRole("button", { name: /30 november 2026/, pressed: true })).toBeVisible();
  await graph.getByRole("button", { name: "Schermtijd" }).click();
  await expect(bars).toHaveCount(1);
  await expect(bars.first()).toContainText("2 u 0 min");
});

test("Dagboek, Kennis and Instellingen use the shared app navigation", async ({ page }, testInfo) => {
  await page.goto("/home");
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "/fitphone-logo.png");
  const nav = page.getByRole("navigation", { name: "Hoofdnavigatie" });
  await expect(nav.getByRole("link")).toHaveCount(4);
  await nav.getByRole("link", { name: "Dagboek" }).click();
  await expect(page.getByRole("heading", { name: "Hoe was jouw dag?" })).toBeVisible();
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

test("starts a challenge from an actual saved Choose goal", async ({ page }) => {
  await page.goto("/stappen");
  const timeOrigin = await page.evaluate(() => performance.timeOrigin);
  await page.getByRole("link", { name: /^Choose / }).click();
  await page.getByRole("link", { name: "Studie", exact: true }).click();
  await page.getByRole("link", { name: "Huiswerk maken", exact: true }).click();
  await page.getByRole("radio", { name: "3 dagen per week" }).check();
  await page.getByRole("radio", { name: "30 minuten", exact: true }).check();
  await page.getByRole("button", { name: "Doel opslaan", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Je doel is opgeslagen");
  await page.getByRole("region", { name: "Mijn doelen" }).getByRole("link", { name: /^Huiswerk maken/ }).click();
  await page.getByRole("link", { name: "Kies een challenge bij dit doel" }).click();
  await expect(page.getByRole("heading", { name: "Maak het concreet." })).toBeVisible();
  await expect(page.getByRole("radio", { name: "Ik schakel mijn meldingen uit" })).toBeChecked();
  await page.getByRole("button", { name: "Volgende" }).click();
  await expect(page.getByRole("radio", { name: "Ik wil 3 dagen per week 30 minuten huiswerk maken." })).toBeChecked();
  await page.getByRole("checkbox", { name: "Ik leg mijn telefoon weg tijdens het studeren of werken." }).check();
  await page.getByRole("button", { name: "Challenge aangaan" }).click();
  await expect(page.getByRole("heading", { name: "Een stap in de goede richting." })).toBeVisible();
  await page.getByRole("link", { name: "Naar mijn challenges" }).click();
  await expect(page).toHaveURL(/\/challenge\?van=stappen$/);
  await expect(page.getByText("1 actief")).toBeVisible();
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(timeOrigin);
  await page.reload();
  await expect(page.getByText("Mijn doel: Ik wil 3 dagen per week 30 minuten huiswerk maken.")).toBeVisible();
  await expect(page.getByText("Ik leg mijn telefoon weg tijdens het studeren of werken.")).toBeVisible();
});
