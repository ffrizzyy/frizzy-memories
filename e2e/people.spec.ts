import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PERSON = "/people/seed-eka";

test("person page shows the deck, memories and a back link", async ({
  page,
}) => {
  const response = await page.goto(PERSON);
  expect(response?.status()).toBe(200);

  await expect(page.getByRole("heading", { level: 1, name: "Eka" })).toBeVisible();
  await expect(page.getByText("Grandmother")).toBeVisible();
  await expect(
    page.getByText("Always had something cooking for everyone."),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Memories" })).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Eka", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Highlights" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "All photos" })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Notes for Eka" }),
  ).toBeVisible();

  await expect(page.getByRole("region", { name: "Card stack" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Previous photo" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Next photo" })).toBeVisible();

  await expect(page.locator(".person-timeline-item")).toHaveCount(3);
  await expect(page.locator("header")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Back/ })).toHaveAttribute(
    "href",
    "/",
  );
});

test("tapping the front card opens that memory", async ({ page }) => {
  await page.goto(PERSON);
  await page.getByRole("button", { name: "Pause rotation" }).click();
  await expect(
    page.getByRole("button", { name: "Play rotation" }),
  ).toBeVisible();
  // Let an autoplay shift that was already in flight settle before clicking.
  await page.waitForTimeout(800);

  // Dispatch on the front slot directly: the 3D stack can otherwise put
  // another card's element under the pointer at any given coordinate.
  await page
    .locator(".card-swap-slot[data-front]")
    .evaluate((el) => (el as HTMLElement).click());

  await expect(page).toHaveURL(/\/m\/seedmemory/, { timeout: 15_000 });
});

test("manual navigation stops the rotation", async ({ page }) => {
  await page.goto(PERSON);
  await expect(
    page.getByRole("button", { name: "Pause rotation" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Next photo" }).click();

  const play = page.getByRole("button", { name: "Play rotation" });
  await expect(play).toBeVisible();
  await expect(play).toHaveAttribute("aria-pressed", "false");
});

test("reduced motion disables deck rotation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(PERSON);

  const play = page.getByRole("button", { name: "Play rotation" });
  await expect(play).toBeVisible();
  await expect(play).toBeDisabled();
});

test("unknown person slugs return a real 404", async ({ page }) => {
  for (const slug of ["no-such-person", "Not_A_Slug!"]) {
    const response = await page.goto(`/people/${encodeURIComponent(slug)}`);
    expect(response?.status(), slug).toBe(404);
    await expect(
      page.getByRole("heading", { name: "This page does not exist" }),
    ).toBeVisible();
  }
});

test("person page passes axe without serious or critical violations", async ({
  page,
}) => {
  await page.goto(PERSON);
  const results = await new AxeBuilder({ page }).analyze();
  const blocking = results.violations.filter(
    (violation) =>
      violation.impact === "serious" || violation.impact === "critical",
  );
  expect(blocking).toEqual([]);
});
