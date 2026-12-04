import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("unknown share ids return a real 404", async ({ page }) => {
  for (const shareId of ["222222222222", "not-a-share-id"]) {
    const response = await page.goto(`/m/${shareId}`);
    expect(response?.status(), shareId).toBe(404);
    await expect(
      page.getByRole("heading", { name: "This page does not exist" }),
    ).toBeVisible();
  }
});

test("timeline renders year headings or the empty state", async ({ page }) => {
  const response = await page.goto("/timeline");
  expect(response?.status()).toBe(200);
  await expect(
    page.getByRole("heading", { level: 1, name: "Timeline" }),
  ).toBeVisible();

  const years = page.getByRole("heading", { level: 2 });
  if ((await years.count()) === 0) {
    await expect(page.getByText("No memories have been shared yet.")).toBeVisible();
  } else {
    for (let index = 0; index < (await years.count()); index += 1) {
      await expect(years.nth(index)).toHaveText(/^\d{4}$/);
    }
  }
});

test("search shows the form and hint, then the empty state", async ({ page }) => {
  await page.goto("/search");
  await expect(page.getByRole("heading", { name: "Search" })).toBeVisible();
  await expect(page.getByText("Type something to start searching.")).toBeVisible();

  await page.getByLabel("Words").fill("no-such-memory-marker-xyz");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("Nothing matched. Try another word or filter.")).toBeVisible();
  await expect(page).toHaveURL(/q=no-such-memory-marker-xyz/);
});

test("search filters survive pagination-free navigation and unknown tags are empty", async ({
  page,
}) => {
  await page.goto("/search?tag=no-such-tag");
  await expect(page.getByText("Nothing matched. Try another word or filter.")).toBeVisible();
  await expect(page.getByLabel("Tag")).toHaveValue("no-such-tag");
});

test("timeline and search pass axe without serious or critical violations", async ({
  page,
}) => {
  for (const path of ["/timeline", "/search"]) {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).analyze();
    const blocking = results.violations.filter(
      (violation) => violation.impact === "serious" || violation.impact === "critical",
    );
    expect(blocking, path).toEqual([]);
  }
});
