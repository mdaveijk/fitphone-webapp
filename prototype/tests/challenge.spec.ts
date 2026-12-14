import { expect, test } from "@playwright/test";
import { WELLBEING_KEY } from "../src/lib/wellbeing";

test("creates a challenge with no Check, Choose, timing or clock situation", async ({ page }, testInfo) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/challenge?van=stappen");
  await expect(page.getByText("Stap 3 van 4")).toBeVisible();
  await expect(page.getByRole("link", { name: "Bekijk suggestie" })).toHaveCount(0);
  await expect(page.locator(".challenge-strategies li")).toHaveCount(3);
  await page.screenshot({ path: testInfo.outputPath("challenge-overview-light.png") });
  await page.getByRole("link", { name: /^Instellingen aanpassen/ }).click();
  const next = page.getByRole("button", { name: "Volgende" });
  await expect(next).toBeDisabled();
  await page.getByRole("radio", { name: "Niet gebonden aan een moment" }).check();
  await next.click();
  await page.getByRole("radio", { name: "Ik verwijder een afleidende app" }).check();
  await expect(page.getByRole("combobox", { name: "Welke app?" }).locator('optgroup[label="Apps uit de catalogus"] option')
    .filter({ hasText: "Instagram" })).toHaveCount(1);
  await expect(page.getByText("Geen vaste tijd")).toHaveCount(0);
  await next.click();
  await expect(page.getByRole("heading", { name: "Jouw challenge" })).toBeVisible();
  await expect(page.getByText("Waar doe je het voor?")).toHaveCount(0);
  await expect(page.getByText("Wil je dit combineren?")).toHaveCount(0);

  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (...args) {
      Storage.prototype.setItem = write;
      throw new Error(`Write failed for ${args[0]}`);
    };
  });
  const submit = page.getByRole("button", { name: "Challenge aangaan" });
  await submit.click();
  await expect(page.getByRole("alert")).toContainText("Je keuzes zijn behouden");
  await expect(page.getByRole("heading", { name: "Een stap in de goede richting." })).toHaveCount(0);
  await submit.evaluate((button: HTMLButtonElement) => {
    button.click();
    button.click();
  });
  await expect(page.getByText("Je challenge is toegevoegd.")).toBeVisible();
  await page.getByRole("link", { name: "Naar mijn challenges" }).click();
  await page.reload();
  await expect(page.getByText("1 actief")).toBeVisible();
  await expect(page.getByText("Ik verwijder een afleidende app.")).toBeVisible();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), WELLBEING_KEY);
  expect(saved).toMatchObject({ personalChallenges: [{ status: "active", situation: "anytime", actionId: "delete-app", extraActions: [] }] });
  expect(saved.personalChallenges).toHaveLength(1);
  expect(saved.dayHabits).toBeUndefined();
  await page.goto("/home");
  await expect(page.locator(".day-clock-outline")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Een afleidende app verwijderen" })).toBeVisible();
});

test("offers one recorded suggestion and preserves a combined bedtime draft on Back", async ({ page }, testInfo) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/home");
  await page.locator('[data-habit="bedtime"]').press("Enter");
  await page.getByRole("button", { name: "Nee", exact: true }).click();
  await page.getByRole("button", { name: "Klaar" }).click();
  await page.goto("/challenge");
  await expect(page.getByRole("link", { name: "Bekijk suggestie" })).toHaveCount(1);
  await page.getByRole("link", { name: "Bekijk suggestie" }).click();
  await expect(page.getByRole("radio", { name: "Ik leg mijn telefoon weg", exact: true })).toBeChecked();
  const hour = page.getByRole("radio", { name: "1 uur", exact: true });
  await hour.focus();
  await page.keyboard.press("Space");
  await expect(hour).toBeChecked();
  await page.getByRole("main").evaluate((element) => element.scrollTo(0, 0));
  await page.screenshot({ path: testInfo.outputPath("challenge-action-dark-320.png") });
  await page.getByRole("button", { name: "Volgende" }).click();
  await expect(page.getByText("Ik leg mijn telefoon één uur voor het slapengaan weg.")).toBeVisible();
  const extra = page.getByRole("checkbox", { name: "Ik schakel mijn meldingen één uur voor het slapengaan uit." });
  await extra.check();
  await page.goBack();
  await expect(hour).toBeChecked();
  await page.getByRole("button", { name: "Volgende" }).click();
  await expect(extra).toBeChecked();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.screenshot({ path: testInfo.outputPath("challenge-preview-dark-320.png") });
  await page.getByRole("button", { name: "Challenge aangaan" }).click();
  await page.getByRole("link", { name: "Naar mijn challenges" }).click();
  await expect(page.getByRole("link", { name: "Bekijk suggestie" })).toHaveCount(0);
  await page.goto("/home");
  await expect(page.locator('[data-habit="bedtime"]')).toHaveAttribute("data-status", "no");
  await expect(page.locator(".day-clock-outline[data-chosen]")).toHaveCount(1);
});

test("legacy challenges preserve their sentences and Check data when individually edited", async ({ page }) => {
  await page.goto("/challenge");
  const assessment = { answers: { breakfast: false, bedtime: false }, position: "bedtime", startedAt: 1, updatedAt: 2 };
  const old = {
    challenge: { action: "Leg je telefoon uit het zicht", endsAt: 10 },
    dayHabits: {
      assessment,
      active: { bedtime: { strategy: "away", startedAt: 3 } },
      selection: { breakfast: { strategy: "settings" } },
    },
    reflections: { "2026-01-15": { learned: "Een vaste plek helpt.", helped: "", next: "" } },
  };
  await page.evaluate(({ key, old }) => localStorage.setItem(key, JSON.stringify(old)), { key: WELLBEING_KEY, old });
  await page.reload();
  await expect(page.getByText("Ik leg mijn telefoon weg een uur voor het slapengaan.")).toBeVisible();
  await page.getByText("Eerdere challenges", { exact: true }).click();
  await expect(page.getByText("Leg je telefoon uit het zicht", { exact: true })).toBeVisible();
  const menu = page.getByRole("button", { name: "Beheer Naar bed gaan" });
  await menu.press("Space");
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await menu.click();
  await page.getByRole("link", { name: "Bewerken", exact: true }).click();
  await page.getByRole("button", { name: "Wijzigingen opslaan" }).click();
  await expect(page.getByText("Ik leg mijn telefoon weg een uur voor het slapengaan.")).toBeVisible();
  const updated = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), WELLBEING_KEY);
  expect(updated).toMatchObject({
    challenge: old.challenge, reflections: old.reflections,
    dayHabits: { assessment, active: {}, selection: old.dayHabits.selection },
    personalChallenges: [{ actionId: "original", originalAction: "Ik leg mijn telefoon weg een uur voor het slapengaan.", createdAt: 3 }],
  });
  await page.goto("/challenge/mijn-24-uur?van=home");
  await expect(page.getByRole("heading", { name: "Maak het concreet." })).toBeVisible();
  await expect(page.getByText("Ontbijten", { exact: true })).toBeVisible();
});
