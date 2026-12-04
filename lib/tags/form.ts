import { tagInputSchema, type TagInput } from "@/lib/db/schemas";
import { slugify } from "@/lib/slug";

export type TagFormState = {
  status: "idle" | "saved" | "error";
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export const initialTagFormState: TagFormState = { status: "idle" };

function text(formData: FormData, name: string): string | null {
  const value = formData.get(name);
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export type TagFormResult =
  | { ok: true; id: string | null; input: TagInput }
  | { ok: false; fieldErrors: Record<string, string[] | undefined> };

export function tagFormResult(formData: FormData): TagFormResult {
  const idRaw = formData.get("id");
  const id = typeof idRaw === "string" && idRaw.length > 0 ? idRaw : null;
  const labelEn = text(formData, "labelEn");
  const labelId = text(formData, "labelId");
  const slug = text(formData, "slug") ?? slugify(labelEn ?? labelId ?? "");

  const parsed = tagInputSchema.safeParse({ slug, labelEn, labelId });
  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors as Record<
      string,
      string[] | undefined
    >;
    if (!slug) {
      fieldErrors.slug = ["slug is required (add a label with Latin letters)"];
    }
    return { ok: false, fieldErrors };
  }

  return { ok: true, id, input: parsed.data };
}
