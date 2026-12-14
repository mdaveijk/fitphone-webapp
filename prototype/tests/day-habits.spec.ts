import { expect, test, type Page } from "@playwright/test";
import { dayHabits, type HabitAnswers } from "../src/lib/day-habits";
import { WELLBEING_KEY } from "../src/lib/wellbeing";

const clock = (page: Page) => page.locator("svg.day-clock");
const sector = (page: Page, id: string) => clock(page).locator(`[data-habit="${id}"]`);
const status = (page: Page, value: string) => clock(page).locator(`[data-habit][data-status="${value}"]`);
const answer = (page: Page, value: "Ja" | "Nee") => page.getByRole("button", { name: value, exact: true });

async function complete(page: Page, answers: Array<"Ja" | "Nee">) {
  for (const [index, value] of answers.entries()) {
    await answer(page, value).click();
    await page.getByRole("button", { name: index === answers.length - 1 ? "Bekijk mijn dag" : "Volgende", exact: true }).click();
  }
}

test("the assessment saves both answers, keeps their positions and resumes after reload", async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/check?van=stappen", { waitUntil: "domcontentloaded" });
  await page.getByRole("link", { name: /^24 uur challenge/ }).click();
  await expect(page.getByRole("link", { name: "Terug naar Check" })).toHaveAttribute("href", "/check?van=stappen");
  await page.screenshot({ path: testInfo.outputPath("day-intro-390.png"), fullPage: true });
  await page.getByRole("button", { name: "Aan de slag!" }).click();
  await expect(status(page, "empty")).toHaveCount(8);
  const wake = sector(page, "waking_up");
  const wakeShape = await wake.locator(".day-clock-sector").getAttribute("d");
  const next = page.getByRole("button", { name: "Volgende" });
  await expect(next).toBeDisabled();
  const initialPosition = (await clock(page).boundingBox())!.y;
  await answer(page, "Ja").click();
  await expect(status(page, "yes")).toHaveCount(1);
  await expect(wake.locator(".day-clock-fill")).toHaveCSS("animation-duration", "0.4s");
  await expect(clock(page).locator(".day-clock-fill")).toHaveCount(1);
  await next.click();
  expect((await clock(page).boundingBox())!.y).toBeCloseTo(initialPosition);
  await answer(page, "Nee").click();
  await expect(status(page, "no")).toHaveCount(1);
  await expect(sector(page, "breakfast")).toHaveAttribute("data-status", "no");
  await expect(wake.locator(".day-clock-sector")).toHaveAttribute("d", wakeShape!);
  await expect(clock(page).locator(".day-clock-fill")).toHaveCount(1);
  await page.reload();
  await expect(page.getByText("Vraag 2 van 8")).toBeVisible();
  await expect(page.getByText("2 beantwoord")).toBeVisible();
  await expect(answer(page, "Nee")).toHaveAttribute("aria-pressed", "true");
  await expect(clock(page).locator(".day-clock-fill")).toHaveCount(0);

  await page.getByRole("button", { name: "Vorige vraag" }).click();
  await expect(answer(page, "Ja")).toHaveAttribute("aria-pressed", "true");
  await answer(page, "Nee").click();
  await expect(status(page, "no")).toHaveCount(2);
  await expect(wake.locator(".day-clock-fill")).toHaveCount(1);
  await expect(sector(page, "breakfast").locator(".day-clock-fill")).toHaveCount(0);
  await page.getByRole("link", { name: "Terug naar uitleg" }).click();
  await expect(page.getByRole("button", { name: "Verdergaan" })).toBeVisible();

  await page.goto("/home");
  await expect(status(page, "no")).toHaveCount(2);
  await page.getByRole("button", { name: "Ga verder" }).click();
  await expect(page.getByText("Vraag 3 van 8")).toBeVisible();
  await page.getByRole("button", { name: "Vorige vraag" }).click();
  await expect(page.getByText("Vraag 2 van 8")).toBeVisible();
  await expect(answer(page, "Nee")).toHaveAttribute("aria-pressed", "true");
});

