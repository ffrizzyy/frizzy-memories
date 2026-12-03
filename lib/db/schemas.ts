import { randomInt } from "node:crypto";
import { z } from "zod";
import type { DatePrecision } from "../lang";

export const SLUG_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const SHARE_ID_REGEX = /^[2-9a-km-zA-HJ-NP-Z]{12}$/;
export const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

export const slugSchema = z.string().min(1).max(80).regex(SLUG_REGEX);
export const shareIdSchema = z.string().regex(SHARE_ID_REGEX);
export const uuidSchema = z.uuid();
export const langSchema = z.enum(["en", "id"]);
export const memoryTypeSchema = z.enum(["photo", "video", "story", "voice"]);
export const datePrecisionSchema = z.enum(["day", "month", "year"]);
export const mediaKindSchema = z.enum(["image", "audio", "youtube"]);
export const guestbookStatusSchema = z.enum(["pending", "approved", "rejected"]);

export type MemoryType = z.infer<typeof memoryTypeSchema>;
export type MediaKind = z.infer<typeof mediaKindSchema>;
export type DatePrecisionValue = z.infer<typeof datePrecisionSchema>;

const SHARE_ID_ALPHABET =
  "23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ";

export function newShareId(): string {
  let id = "";
  for (let i = 0; i < 12; i += 1) {
    id += SHARE_ID_ALPHABET[randomInt(SHARE_ID_ALPHABET.length)];
  }
  return id;
}

export function hasText(value: string | null | undefined): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

export function isFirstOfMonth(isoDate: string): boolean {
  return isoDate.slice(8, 10) === "01";
}

export function isFirstOfJanuary(isoDate: string): boolean {
  return isoDate.slice(5, 7) === "01" && isoDate.slice(8, 10) === "01";
}

export function checkDatePrecision(
  occurredOn: string,
  precision: DatePrecision,
): string | null {
  if (precision === "month" && !isFirstOfMonth(occurredOn)) {
    return "month precision stores the first of the month";
  }
  if (precision === "year" && !isFirstOfJanuary(occurredOn)) {
    return "year precision stores the first of January";
  }
  return null;
}

const nullableText = z.string().nullable().optional();

export const mediaInputSchema = z.object({
  kind: mediaKindSchema,
  storageKey: z.string().min(1).nullable().optional(),
  thumbKey: z.string().min(1).nullable().optional(),
  youtubeId: z.string().regex(YOUTUBE_ID_REGEX).nullable().optional(),
  width: z.number().int().positive().nullable().optional(),
  height: z.number().int().positive().nullable().optional(),
  bytes: z.number().int().nonnegative().nullable().optional(),
  durationS: z.number().nonnegative().nullable().optional(),
  altEn: nullableText,
  altId: nullableText,
  sort: z.number().int().default(0),
});

export type MediaInput = z.infer<typeof mediaInputSchema>;

export function checkMemoryMedia(
  type: MemoryType,
  media: Pick<MediaInput, "kind">[],
): string | null {
  const count = (kind: string) => media.filter((row) => row.kind === kind).length;

  if (type === "video" && count("youtube") !== 1) {
    return "a video memory needs exactly one youtube row";
  }
  if (type === "voice" && count("audio") !== 1) {
    return "a voice memory needs exactly one audio row";
  }
  if (type === "photo" && count("image") < 1) {
    return "a photo memory needs at least one image row";
  }
  if (type === "story" && media.length > 0) {
    return "a story memory has no media rows";
  }
  return null;
}

export const personInputSchema = z
  .object({
    slug: slugSchema,
    name: z.string().trim().min(1).max(120),
    relationEn: nullableText,
    relationId: nullableText,
    introEn: nullableText,
    introId: nullableText,
    coverMediaId: uuidSchema.nullable().optional(),
    unlisted: z.boolean().default(false),
    sort: z.number().int().default(0),
  })
  .superRefine((value, ctx) => {
    if (!hasText(value.relationEn) && !hasText(value.relationId)) {
      ctx.addIssue({
        code: "custom",
        message: "relation is needed in at least one language",
        path: ["relationEn"],
      });
    }
  });

export type PersonInput = z.input<typeof personInputSchema>;

export const memoryInputSchema = z
  .object({
    type: memoryTypeSchema,
    titleEn: nullableText,
    titleId: nullableText,
    bodyEn: nullableText,
    bodyId: nullableText,
    occurredOn: z.iso.date(),
    datePrecision: datePrecisionSchema.default("day"),
    published: z.boolean().default(true),
    personIds: z.array(uuidSchema).default([]),
    tagIds: z.array(uuidSchema).default([]),
    media: z.array(mediaInputSchema).default([]),
  })
  .superRefine((value, ctx) => {
    if (!hasText(value.titleEn) && !hasText(value.titleId)) {
      ctx.addIssue({
        code: "custom",
        message: "title is needed in at least one language",
        path: ["titleEn"],
      });
    }

    const precisionProblem = checkDatePrecision(
      value.occurredOn,
      value.datePrecision,
    );
    if (precisionProblem) {
      ctx.addIssue({
        code: "custom",
        message: precisionProblem,
        path: ["occurredOn"],
      });
    }

    const mediaProblem = checkMemoryMedia(value.type, value.media);
    if (mediaProblem) {
      ctx.addIssue({ code: "custom", message: mediaProblem, path: ["media"] });
    }

    for (const row of value.media) {
      if (row.kind === "youtube" && !row.youtubeId) {
        ctx.addIssue({
          code: "custom",
          message: "youtube rows need a youtube id",
          path: ["media"],
        });
      }
      if ((row.kind === "image" || row.kind === "audio") && !row.storageKey) {
        ctx.addIssue({
          code: "custom",
          message: `${row.kind} rows need a storage key`,
          path: ["media"],
        });
      }
      if (row.kind === "image" && !hasText(row.altEn) && !hasText(row.altId)) {
        ctx.addIssue({
          code: "custom",
          message: "image rows need alt text in at least one language",
          path: ["media"],
        });
      }
    }
  });

export type MemoryInput = z.input<typeof memoryInputSchema>;

export const tagInputSchema = z
  .object({
    slug: slugSchema,
    labelEn: nullableText,
    labelId: nullableText,
  })
  .superRefine((value, ctx) => {
    if (!hasText(value.labelEn) && !hasText(value.labelId)) {
      ctx.addIssue({
        code: "custom",
        message: "label is needed in at least one language",
        path: ["labelEn"],
      });
    }
  });

export type TagInput = z.input<typeof tagInputSchema>;

export const guestbookInputSchema = z.object({
  personId: uuidSchema.nullable().optional(),
  name: z.string().trim().min(1).max(60),
  message: z.string().trim().min(1).max(500),
  ipHash: z.string().min(1),
});

export type GuestbookInput = z.input<typeof guestbookInputSchema>;
