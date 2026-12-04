import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const ADVANCE_MS = 1300;

async function settle(page: Page, reduced = false) {
  await page.waitForTimeout(reduced ? 400 : ADVANCE_MS);
}

async function openLanding(page: Page) {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page.locator(".landing")).toBeVisible();
}

function welcomeText(page: Page) {
  return page.getByRole("img", { name: /Welcome to|Selamat datang/ });
}

test("profile stage advances to the welcome on click", async ({ page }) => {
  await openLanding(page);
  await expect(
    page.getByText("Hold to go faster. Click or scroll to come in."),
  ).toBeVisible();

  await page.locator(".landing").click({ position: { x: 40, y: 320 } });
  await expect(welcomeText(page)).toBeVisible();

  await settle(page);
  await page.locator(".landing").click({ position: { x: 40, y: 320 } });
  const carousel = page.getByRole("region", { name: "Image carousel" });
  const empty = page.getByText("No one has a cover photo yet.");
  await expect(carousel.or(empty)).toBeVisible();
});

test("wheel and keyboard move between stages", async ({ page }) => {
  await openLanding(page);
  await page.mouse.move(400, 300);

  await page.mouse.wheel(0, 320);
  await expect(welcomeText(page)).toBeVisible({ timeout: 10_000 });

  await settle(page);
  await page.keyboard.press("ArrowUp");
  await expect(
    page.getByText("Hold to go faster. Click or scroll to come in."),
  ).toBeVisible({ timeout: 10_000 });

  await settle(page);
  await page.keyboard.press("ArrowDown");
  await expect(welcomeText(page)).toBeVisible({ timeout: 10_000 });
});

test("a swipe up advances a stage", async ({ page }) => {
  await openLanding(page);
  // The input listeners attach in an effect, just after the layer first paints.
  await page.waitForTimeout(250);
  await page.evaluate(() => {
    const touch = (x: number, y: number) =>
      new Touch({ identifier: 1, target: document.body, clientX: x, clientY: y });
    window.dispatchEvent(
      new TouchEvent("touchstart", {
        touches: [touch(400, 600)],
        changedTouches: [touch(400, 600)],
        bubbles: true,
      }),
    );
    window.dispatchEvent(
      new TouchEvent("touchend", {
        touches: [],
        changedTouches: [touch(400, 200)],
        bubbles: true,
      }),
    );
  });
  await expect(welcomeText(page)).toBeVisible();
});

test("step buttons jump straight to a stage", async ({ page }) => {
  await openLanding(page);
  await page.getByRole("button", { name: "Everyone" }).click();

  const carousel = page.getByRole("region", { name: "Image carousel" });
  const empty = page.getByText("No one has a cover photo yet.");
  await expect(carousel.or(empty)).toBeVisible();
  await expect(page.getByRole("button", { name: "Everyone" })).toHaveAttribute(
    "aria-current",
    "step",
  );
});

test("reduced motion still changes stage", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openLanding(page);

  await page.locator(".landing").click({ position: { x: 40, y: 320 } });
  await expect(welcomeText(page)).toBeVisible({ timeout: 2000 });
});

test("hidden people links point at encoded person routes", async ({ page }) => {
  await openLanding(page);
  const links = page.locator(".landing-people-nav a");
  const count = await links.count();
  for (let index = 0; index < count; index += 1) {
    await expect(links.nth(index)).toHaveAttribute("href", /^\/people\/[^/]+$/);
  }
});

test("opening the front carousel card with Enter goes to that person", async ({
  page,
}) => {
  await openLanding(page);
  await page.getByRole("button", { name: "Everyone" }).click();

  const carousel = page.getByRole("region", { name: "Image carousel" });
  await expect(carousel).toBeVisible();
  await carousel.focus();
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/people\/[^/]+$/, { timeout: 15_000 });
});

test("landing passes axe without serious or critical violations", async ({
  page,
}) => {
  await openLanding(page);
  const results = await new AxeBuilder({ page }).analyze();
  const blocking = results.violations.filter(
    (violation) =>
      violation.impact === "serious" || violation.impact === "critical",
  );
  expect(blocking).toEqual([]);
});