test("configured challenges remain editable on the homepage clock", async ({ page }, testInfo) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/home", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Ontdek jouw dag" }).click();
  await page.getByRole("button", { name: "Aan de slag!" }).click();
  await answer(page, "Ja").click();
  await expect(sector(page, "waking_up").locator(".day-clock-fill")).toHaveCSS("animation-name", "none");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  await page.screenshot({ path: testInfo.outputPath("day-question-dark-320.png"), fullPage: true });
  await complete(page, ["Ja", "Nee", "Nee", "Ja", "Ja", "Ja", "Ja", "Ja"]);
  await expect(page.getByRole("heading", { name: "Zo ziet jouw dag eruit" })).toBeVisible();
  await expect(status(page, "yes")).toHaveCount(6);
  await expect(page.getByText("6 gewoontes", { exact: true })).toBeVisible();
  await expect(status(page, "no")).toHaveCount(2);
  await expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByText("Alle momenten en antwoorden", { exact: true }).click();
  await expect(page.getByRole("button", { name: "Ontbijten Nee" })).toBeVisible();
  await page.getByRole("button", { name: "Ontbijten Nee" }).click();
  await expect(page.getByText("Vraag 2 van 8")).toBeVisible();
  await expect(answer(page, "Nee")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: "Naar mijn dag" }).click();
  await page.getByRole("link", { name: "Kies wat je wilt veranderen" }).click();
  await expect(page.getByRole("checkbox")).toHaveCount(2);
  await page.getByRole("checkbox", { name: "Ontbijten", exact: true }).check();
  await page.getByRole("checkbox", { name: "Studeren of werken", exact: true }).check();
  await expect(clock(page).locator('[data-chosen="true"]')).toHaveCount(2);
  await expect(status(page, "no")).toHaveCount(2);
  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Ontbijten", exact: true })).toBeChecked();
  await page.getByRole("link", { name: "Kies mijn challenge" }).click();

  const start = page.getByRole("button", { name: "Start mijn challenge" });
  await expect(start).toBeDisabled();
  await page.getByRole("group", { name: "Ontbijten" }).getByRole("radio", { name: /Telefoon wegleggen/ }).check();
  await expect(start).toBeDisabled();
  await page.getByRole("group", { name: "Studeren of werken" }).getByRole("radio", { name: /Instellingen aanpassen/ }).check();
  await page.reload();
  await expect(page.getByText("Ik leg mijn telefoon weg tijdens het ontbijt.", { exact: true })).toBeVisible();
  await expect(page.getByText("Ik zet mijn meldingen uit tijdens het studeren of werken.", { exact: true })).toBeVisible();
  await expect(start).toBeEnabled();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole("button", { name: "Donkere modus" }).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: testInfo.outputPath("day-setup-desktop.png"), fullPage: true });
  await start.click();
  await expect(page).toHaveURL(/\/home$/);
  await expect(status(page, "no")).toHaveCount(2);
  await expect(clock(page).locator('[data-chosen="true"]')).toHaveCount(2);
  await sector(page, "breakfast").locator(".day-clock-symbol svg").first().click();
  const editor = page.getByRole("dialog", { name: "Ontbijten" });
  const strategy = editor.getByRole("combobox", { name: "Aanpak voor dit moment" });
  await expect(strategy).toHaveValue("away");
  await strategy.selectOption("together");
  await expect(editor.getByText(/Ik spreek met iemand af/)).toBeVisible();
  await answer(page, "Ja").click();
  await editor.getByRole("button", { name: "Klaar" }).click();
  await expect(status(page, "yes")).toHaveCount(7);
  await page.reload();
  await sector(page, "breakfast").press("Enter");
  await expect(answer(page, "Ja")).toHaveAttribute("aria-pressed", "true");
  await expect(strategy).toHaveValue("together");
  await strategy.selectOption("");
  await page.keyboard.press("Escape");
  await expect(editor).toHaveCount(0);
  await expect(sector(page, "breakfast")).toBeFocused();
  await expect(clock(page).locator('[data-chosen="true"]')).toHaveCount(1);
  await expect(sector(page, "studying")).toHaveAttribute("data-status", "no");
  await page.getByRole("button", { name: "Bekijk jouw dag" }).click();
  await expect(status(page, "yes")).toHaveCount(7);
});

test("all moments can be answered directly on the homepage in any order", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/home");
  const segments = clock(page).getByRole("button", { name: /^Aanpassen:/ });
  await expect(segments).toHaveCount(8);
  await expect(status(page, "empty")).toHaveCount(8);
  await page.screenshot({ path: testInfo.outputPath("day-clock-home-320.png"), fullPage: true });

  for (let index = 7; index >= 0; index--) {
    await segments.nth(index).press("Space");
    const editor = page.getByRole("dialog");
    await expect(editor).toBeVisible();
    await editor.getByRole("button", { name: index % 2 ? "Nee" : "Ja", exact: true }).click();
    await editor.getByRole("button", { name: "Klaar" }).click();
  }

  await page.reload();
  await expect(status(page, "yes")).toHaveCount(4);
  await expect(status(page, "no")).toHaveCount(4);
  await expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole("button", { name: "Bekijk jouw dag" }).click();
  await expect(page.getByRole("heading", { name: "Zo ziet jouw dag eruit" })).toBeVisible();
});

