import { expect, test } from "@playwright/test";
import { WELLBEING_KEY } from "../src/lib/wellbeing";

const questionNames = [
  "Hoe tevreden ben je over je schermgebruik vandaag? (schermtijd, pick-ups en meldingen)",
  "Hoe tevreden ben je over het behalen van je doelen vandaag?",
  "Hoe tevreden ben je over de manier waarop je je smartphone vandaag hebt gebruikt?",
];

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 14, 12));
});

test("completes one question at a time, keeps revised answers and returns to the saved diary", async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/home");
  await page.getByRole("link", { name: "Dagboek Jouw dagelijkse reflectie" }).click();
  const nav = page.getByRole("navigation", { name: "Hoofdnavigatie" });
  await expect(nav.getByRole("link", { name: "Dagboek" })).toHaveAttribute("aria-current", "page");
  const scale = page.getByRole("radiogroup");
  const next = page.getByRole("button", { name: "Volgende" });
  const selected = page.getByRole("status");
  const activeSegments = page.locator(".journal-progress [data-active=true]");

  await expect(scale).toHaveAccessibleName(questionNames[0]);
  await expect(scale.getByRole("radio")).toHaveCount(5);
  await expect(scale.getByRole("radio", { checked: true })).toHaveCount(0);
  await expect(page.getByText("Vraag 1 van 3")).toBeVisible();
  await expect(activeSegments).toHaveCount(1);
  await expect(selected).toHaveText("Maak een keuze");
  await expect(next).toBeDisabled();
  await expect(page.getByRole("button", { name: "Terug" })).toHaveCount(0);

  const neutral = scale.getByRole("radio", { name: "Neutraal" });
  const satisfied = scale.getByRole("radio", { name: "Tevreden", exact: true });
  await neutral.focus();
  await page.keyboard.press("ArrowRight");
  await expect(satisfied).toBeChecked();
  await expect(satisfied).toBeFocused();
  await expect(selected).toHaveText("Tevreden");
  await expect(page.getByText("Vraag 1 van 3")).toBeVisible();
  await expect(next).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: testInfo.outputPath("dagboek-vraag-390.png") });
  await page.keyboard.press("Tab");
  await expect(next).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(scale).toHaveAccessibleName(questionNames[1]);
  await expect(page.getByRole("heading", { name: questionNames[1] })).toBeFocused();
  await expect(activeSegments).toHaveCount(2);
  await expect(next).toBeDisabled();
  await scale.getByRole("radio", { name: "Heel tevreden" }).check();
  await next.click();

  const back = page.getByRole("button", { name: "Terug" });
  const save = page.getByRole("button", { name: "Opslaan", exact: true });
  await expect(scale).toHaveAccessibleName(questionNames[2]);
  await expect(activeSegments).toHaveCount(3);
  await expect(save).toBeDisabled();
  await scale.getByRole("radio", { name: "Heel ontevreden" }).check();
  await back.click();
  await expect(scale.getByRole("radio", { name: "Heel tevreden" })).toBeChecked();
  await back.click();
  await expect(satisfied).toBeChecked();
  await neutral.check();
  await next.click();
  await next.click();
  await expect(selected).toHaveText("Heel ontevreden");
  await save.click();

  await expect(page.getByRole("heading", { name: "Een moment voor jezelf." })).toBeFocused();
  await expect(page.getByText("Goed dat je vandaag even hebt stilgestaan bij je smartphonegebruik.")).toBeVisible();
  await expect(page.getByText("Je reflectie is opgeslagen.")).toBeVisible();
  await expect(page.locator(".journal-success-art")).toHaveCSS("animation-name", "journal-success-in");
  const done = page.getByRole("button", { name: "Klaar voor vandaag" });
  await expect(done).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: testInfo.outputPath("dagboek-klaar-390.png") });
  const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), WELLBEING_KEY);
  expect(stored.dailyJournal).toEqual({ "2026-12-14": { screenUsage: 3, personalGoals: 5, smartphoneUsage: 1 } });

  await done.click();
  await expect(page.getByRole("heading", { name: "Vandaag ingevuld" })).toBeVisible();
  await expect(page.getByRole("button", { name: /14 december 2026/, pressed: true })).toHaveAttribute("aria-current", "date");
  await expect(scale).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath("dagboek-kalender-390.png") });
  await page.reload();
  await expect(page.getByText("Heel ontevreden", { exact: true })).toBeVisible();
  await nav.getByRole("link", { name: "Home" }).click();
  await expect(page.getByRole("link", { name: "Dagboek Vandaag ingevuld" })).toBeVisible();
  await nav.getByRole("link", { name: "Stappen" }).click();
  await expect(page.getByRole("heading", { name: "Nieuw bij Fitphone?" })).toHaveCount(0);
});

