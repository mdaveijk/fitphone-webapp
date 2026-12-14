import { expect, test, type Page } from "@playwright/test";
import { STORAGE_KEY } from "../src/lib/storage";
import { WELLBEING_KEY } from "../src/lib/wellbeing";

async function browse(page: Page, strategy: RegExp, intervention: string) {
  await page.getByRole("link", { name: strategy }).click();
  await page.getByRole("button", { name: "Kies eerst een interventie" }).click();
  await page.getByRole("button", { name: intervention, exact: true }).click();
}

async function save(page: Page) {
  await page.getByRole("button", { name: "Challenge aangaan" }).click();
  await expect(page.getByText("Je challenge is toegevoegd.")).toBeVisible();
}

test("a permanent setting can be chosen before a situation and reported separately", async ({ page }) => {
  await page.goto("/challenge");
  await browse(page, /^Instellingen aanpassen/, "Mijn scherm in grijstinten");
  await page.getByText("Hoe stel ik dit in?", { exact: true }).click();
  await expect(page.getByRole("link", { name: "Handleiding voor iPhone" })).toHaveAttribute("href", /support\.apple\.com/);
  await expect(page.getByRole("link", { name: "Handleiding voor Android" })).toHaveAttribute("href", /support\.google\.com/);
  await page.getByRole("button", { name: "Dit wil ik gaan doen" }).click();
  await expect(page.getByRole("heading", { name: "Jouw challenge" })).toBeVisible();
  await expect(page.getByText("Welke app?")).toHaveCount(0);
  await expect(page.getByText("Hoeveel tijd per dag?")).toHaveCount(0);
  await save(page);
  await page.getByRole("link", { name: "Naar mijn challenges" }).click();
  await page.getByRole("button", { name: "Beheer Mijn scherm in grijstinten" }).click();
  await page.getByRole("link", { name: "Bekijken" }).click();
  await expect(page.getByText("Je hebt een voornemen opgeslagen.")).toBeVisible();
  await page.getByRole("button", { name: "Ik heb de wijziging uitgevoerd" }).click();
  await page.reload();
  await expect(page.getByText("Je hebt aangegeven dat je de wijziging hebt uitgevoerd.")).toBeVisible();
  await page.getByRole("button", { name: "Bevestiging intrekken" }).click();
  await expect(page.getByText("Je hebt een voornemen opgeslagen.")).toBeVisible();
});

test("an app limit reuses a saved Check app and requires a daily limit", async ({ page }, testInfo) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/challenge");
  await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({
    version: 1,
    measurements: [{
      date: "2026-01-15", platform: "ios", source: "manual", period: "daily", screenTimeMinutes: null,
      pickups: null, pickupMetric: null, notifications: null, apps: [], topApps: ["Letterboxd"],
      reflection: { satisfaction: 6, relationship: 6, impact: 6 }, completedAt: 123,
    }],
  })), STORAGE_KEY);
  await browse(page, /^Instellingen aanpassen/, "Tijdslimieten voor apps");
  await page.getByRole("button", { name: "Dit wil ik gaan doen" }).click();
  const apps = page.getByRole("combobox", { name: "Welke app?" });
  const limit = page.getByRole("combobox", { name: "Hoeveel tijd per dag?" });
  const next = page.getByRole("button", { name: "Volgende" });
  await expect(apps.locator('optgroup[label="Uit jouw Check"] option')).toHaveText("Letterboxd");
  await expect(apps.locator('optgroup[label="Apps uit de catalogus"] option').filter({ hasText: "Instagram" })).toHaveCount(1);
  await expect(next).toBeDisabled();
  await apps.selectOption("Letterboxd");
  await expect(next).toBeDisabled();
  await limit.selectOption("30");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.screenshot({ path: testInfo.outputPath("app-limit-dark-320.png") });
  await next.click();
  await expect(page.getByText("Ik stel voor Letterboxd een limiet van 30 minuten per dag in.")).toBeVisible();
  await save(page);
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), WELLBEING_KEY);
  expect(saved).toMatchObject({ personalChallenges: [{ actionId: "app-limit", appName: "Letterboxd", dailyMinutes: 30, situation: "anytime" }] });
  expect(saved.personalChallenges[0].settingAppliedAt).toBeUndefined();
});

