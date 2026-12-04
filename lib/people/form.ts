import { personInputSchema, type PersonInput } from "@/lib/db/schemas";
import { slugify } from "@/lib/slug";

export type PersonFormState = {
  status: "idle" | "saved" | "error";
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export const initialPersonFormState: PersonFormState = { status: "idle" };

function text(formData: FormData, name: string): string | null {
  const value = formData.get(name);
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export type PersonFormResult =
  | { ok: true; id: string | null; input: PersonInput }
  | { ok: false; fieldErrors: Record<string, string[] | undefined> };

export function personFormResult(formData: FormData): PersonFormResult {
  const idRaw = formData.get("id");
  const id = typeof idRaw === "string" && idRaw.length > 0 ? idRaw : null;
  const name = text(formData, "name") ?? "";
  const slug = text(formData, "slug") ?? slugify(name);
  const sortRaw = formData.get("sort");
  const sort =
    typeof sortRaw === "string" && sortRaw.trim() !== ""
      ? Number(sortRaw)
      : 0;

  const coverRaw = formData.get("coverMediaId");
  const coverMediaId =
    typeof coverRaw === "string" && coverRaw.trim() !== ""
      ? coverRaw.trim()
      : null;

  const parsed = personInputSchema.safeParse({
    slug,
    name,
    relationEn: text(formData, "relationEn"),
    relationId: text(formData, "relationId"),
    introEn: text(formData, "introEn"),
    introId: text(formData, "introId"),
    coverMediaId,
    unlisted: formData.get("unlisted") === "on",
    sort: Number.isInteger(sort) ? sort : Number.NaN,
  });

  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors as Record<
      string,
      string[] | undefined
    >;
    if (!slug) {
      fieldErrors.slug = ["slug is required (the name has no Latin letters)"];
    }
    return { ok: false, fieldErrors };
  }

  return { ok: true, id, input: parsed.data };
}
