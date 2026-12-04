import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const NOINDEX_HEADER = "noindex, nofollow, noarchive, noimageindex";

test("placeholder page loads", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(/FFrizzy's Mindfreeze/i);
});

test("noindex header is present on every route", async ({ request }) => {
  for (const path of ["/", "/robots.txt", "/api/health", "/does-not-exist"]) {
    const response = await request.get(path);
    expect(response.headers()["x-robots-tag"], path).toBe(NOINDEX_HEADER);
  }
});

test("root layout renders robots meta", async ({ page }) => {
  await page.goto("/");
  const content = await page.locator('meta[name="robots"]').getAttribute("content");
  expect(content).toContain("noindex");
  expect(content).toContain("nofollow");
});

test("robots.txt allows crawling but disallows admin and api", async ({ request }) => {
  const response = await request.get("/robots.txt");
  const body = await response.text();
  expect(body).toContain("Allow: /");
  expect(body).toContain("Disallow: /admin");
  expect(body).not.toMatch(/Disallow: \/\s*$/m);
});

test("security headers are present on a page route", async ({ request }) => {
  const response = await request.get("/");
  const headers = response.headers();
  expect(headers["strict-transport-security"]).toContain("max-age=63072000");
  expect(headers["strict-transport-security"]).toContain("includeSubDomains");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["content-security-policy"]).toContain("default-src 'self'");
  expect(headers["content-security-policy"]).toContain(
    "frame-src https://www.youtube-nocookie.com",
  );
});

test("permissions policy locks camera and microphone by default", async ({ request }) => {
  const response = await request.get("/");
  expect(response.headers()["permissions-policy"]).toBe("camera=(), geolocation=(), microphone=()");
});

test("permissions policy allows microphone only under /admin", async ({ request }) => {
  const response = await request.get("/admin");
  expect(response.headers()["permissions-policy"]).toBe(
    "camera=(), geolocation=(), microphone=(self)",
  );
});

test("health endpoint answers with a JSON envelope", async ({ request }) => {
  const response = await request.get("/api/health");
  const body = (await response.json()) as { status: string; db: boolean };
  expect([200, 503]).toContain(response.status());
  expect(typeof body.status).toBe("string");
  expect(typeof body.db).toBe("boolean");
});

test("axe reports no serious or critical violations on the placeholder", async ({ page }) => {
  await page.goto("/");
  const results = await new AxeBuilder({ page }).analyze();
  const blocking = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(blocking).toEqual([]);
});
