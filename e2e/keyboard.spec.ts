import { expect, type Page, test } from "@playwright/test";

// Every interaction below uses the keyboard only; no pointer input is sent.

async function focusWithTab(
  page: Page,
  selector: string,
  { max = 25, back = false } = {},
) {
  for (let step = 0; step < max; step += 1) {
    const focused = await page.evaluate(
      (target) => document.activeElement?.matches(target) ?? false,
      selector,
    );
    if (focused) return;
    await page.keyboard.press(back ? "Shift+Tab" : "Tab");
  }
  throw new Error(`Could not reach ${selector} with Tab`);
}

test("a keyboard-only visitor can travel from the landing to a memory and back", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".landing")).toBeVisible();

  // Jump straight to the people stage with the step buttons.
  await focusWithTab(page, 'button[aria-label="Everyone"]');
  await page.keyboard.press("Enter");
  const everyone = page.getByRole("button", { name: "Everyone" });
  await expect(everyone).toHaveAttribute("aria-current", "step");

  // Arrow keys rotate the carousel and update its live region.
  await focusWithTab(page, ".circular-carousel", { max: 10, back: true });
  const live = page.locator(".circular-carousel__live");
  const slideBefore = await live.textContent();
  await page.keyboard.press("ArrowRight");
  await expect(live).not.toHaveText(slideBefore ?? "", { timeout: 2_500 });

  // The hidden people list is reachable and opens a person page.
  await focusWithTab(page, 'a[href="/people/seed-eka"]', {
    max: 10,
    back: true,
  });
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/people\/seed-eka$/, { timeout: 15_000 });
  await expect(
    page.getByRole("heading", { level: 1, name: "Eka" }),
  ).toBeVisible();

  // Arrow keys move the photo deck without a mouse.
  await focusWithTab(page, ".card-swap");
  const front = page.locator(".card-swap-slot[data-front]");
  const frontBefore = await front.getAttribute("data-swap-index");
  await page.keyboard.press("ArrowRight");
  await expect(front).not.toHaveAttribute(
    "data-swap-index",
    frontBefore ?? "",
    { timeout: 2_500 },
  );

  // Activating a control stops the rotation.
  await focusWithTab(page, 'button[aria-label="Next photo"]');
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("button", { name: "Play rotation" }),
  ).toBeVisible();

  // A memory card opens with Enter.
  await focusWithTab(page, 'a[href^="/m/"]');
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/m\/[^/]+$/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  // The header back link returns to the landing.
  await focusWithTab(page, 'header a[href="/"]');
  await page.keyboard.press("Enter");
  await expect(page.locator(".landing")).toBeVisible();
});

test("the guestbook form is reachable and fillable with the keyboard", async ({
  page,
}) => {
  await page.goto("/people/seed-eka");

  await focusWithTab(page, "#guestbook-name");
  await page.keyboard.type("Keyboard Visitor");
  await page.keyboard.press("Tab");
  await expect(page.locator("#guestbook-message")).toBeFocused();

  await page.keyboard.type("Typed without a mouse.");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Send message" }),
  ).toBeFocused();

  await expect(page.locator("#guestbook-name")).toHaveValue("Keyboard Visitor");
  await expect(page.locator("#guestbook-message")).toHaveValue(
    "Typed without a mouse.",
  );
});
