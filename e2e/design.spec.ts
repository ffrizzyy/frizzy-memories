import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("gallery route has no serious or critical axe violations", async ({
  page,
}) => {
  await page.goto("/dev/gallery");
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter(
    (violation) =>
      violation.impact === "serious" || violation.impact === "critical",
  );
  expect(serious).toEqual([]);
});

test("language toggle persists across reload", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");

  await page
    .getByRole("button", { name: "Switch language" })
    .click();

  await expect(page.locator("html")).toHaveAttribute("lang", "id", {
    timeout: 15_000,
  });
  await expect(
    page.getByRole("button", { name: "Ganti bahasa" }),
  ).toBeVisible({ timeout: 15_000 });

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "id");
});

test("reduced motion removes transitions", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/dev/gallery");

  const durations = await page
    .getByRole("button", { name: "Primary" })
    .evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        transition: style.transitionDuration,
        animation: style.animationDuration,
      };
    });

  const maxSeconds = Math.max(
    ...durations.transition
      .split(",")
      .map((value) => parseFloat(value)),
  );
  expect(maxSeconds).toBeLessThan(0.05);
});