test("an all-yes assessment leads to regular goals without requiring a challenge", async ({ page }) => {
  await page.goto("/home");
  await page.getByRole("button", { name: "Ontdek jouw dag" }).click();
  await page.getByRole("button", { name: "Aan de slag!" }).click();
  await complete(page, Array(8).fill("Ja"));
  await expect(status(page, "yes")).toHaveCount(8);
  await expect(page.getByText(/Je doet alle gewoontes al/)).toBeVisible();
  await page.getByRole("link", { name: "Bekijk je persoonlijke doelen" }).click();
  await expect(page.getByRole("link", { name: /^Gewoonte doorbreken/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Studie", exact: true })).toBeVisible();
  await page.goto("/home");
  await expect(page.getByRole("button", { name: "Bekijk jouw dag" })).toBeVisible();
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`Home shows the wheel and relevant progress in ${colorScheme} mode`, async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto("/home", { waitUntil: "domcontentloaded" });
    const progress = [
      { title: "empty", answers: {}, count: 0, action: "Ontdek jouw dag", legend: [] },
      { title: "partial", answers: { breakfast: false, sleeping: true }, count: 2, action: "Ga verder", legend: ["Doe ik al", "Doe ik nog niet", "Nog niet ingevuld"] },
      {
        title: "complete", count: 8, action: "Bekijk jouw dag", legend: ["Doe ik al", "Doe ik nog niet"],
        answers: Object.fromEntries(dayHabits.map(({ id }, index) => [id, index % 2 === 0])),
      },
    ] satisfies { title: string; answers: HabitAnswers; count: number; action: string; legend: string[] }[];

    for (const { title, answers, count, action, legend } of progress) {
      await page.evaluate(({ key, answers }) => {
        // An existing assessment can already contain all answers without a completion timestamp.
        localStorage.setItem(key, JSON.stringify({
          dayHabits: { assessment: { answers, position: "sleeping", startedAt: 1, updatedAt: 2 } },
        }));
      }, { key: WELLBEING_KEY, answers });
      await page.reload({ waitUntil: "domcontentloaded" });
      await expect(page.locator("html")).toHaveCSS("color-scheme", colorScheme);
      await expect(clock(page).locator(".day-clock-value")).toHaveText(`${count} / 8`);
      await expect(clock(page).locator(".day-clock-unit")).toHaveText("Ingevuld");
      await expect(clock(page).locator(".day-clock-caption svg")).toHaveCount(0);
      await expect(clock(page).locator(".day-clock-label svg")).toHaveCount(0);
      await expect(page.getByRole("button", { name: action })).toBeVisible();
      const legendItems = page.getByRole("list", { name: "Legenda" }).getByRole("listitem");
      if (legend.length) await expect(legendItems).toHaveText(legend);
      else await expect(page.getByRole("list", { name: "Legenda" })).toHaveCount(0);

      for (const width of [320, 390, 1280]) {
        await page.setViewportSize({ width, height: 844 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        const labelLayout = await clock(page).locator(".day-clock-label text").evaluateAll((texts) => {
          const wheel = texts[0].closest("svg")!;
          const bounds = wheel.getBoundingClientRect();
          const labels = texts.map((label) => label.getBoundingClientRect());
          const matrix = wheel.getScreenCTM()!;
          const centre = new DOMPoint(175, 135).matrixTransform(matrix);
          const radius = 117 * matrix.a;
          return labels.flatMap((label, index) => {
            const clearance = Math.hypot(
              Math.max(label.left - centre.x, centre.x - label.right, 0),
              Math.max(label.top - centre.y, centre.y - label.bottom, 0),
            ) - radius;
            const clipped = label.left < bounds.left || label.right > bounds.right || label.top < bounds.top || label.bottom > bounds.bottom;
            const overlapsLabel = labels.slice(index + 1).some((other) =>
              label.right > other.left && label.left < other.right && label.bottom > other.top && label.top < other.bottom,
            );
            return clipped || overlapsLabel || clearance <= 1
              ? [{ label: texts[index].textContent, clipped, overlapsLabel, clearance }]
              : [];
          });
        });
        expect(labelLayout, `labels fit at ${width}px`).toEqual([]);
        if (width === 390 || (title === "partial" && width === 1280)) {
          await page.screenshot({ path: testInfo.outputPath(`home-${title}-${colorScheme}-${width}.png`), fullPage: true });
        }
      }
    }

    await page.getByRole("button", { name: "Bekijk jouw dag" }).click();
    await expect(page.getByRole("heading", { name: "Zo ziet jouw dag eruit" })).toBeVisible();
  });
}
