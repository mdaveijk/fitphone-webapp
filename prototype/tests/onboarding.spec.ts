import { expect, test } from "@playwright/test";

test("hovering a step pauses both orbit animations until the pointer leaves", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/welkom", { waitUntil: "domcontentloaded" });
  const wheel = page.locator(".orbit-rotator");
  const check = wheel.getByRole("link", { name: "Check", exact: true });
  const heading = page.getByRole("heading", { name: "Welkom bij Fitphone!" });
  const pause = page.getByRole("button", { name: "Pauzeer animatie" });
  const time = () => wheel.evaluate((element) => Number(element.getAnimations()[0].currentTime));

  await expect(wheel).toHaveCSS("animation-play-state", "running");
  const bounds = (await check.boundingBox())!;
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await expect(wheel).toHaveCSS("animation-play-state", "paused");
  await expect(check).toHaveCSS("animation-play-state", "paused");
  await expect(pause).toBeVisible();
  const pausedTime = await time();
  expect(await time()).toBe(pausedTime);

  await heading.hover();
  await expect(wheel).toHaveCSS("animation-play-state", "running");
  await expect.poll(time).toBeGreaterThan(pausedTime + 50);

  await pause.click();
  await check.hover();
  await heading.hover();
  await expect(wheel).toHaveCSS("animation-play-state", "paused");
});

test("the steps orbit clockwise and pause and resume in place", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const wheel = page.locator(".orbit-rotator");
  const check = page.getByRole("link", { name: "Check", exact: true });
  const pause = page.getByRole("button", { name: "Pauzeer animatie" });
  const resume = page.getByRole("button", { name: "Hervat animatie" });

  const startingX = await check.evaluate((link) => {
    const orbit = link.closest(".orbit-rotator")!;
    for (const animation of orbit.getAnimations({ subtree: true })) animation.currentTime = 0;
    return link.getBoundingClientRect().x;
  });
  await expect.poll(async () => (await check.boundingBox())!.x).toBeGreaterThan(startingX + 5);
  await pause.click();
  await expect(resume).toBeVisible();
  await wheel.evaluate(async (element) => {
    await Promise.all(element.getAnimations({ subtree: true }).map((animation) => animation.ready));
  });
  const pausedPosition = (await check.boundingBox())!;
  const time = () => wheel.evaluate((element) => Number(element.getAnimations()[0].currentTime));
  const pausedTime = await time();
  expect(await time()).toBe(pausedTime);
  expect(await check.boundingBox()).toEqual(pausedPosition);

  await resume.click();
  await expect.poll(time).toBeGreaterThan(pausedTime + 50);
  await check.focus();
  await expect(resume).toBeVisible();

  const seam = await wheel.evaluate((element) => {
    const link = element.querySelector("a")!;
    const animations = element.getAnimations({ subtree: true });
    const duration = Number(animations[0].effect!.getTiming().duration);
    const centre = document.querySelector(".orbit-centre")!;
    const icon = link.querySelector("svg")!;
    function sample(time: number) {
      for (const animation of animations) animation.currentTime = time;
      return {
        x: link.getBoundingClientRect().x,
        y: link.getBoundingClientRect().y,
        width: icon.getBoundingClientRect().width,
        centre: centre.getBoundingClientRect().toJSON(),
      };
    }
    return { before: sample(duration - 1), after: sample(duration + 1), midway: sample(duration / 8) };
  });
  expect(Math.hypot(seam.before.x - seam.after.x, seam.before.y - seam.after.y)).toBeLessThan(1);
  expect(seam.midway.width).toBeCloseTo(seam.after.width, 2);
  expect(seam.midway.centre).toEqual(seam.after.centre);

  await resume.click();
  const challenge = (await page.getByRole("link", { name: "Challenge" }).boundingBox())!;
  await page.mouse.click(challenge.x + challenge.width / 2, challenge.y + challenge.height / 2);
  await expect(page.getByRole("heading", { name: "Challenge", exact: true })).toBeVisible();
});

