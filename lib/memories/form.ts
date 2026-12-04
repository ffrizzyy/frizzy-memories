import {
  datePrecisionSchema,
  memoryInputSchema,
  memoryTypeSchema,
  uuidSchema,
  type MemoryInput,
} from "@/lib/db/schemas";

export type MemoryFormState = {
  status: "idle" | "saved" | "error";
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export const initialMemoryFormState: MemoryFormState = { status: "idle" };

function text(formData: FormData, name: string): string | null {
  const value = formData.get(name);
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function listOf(formData: FormData, name: string): string[] {
  return formData
    .getAll(name)
    .filter((value): value is string => typeof value === "string");
}

export function normalizeOccurredOn(
  occurredOn: string,
  precision: "day" | "month" | "year",
): string {
  if (precision === "year" && /^\d{4}-\d{2}-\d{2}$/.test(occurredOn)) {
    return `${occurredOn.slice(0, 4)}-01-01`;
  }
  if (precision === "month" && /^\d{4}-\d{2}-\d{2}$/.test(occurredOn)) {
    return `${occurredOn.slice(0, 7)}-01`;
  }
  return occurredOn;
}

type MediaRows = { media: unknown[] } | { error: string };

function readMedia(formData: FormData): MediaRows {
  const raw = formData.get("media");
  if (typeof raw !== "string" || raw.trim().length === 0) return { media: [] };
  if (raw.length > 100_000) return { error: "media data is too large" };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { error: "media data is invalid" };
  }
  if (!Array.isArray(parsed)) return { error: "media data is invalid" };
  return { media: parsed };
}

export type MemoryFormResult =
  | { ok: true; id: string | null; memoryId: string; input: MemoryInput }
  | { ok: false; fieldErrors: Record<string, string[] | undefined> };

export function memoryFormResult(formData: FormData): MemoryFormResult {
  const idRaw = formData.get("id");
  const id = typeof idRaw === "string" && idRaw.trim().length > 0 ? idRaw.trim() : null;
  const memoryIdRaw = formData.get("memoryId");
  const memoryId = typeof memoryIdRaw === "string" ? memoryIdRaw.trim() : "";

  const targetId = id ?? memoryId;
  if (!uuidSchema.safeParse(targetId).success) {
    return {
      ok: false,
      fieldErrors: {
        memoryId: ["this memory id is invalid, reload the page and try again"],
      },
    };
  }

  const typeParsed = memoryTypeSchema.safeParse(formData.get("type"));
  if (!typeParsed.success) {
    return { ok: false, fieldErrors: { type: ["choose a memory type"] } };
  }
  const precisionParsed = datePrecisionSchema.safeParse(
    formData.get("datePrecision"),
  );
  const datePrecision = precisionParsed.success ? precisionParsed.data : "day";

  const occurredOn = normalizeOccurredOn(
    text(formData, "occurredOn") ?? "",
    datePrecision,
  );

  const mediaResult = readMedia(formData);
  if ("error" in mediaResult) {
    return { ok: false, fieldErrors: { media: [mediaResult.error] } };
  }

  const parsed = memoryInputSchema.safeParse({
    type: typeParsed.data,
    titleEn: text(formData, "titleEn"),
    titleId: text(formData, "titleId"),
    bodyEn: text(formData, "bodyEn"),
    bodyId: text(formData, "bodyId"),
    occurredOn,
    datePrecision,
    published: formData.get("published") === "on",
    personIds: listOf(formData, "personIds"),
    tagIds: listOf(formData, "tagIds"),
    media: mediaResult.media,
  });

  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: parsed.error.flatten().fieldErrors as Record<
        string,
        string[] | undefined
      >,
    };
  }

  return { ok: true, id, memoryId: targetId, input: parsed.data };
}
