import { expect, test } from "@playwright/test";

const PERSON = "/people/seed-eka";

// The form signature requires the page to be open for at least three seconds.
const FILL_TIME_MS = 3_200;

test("approved messages show and pending ones stay hidden", async ({
  page,
}) => {
  await page.goto(PERSON);

  await expect(
    page.getByRole("heading", { name: "Notes for Eka" }),
  ).toBeVisible();
  await expect(page.getByText("Aunty Wati")).toBeVisible();
  await expect(
    page.getByText("Nenek selalu membuatku tersenyum. Terima kasih sudah menyimpan ini."),
  ).toBeVisible();
  await expect(page.getByText("I remember that beach day too!")).toHaveCount(0);
  await expect(
    page.getByText("Messages appear after the owner approves them."),
  ).toBeVisible();
});

test("a visitor can send a message and sees the approval note", async ({
  page,
}) => {
  await page.goto(PERSON);

  await page.getByLabel("Your name").fill(`Guest ${Date.now().toString(36)}`);
  await page
    .getByLabel("Your message")
    .fill("Loved the beach day.\nTwo lines, kept as written.");
  await page.waitForTimeout(FILL_TIME_MS);
  await page.getByRole("button", { name: "Send message" }).click();

  await expect(
    page.getByText("Thank you, it will show after approval."),
  ).toBeVisible({ timeout: 20_000 });
});

test("a filled honeypot still looks successful", async ({ page }) => {
  await page.goto(PERSON);

  await page.getByLabel("Your name").fill(`Bot ${Date.now().toString(36)}`);
  await page.getByLabel("Your message").fill("Buy cheap things now.");
  await page.locator('input[name="website"]').fill("https://spam.example");
  await page.waitForTimeout(FILL_TIME_MS);
  await page.getByRole("button", { name: "Send message" }).click();

  await expect(
    page.getByText("Thank you, it will show after approval."),
  ).toBeVisible();
});
