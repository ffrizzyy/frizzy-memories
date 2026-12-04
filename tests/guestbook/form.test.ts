import { describe, expect, it } from "vitest";
import {
  guestbookFormSchema,
  initialGuestbookFormState,
  readText,
} from "@/lib/guestbook/form";

describe("guestbookFormSchema", () => {
  it("accepts a normal message and trims the edges", () => {
    const parsed = guestbookFormSchema.parse({
      name: "  Dewi  ",
      message: "  Two lines\nkept inside.  ",
    });
    expect(parsed.name).toBe("Dewi");
    expect(parsed.message).toBe("Two lines\nkept inside.");
  });

  it("rejects empty or whitespace-only fields", () => {
    const empty = guestbookFormSchema.safeParse({ name: " ", message: "" });
    expect(empty.success).toBe(false);
    if (!empty.success) {
      expect(empty.error.flatten().fieldErrors.name).toBeDefined();
      expect(empty.error.flatten().fieldErrors.message).toBeDefined();
    }
  });

  it("caps the name at 60 and the message at 500 characters", () => {
    expect(
      guestbookFormSchema.safeParse({
        name: "a".repeat(60),
        message: "b".repeat(500),
      }).success,
    ).toBe(true);
    expect(
      guestbookFormSchema.safeParse({
        name: "a".repeat(61),
        message: "ok",
      }).success,
    ).toBe(false);
    expect(
      guestbookFormSchema.safeParse({
        name: "ok",
        message: "b".repeat(501),
      }).success,
    ).toBe(false);
  });

  it("starts idle", () => {
    expect(initialGuestbookFormState.status).toBe("idle");
  });
});

describe("readText", () => {
  it("returns strings from FormData and empty text otherwise", () => {
    const formData = new FormData();
    formData.set("name", "Dewi");
    expect(readText(formData, "name")).toBe("Dewi");
    expect(readText(formData, "missing")).toBe("");
  });
});
