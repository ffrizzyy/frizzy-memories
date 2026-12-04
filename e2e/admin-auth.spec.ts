import { expect, test } from "@playwright/test";

test("unauthenticated /admin redirects to the login page", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(
    page.getByRole("heading", { name: "Admin sign-in" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toBeVisible();
});

test("unauthenticated admin subroutes redirect to the login page", async ({
  page,
}) => {
  for (const path of [
    "/admin/memories",
    "/admin/memories/new",
    "/admin/memories/new/photo",
    "/admin/people",
    "/admin/tags",
    "/admin/guestbook",
    "/admin/search",
    "/admin/system",
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/admin\/login$/);
  }
});

test("the login page is reachable without a session", async ({ page }) => {
  const response = await page.goto("/admin/login");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Admin sign-in" })).toBeVisible();
});

test("admin upload signing returns 401 without a session", async ({ request }) => {
  const response = await request.post("/api/admin/upload-url", {
    data: {
      kind: "audio",
      memoryId: "00000000-0000-4000-8000-000000000000",
      contentType: "audio/mpeg",
      bytes: 1000,
    },
  });
  expect(response.status()).toBe(401);
  expect(await response.json()).toEqual({ error: "unauthorized" });
});