test("keeps earlier diary entries readable and can retry a failed save at larger text sizes", async ({ page }, testInfo) => {
  const journal = {
    "2026-12-13": { mood: 4, screenUse: 8 },
    "2026-12-14": { goals: 10 },
  };
  const dailyJournal = { "2026-12-12": { screenUsage: 1, personalGoals: 2, smartphoneUsage: 5 } };
  await page.addInitScript(({ key, data }) => {
    localStorage.setItem(key, JSON.stringify(data));
  }, { key: WELLBEING_KEY, data: { journal, dailyJournal, goals: ["Wandelen"] } });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/dagboek");

  const scale = page.getByRole("radiogroup");
  const neutral = page.getByRole("radio", { name: "Neutraal" });
  await expect(scale.getByRole("radio", { checked: true })).toHaveCount(0);
  await neutral.check();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await page.screenshot({ path: testInfo.outputPath("dagboek-vraag-dark-320.png") });
  await page.getByRole("button", { name: "Bekijk de kalender" }).click();
  await page.getByRole("button", { name: /13 december 2026/ }).click();
  const summary = page.getByRole("region", { name: "13 december 2026" });
  await expect(summary.getByText("Hoe voel je je?")).toBeVisible();
  await expect(summary.getByText("4 / 5")).toBeVisible();
  await expect(summary.getByText("8 / 10")).toBeVisible();
  await page.getByRole("button", { name: /12 december 2026/ }).click();
  await expect(page.getByRole("region", { name: "12 december 2026" }).getByText("Heel tevreden")).toBeVisible();
  await page.getByRole("button", { name: "Naar je reflectie" }).click();
  await expect(neutral).toBeChecked();

  await page.locator("html").evaluate((root) => root.style.fontSize = "24px");
  const next = page.getByRole("button", { name: "Volgende" });
  await next.click();
  await neutral.check();
  await next.click();
  await neutral.check();
  expect(await page.getByRole("main").evaluate((main) => main.scrollWidth)).toBeLessThanOrEqual(320);
  await expect(page.getByRole("navigation", { name: "Hoofdnavigatie" })).toBeInViewport({ ratio: 1 });

  await page.evaluate((key) => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (itemKey, value) {
      if (itemKey === key) {
        Storage.prototype.setItem = setItem;
        throw new DOMException("Storage full", "QuotaExceededError");
      }
      return setItem.call(this, itemKey, value);
    };
  }, WELLBEING_KEY);
  const save = page.getByRole("button", { name: "Opslaan", exact: true });
  await save.click();
  await expect(page.getByRole("alert")).toHaveText("Opslaan is niet gelukt. Je antwoorden zijn behouden.");
  await expect(page.getByText("Je reflectie is opgeslagen.")).toHaveCount(0);
  await expect(neutral).toBeChecked();
  await save.click();
  await expect(page.locator(".journal-success-art")).toHaveCSS("animation-name", "none");
  await page.getByRole("button", { name: "Klaar voor vandaag" }).click();
  const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), WELLBEING_KEY);
  expect(stored).toEqual({
    journal,
    dailyJournal: { ...dailyJournal, "2026-12-14": { screenUsage: 3, personalGoals: 3, smartphoneUsage: 3 } },
    goals: ["Wandelen"],
  });
  await expect(page.getByRole("heading", { name: "Vandaag ingevuld" })).toBeVisible();
  await page.getByText("Eerdere vragen", { exact: true }).click();
  await expect(page.getByText("10 / 10")).toBeVisible();
});