test("each orbit link and introductory action opens its destination", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Hervat animatie" })).toBeVisible();

  const wheel = page.getByRole("navigation", { name: "De stappen van Fitphone" });
  for (const step of ["Check", "Choose", "Challenge", "Change"]) {
    const link = wheel.getByRole("link", { name: step });
    await link.focus();
    await expect(link).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1, name: step, exact: true })).toBeVisible();
    await page.getByRole("link", { name: "Terug naar welkom" }).click();
  }

  await page.getByRole("link", { name: "Hoe werkt het?" }).click();
  await expect(page.getByRole("heading", { name: "Hoe werkt het?" })).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(4);
  await page.goBack();
  await expect(page.getByRole("link", { name: "Bekijk de introductievideo" })).toHaveAttribute(
    "href",
    /^(?:https:\/\/|\/introductievideo$)/,
  );
  const start = page.getByRole("link", { name: "Aan de slag!" });
  await expect(start).toHaveCSS("color", "rgb(255, 255, 255)");
  await start.click();
  await expect(page.getByRole("heading", { level: 1, name: "Wat is je naam?" })).toBeVisible();
  await page.getByRole("button", { name: "Verder" }).click();
  await expect(page).toHaveURL(/\/stappen$/);
  await expect(page.getByRole("heading", { name: "Nieuw bij Fitphone?" })).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Welkom terug" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Bekijk het welkomstscherm" })).toHaveCount(0);
  await page.getByRole("link", { name: "Instellingen" }).click();
  await page.getByText("Hulp", { exact: true }).click();
  await page.getByRole("link", { name: "Bekijk het welkomstscherm" }).click();
  await expect(page).toHaveURL(/\/welkom$/);
  await expect(page.getByRole("navigation", { name: "De stappen van Fitphone" }).getByRole("link")).toHaveCount(4);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Welkom terug" })).toBeVisible();
});

test("previews an optional name and remembers it after continuing", async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/je-naam");
  const field = page.getByRole("textbox", { name: "Je naam (optioneel)" });
  await field.fill("  Sam  ");
  await expect(page.getByRole("heading", { name: "Welkom, Sam!", exact: true })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("name-390.png") });
  await field.press("Enter");
  await expect(page).toHaveURL(/\/stappen$/);
  await expect(page.getByRole("heading", { name: "Nieuw bij Fitphone?" })).toBeVisible();
  await page.getByRole("link", { name: "Home", exact: true }).click();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Welkom, Sam!", exact: true })).toBeVisible();

  await page.goto("/je-naam");
  await expect(field).toHaveValue("Sam");
  await page.setViewportSize({ width: 320, height: 568 });
  await field.fill("Abc".repeat(34));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await field.fill("   ");
  await page.getByRole("button", { name: "Verder" }).click();
  await page.getByRole("link", { name: "Home", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Welkom terug" })).toBeVisible();
  await page.goto("/je-naam");
  await page.getByRole("link", { name: "Terug naar welkom" }).click();
  await expect(page.getByRole("heading", { name: "Welkom bij Fitphone!" })).toBeVisible();
});

test("reduced motion is paused by default and allows explicit playback", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const resume = page.getByRole("button", { name: "Hervat animatie" });
  const wheel = page.locator(".orbit-rotator");
  await expect(resume).toBeVisible();
  await expect(wheel).toHaveCSS("animation-play-state", "paused");
  await resume.click();
  await expect(wheel).toHaveCSS("animation-play-state", "running");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload();
  await expect(wheel).toHaveCSS("animation-play-state", "running");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(wheel).toHaveCSS("animation-play-state", "paused");
});

test("the welcome screen fits small phones, tablets and desktop", async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const wheel = page.locator(".orbit-rotator");
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: width < 540 ? 844 : 900 });
    const links = page.locator(".orbit-link");
    await expect(links).toHaveCount(4);
    const bounds = await links.evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect().toJSON()),
    );
    for (const circle of bounds) {
      expect(circle.width).toBeGreaterThanOrEqual(44);
      expect(circle.left).toBeGreaterThan(0);
      expect(circle.right).toBeLessThan(width);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect(page.getByRole("link", { name: "Bekijk de introductievideo" })).toBeInViewport();
    if (width === 390 || width === 1280) {
      await page.screenshot({ path: testInfo.outputPath(`welcome-${width}.png`) });
    }
    await wheel.evaluate((element) => {
      for (const animation of element.getAnimations({ subtree: true })) {
        animation.currentTime = Number(animation.effect!.getTiming().duration) / 8;
      }
    });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await wheel.evaluate((element) => {
      for (const animation of element.getAnimations({ subtree: true })) animation.currentTime = 0;
    });
  }
});