test("a study commitment, an offline agreement and a phone-free experiment use their own options", async ({ page }) => {
  await page.goto("/home");
  await page.locator('[data-habit="studying"]').press("Enter");
  await page.getByRole("link", { name: "Kies een challenge", exact: true }).click();
  await page.getByRole("button", { name: /^Telefoon wegleggen/ }).click();
  await expect(page.getByRole("heading", { name: "Maak het concreet." })).toBeVisible();
  await page.getByRole("radio", { name: "Ik leg mijn telefoon weg", exact: true }).check();
  await page.getByRole("button", { name: "Volgende" }).click();
  await page.getByRole("checkbox", { name: "Ik schakel mijn meldingen uit tijdens het studeren of werken." }).check();
  await expect(page.getByText("Ik leg mijn telefoon weg tijdens het studeren of werken.", { exact: true })).toBeVisible();
  await save(page);

  await page.getByRole("link", { name: "Naar mijn challenges" }).click();
  await browse(page, /^Samen aan de slag/, "Samen een telefoonvrije plek");
  await page.getByRole("button", { name: "Dit wil ik gaan doen" }).click();
  await page.getByRole("radio", { name: "Aan tafel", exact: true }).check();
  await expect(page.getByText("Geen vaste tijd")).toHaveCount(0);
  await page.getByRole("button", { name: "Volgende" }).click();
  await expect(page.getByText("Ik spreek met iemand thuis af om onze telefoons aan tafel weg te laten.")).toBeVisible();
  await save(page);

  await page.getByRole("link", { name: "Naar mijn challenges" }).click();
  await browse(page, /^Telefoon wegleggen/, "Een periode zonder smartphone");
  await page.getByRole("button", { name: "Dit wil ik gaan doen" }).click();
  const next = page.getByRole("button", { name: "Volgende" });
  await expect(next).toBeDisabled();
  await page.getByRole("radio", { name: "Een dag", exact: true }).check();
  await next.click();
  await expect(page.getByText("Ik probeer een dag zonder smartphone.")).toBeVisible();
  await save(page);
  await page.getByRole("link", { name: "Naar home", exact: true }).click();
  await expect(page.locator(".day-clock-outline[data-chosen]")).toHaveCount(1);
  await expect(page.locator('[data-habit="studying"]')).toHaveAttribute("data-status", "empty");
});

test("existing behaviour and dismissed interventions stay separate from commitments and Check", async ({ page }) => {
  await page.goto("/home");
  await page.locator('[data-habit="bedtime"]').press("Enter");
  await page.getByRole("button", { name: "Nee", exact: true }).click();
  await page.getByRole("button", { name: "Klaar" }).click();
  await page.goto("/challenge");
  await page.getByRole("link", { name: "Bekijk suggestie" }).click();
  await page.getByRole("button", { name: "Meer over deze interventie" }).click();
  await page.getByRole("button", { name: "Dit doe ik al", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Je hebt aangegeven dat je dit al doet.");
  await page.reload();
  await expect(page.getByRole("link", { name: "Bekijk suggestie" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Mijn challenges" })).toHaveCount(0);
  await browse(page, /^Instellingen aanpassen/, "Vliegtuigmodus proberen");
  await expect(page.getByText(/Oproepen, berichten en internet kunnen wegvallen/)).toBeVisible();
  await page.getByRole("button", { name: "Niet voor mij" }).click();
  await expect(page.getByRole("status")).toHaveText("Je hebt deze interventie overgeslagen.");
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), WELLBEING_KEY);
  expect(saved).toMatchObject({
    dayHabits: { assessment: { answers: { bedtime: false } } },
    interventionResponses: { "put-away:bedtime": "practised", "airplane-mode:general": "dismissed" },
  });
  expect(saved.personalChallenges).toBeUndefined();
  await page.goto("/home");
  await expect(page.locator('[data-habit="bedtime"]')).toHaveAttribute("data-status", "no");
  await expect(page.locator(".day-clock-outline")).toHaveCount(0);
});
