import { expect, test } from "@playwright/test";
import { WELLBEING_KEY } from "../src/lib/wellbeing";

test("chooses multiple sport goals, keeps drafts on Back, and saves, edits and removes a goal", async ({ page }, testInfo) => {
  await page.goto("/stappen");
  await page.getByRole("link", { name: /^Choose / }).click();
  await expect(page.getByRole("heading", { name: "Choose", exact: true })).toBeFocused();
  await expect(page.getByRole("heading", { name: "Waar wil jij je aandacht op richten?" })).toBeVisible();
  const themes = page.getByRole("region", { name: "Thema’s" });
  await expect(themes.getByRole("link", { name: "Gewoonte doorbreken" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Gewoonte doorbreken" })).toHaveAttribute("href", "/choose/gewoonte-doorbreken?van=stappen");
  await expect(page.getByText(/van \d beantwoord/)).toHaveCount(0);
  await page.mouse.move(0, 0);
  await page.screenshot({ path: testInfo.outputPath("choose-overview-mobile.png") });

  await themes.getByRole("link", { name: "Sport en beweging" }).click();
  await expect(page.getByRole("heading", { name: "Wat zou je vaker willen doen?" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Wat zou je vaker willen doen?" }).getByRole("link")).toHaveCount(8);
  await expect(page.getByText(/van \d beantwoord/)).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath("choose-theme-mobile.png") });
  await page.getByRole("link", { name: "Wandelen" }).click();

  const save = page.getByRole("button", { name: "Doel opslaan" });
  await expect(save).toBeDisabled();
  await expect(page.getByText("0 van 2 beantwoord")).toBeVisible();
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
  const startFrequency = page.getByRole("radio", { name: "3 dagen per week" });
  await startFrequency.focus();
  await page.keyboard.press("Space");
  await expect(page.getByText("Ik wil 3 dagen per week wandelen.")).toBeVisible();
  await expect(save).toBeDisabled();
  await page.getByRole("radio", { name: "30 minuten", exact: true }).check();
  await expect(page.getByText("2 van 2 beantwoord")).toBeVisible();
  await page.getByRole("main").evaluate((element) => element.scrollTo(0, 0));
  await page.screenshot({ path: testInfo.outputPath("choose-config-mobile.png") });
  await page.getByRole("button", { name: "Terug naar thema" }).click();
  await page.getByRole("button", { name: "Terug naar Choose" }).click();
  await themes.getByRole("link", { name: "Sport en beweging" }).click();
  await page.getByRole("link", { name: "Wandelen" }).click();
  await expect(startFrequency).toBeChecked();
  await expect(page.getByRole("radio", { name: "30 minuten", exact: true })).toBeChecked();

  const frequencyLink = page.getByRole("link", { name: "Frequentie aanpassen" });
  const apply = page.getByRole("button", { name: "Opslaan", exact: true });
  await frequencyLink.click();
  await expect(page.getByRole("radio")).toHaveCount(7);
  await expect(page.getByRole("radio", { name: "1 dag per week", exact: true })).toBeVisible();
  await expect(page.getByRole("radio", { name: "Elke dag" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("choose-frequency-mobile.png") });
  await page.getByRole("radio", { name: "4 dagen per week" }).check();
  await page.goBack();
  await expect(startFrequency).toBeChecked();
  await frequencyLink.click();
  await expect(startFrequency).toBeChecked();
  await page.getByRole("radio", { name: "4 dagen per week" }).check();
  await apply.click();
  await expect(page.getByRole("radio", { name: "4 dagen per week" })).toBeChecked();

  await page.getByRole("link", { name: "Tijdsduur aanpassen" }).click();
  await expect(page.getByRole("radio")).toHaveCount(11);
  await page.screenshot({ path: testInfo.outputPath("choose-duration-mobile.png") });
  await page.getByRole("radio", { name: "1,5 uur", exact: true }).check();
  await page.getByRole("button", { name: "Terug naar je doel" }).click();
  await expect(page.getByRole("radio", { name: "30 minuten", exact: true })).toBeChecked();
  await page.getByRole("link", { name: "Tijdsduur aanpassen" }).click();
  await page.getByRole("radio", { name: "1,5 uur", exact: true }).check();
  await apply.click();
  const statement = "Ik wil 4 dagen per week 1,5 uur wandelen.";
  await expect(page.getByRole("radio", { name: "1,5 uur", exact: true })).toBeChecked();
  await expect(page.getByText(statement)).toBeVisible();
  await save.click();
  await expect(page).toHaveURL(/\/choose\?van=stappen$/);
  await expect(page.getByRole("status")).toHaveText("Je doel is opgeslagen.");
  await expect(page.getByText(statement)).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("choose-saved-mobile.png") });
  await page.getByRole("button", { name: "Nog een doel kiezen" }).click();
  await expect(page.getByRole("heading", { name: "Ontdek meer doelen" })).toBeFocused();
  await page.getByRole("link", { name: "Sport en beweging" }).click();
  await page.getByRole("link", { name: "Fitness", exact: true }).click();
  await page.getByRole("radio", { name: "Elke dag" }).check();
  await page.getByRole("radio", { name: "15 minuten", exact: true }).check();
  await save.click();
  await page.reload();
  const saved = page.getByRole("region", { name: "Mijn doelen" });
  await expect(saved.getByRole("link")).toHaveCount(3);
  await expect(saved.getByText("Ik wil elke dag 15 minuten fitnessen.")).toBeVisible();
  await saved.getByRole("link", { name: /^Wandelen / }).click();
  await expect(page.getByRole("radio", { name: "1,5 uur", exact: true })).toBeChecked();
  await page.getByRole("radio", { name: "1 uur", exact: true }).check();
  await save.click();
  await expect(saved.getByText("Ik wil 4 dagen per week 1 uur wandelen.")).toBeVisible();
  await saved.getByRole("link", { name: /^Wandelen / }).click();
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("button", { name: "Doel verwijderen" }).click();
  await expect(save).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Doel verwijderen" }).click();
  await expect(page.getByRole("status")).toHaveText("Je doel is verwijderd.");
  await page.reload();
  await expect(saved.getByRole("link", { name: /^Wandelen / })).toHaveCount(0);
  await expect(saved.getByRole("link", { name: /^Fitness / })).toBeVisible();

  await page.getByRole("link", { name: "Verder naar Challenge" }).click();
  await expect(page).toHaveURL(/\/challenge\?van=stappen$/);
  await expect(page.getByText("Challenge loopt")).toHaveCount(0);
  await page.getByRole("link", { name: "Meldingen en onderbrekingen" }).click();
  const summary = "Ik wil elke dag 15 minuten fitnessen.";
  await expect(page.getByText(summary)).toBeVisible();
  await page.goto("/home");
  await expect(page.getByText(summary)).toBeVisible();
  await page.goto("/change");
  await expect(page.getByText(summary)).toBeVisible();
});

test("handles single-question and bedtime activities and remains responsive in dark mode", async ({ page }, testInfo) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/choose");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  await page.getByRole("link", { name: "Slaap en rust" }).click();
  await page.screenshot({ path: testInfo.outputPath("choose-theme-desktop-dark.png") });
  await page.getByRole("link", { name: "Op tijd naar bed gaan" }).click();
  await expect(page.getByRole("link", { name: "Tijdsduur aanpassen" })).toHaveCount(0);
  await page.getByRole("radio", { name: "Elke dag" }).check();
  await page.getByRole("link", { name: "Bedtijd aanpassen" }).click();
  await expect(page.getByRole("button", { name: "Opslaan", exact: true })).toBeDisabled();
  await page.getByRole("radio", { name: "00:00 uur" }).check();
  await page.getByRole("button", { name: "Opslaan", exact: true }).click();
  await expect(page.getByText("Ik wil elke dag om 00:00 uur naar bed gaan.")).toBeVisible();
  await page.getByRole("button", { name: "Doel opslaan" }).click();
  await page.getByRole("link", { name: "Familie", exact: true }).click();
  await page.getByRole("link", { name: "Familie bezoeken" }).click();
  await expect(page.getByText("0 van 1 beantwoord")).toBeVisible();
  await page.setViewportSize({ width: 320, height: 560 });
  await page.addStyleTag({ content: "html { font-size: 30px; }" });
  const main = page.getByRole("main");
  expect(await main.evaluate((element) => element.scrollWidth)).toBe(await main.evaluate((element) => element.clientWidth));
  await page.getByRole("radio", { name: "3 dagen per week" }).check();
  await page.getByRole("button", { name: "Doel opslaan" }).click();
  await expect(page.getByText("Ik wil 3 dagen per week bij familie op bezoek gaan.")).toBeVisible();
});

test("keeps earlier selections and custom goals available for display and removal", async ({ page }) => {
  await page.goto("/choose");
  await page.evaluate(({ key, data }) => localStorage.setItem(key, JSON.stringify(data)), {
    key: WELLBEING_KEY,
    data: { goals: ["Sport", "Anders", "Zelf bedacht"], customGoals: ["Zelf bedacht", "Eerder bewaard"] },
  });
  await page.reload();
  const saved = page.getByRole("region", { name: "Mijn doelen" });
  for (const label of ["Sport", "Anders", "Zelf bedacht", "Eerder bewaard"]) {
    await expect(saved.getByText(label, { exact: true })).toBeVisible();
  }
  const themes = page.getByRole("region", { name: "Ontdek meer doelen" });
  await expect(themes.getByText(/Overig|Anders|Eigen doel/)).toHaveCount(0);
  await expect(page.getByRole("textbox")).toHaveCount(0);
  page.once("dialog", (dialog) => dialog.accept());
  await saved.getByRole("button", { name: "Doel verwijderen: Eerder bewaard" }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await saved.getByRole("button", { name: "Doel verwijderen: Zelf bedacht" }).click();
  await page.reload();
  await expect(saved.getByText("Zelf bedacht")).toHaveCount(0);
  await expect(saved.getByText("Eerder bewaard")).toHaveCount(0);
  await expect(saved.getByText("Anders")).toBeVisible();
  await page.getByRole("link", { name: "Gewoonte doorbreken" }).click();
  await expect(page.getByRole("heading", { name: "Gewoonte doorbreken" })).toBeVisible();
});