test("browses a Monday-first calendar and updates a saved entry without repeating completion", async ({ page }, testInfo) => {
  const todayEntry = { screenUsage: 5, personalGoals: 5, smartphoneUsage: 5 };
  const olderEntry = { screenUsage: 1, personalGoals: 2, smartphoneUsage: 3 };
  await page.addInitScript(({ key, dailyJournal }) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify({ dailyJournal }));
  }, { key: WELLBEING_KEY, dailyJournal: { "2026-12-14": todayEntry, "2026-11-30": olderEntry } });
  await page.goto("/dagboek");
  const calendar = page.getByRole("table");
  await expect(calendar).toHaveAccessibleName("december 2026");
  await expect(calendar.getByRole("columnheader")).toHaveText(["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"]);
  const today = calendar.getByRole("button", { name: /14 december 2026/ });
  await expect(today).toHaveAttribute("aria-pressed", "true");
  await today.focus();
  await page.keyboard.press("ArrowLeft");
  const previousDay = calendar.getByRole("button", { name: /13 december 2026/ });
  await expect(previousDay).toBeFocused();
  await expect(previousDay).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Geen reflectie op deze dag.")).toBeVisible();

  await page.getByRole("button", { name: "Vorige maand" }).click();
  await expect(calendar).toHaveAccessibleName("november 2026");
  const weeks = calendar.locator("tbody tr");
  await expect(weeks).toHaveCount(6);
  await expect(weeks.first().getByRole("cell").last()).toHaveText("1");
  await expect(weeks.last().getByRole("cell").first()).toHaveText("30");
  const olderDay = calendar.getByRole("button", { name: /30 november 2026, reflectie ingevuld/ });
  await expect(olderDay).toHaveAttribute("aria-pressed", "true");

  const edit = page.getByRole("button", { name: "Reflectie bewerken" });
  const scale = page.getByRole("radiogroup");
  const next = page.getByRole("button", { name: "Volgende" });
  await edit.click();
  await expect(scale.getByRole("radio", { name: "Heel ontevreden" })).toBeChecked();
  await scale.getByRole("radio", { name: "Heel tevreden" }).check();
  await page.getByRole("button", { name: "Bewerken annuleren" }).click();
  await expect(olderDay).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Heel ontevreden", { exact: true })).toBeVisible();
  await edit.click();
  await scale.getByRole("radio", { name: "Tevreden", exact: true }).check();
  await next.click();
  await expect(scale.getByRole("radio", { name: "Ontevreden", exact: true })).toBeChecked();
  await next.click();
  await expect(scale.getByRole("radio", { name: "Neutraal" })).toBeChecked();
  await page.getByRole("button", { name: "Opslaan", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Je wijzigingen zijn opgeslagen.");
  await expect(page.getByRole("heading", { name: "Een moment voor jezelf." })).toHaveCount(0);
  await expect(olderDay).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Tevreden", { exact: true })).toBeVisible();

  await page.reload();
  await expect(today).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Vorige maand" }).click();
  await expect(olderDay).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Tevreden", { exact: true })).toBeVisible();
  const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), WELLBEING_KEY);
  expect(stored.dailyJournal).toEqual({ "2026-12-14": todayEntry, "2026-11-30": { ...olderEntry, screenUsage: 4 } });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.screenshot({ path: testInfo.outputPath("dagboek-kalender-dark-320.png") });
  await page.getByRole("button", { name: "Volgende maand" }).click();
  await expect(today).toHaveAttribute("aria-pressed", "true");
});

test("adds a reflection to an empty past date and keeps tomorrow unavailable", async ({ page }) => {
  await page.goto("/dagboek");
  const scale = page.getByRole("radiogroup");
  const neutral = scale.getByRole("radio", { name: "Neutraal" });
  await neutral.check();
  const openCalendar = page.getByRole("button", { name: "Bekijk de kalender" });
  await openCalendar.click();

  const today = page.getByRole("button", { name: /14 december 2026/ });
  await expect(page.getByRole("button", { name: /15 december 2026/ })).toBeDisabled();
  await today.focus();
  await page.keyboard.press("ArrowRight");
  await expect(today).toBeFocused();
  await expect(today).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Vorige maand" }).click();
  const pastDay = page.getByRole("button", { name: /30 november 2026/ });
  await pastDay.click();
  const add = page.getByRole("button", { name: "Reflectie toevoegen" });
  await add.click();
  await expect(page.getByRole("heading", { name: "Reflectie toevoegen" })).toBeVisible();
  await expect(page.getByText("30 november 2026", { exact: true })).toBeVisible();
  await expect(scale.getByRole("radio", { checked: true })).toHaveCount(0);
  await neutral.check();
  await page.getByRole("button", { name: "Toevoegen annuleren" }).click();
  await expect(pastDay).toHaveAttribute("aria-pressed", "true");
  await expect(add).toBeVisible();

  await add.click();
  await expect(scale.getByRole("radio", { checked: true })).toHaveCount(0);
  const next = page.getByRole("button", { name: "Volgende" });
  await neutral.check();
  await next.click();
  await neutral.check();
  await next.click();
  await neutral.check();
  await page.getByRole("button", { name: "Opslaan", exact: true }).click();

  await expect(pastDay).toHaveAccessibleName(/30 november 2026, reflectie ingevuld/);
  await expect(pastDay).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("status")).toHaveText("Je reflectie is opgeslagen.");
  await expect(page.getByRole("heading", { name: "Een moment voor jezelf." })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Reflectie bewerken" })).toBeVisible();
  const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), WELLBEING_KEY);
  expect(stored.dailyJournal).toEqual({ "2026-11-30": { screenUsage: 3, personalGoals: 3, smartphoneUsage: 3 } });

  await page.getByRole("button", { name: "Naar je reflectie" }).click();
  await expect(neutral).toBeChecked();
  await openCalendar.click();
  await expect(today).toHaveAttribute("aria-pressed", "true");
});
