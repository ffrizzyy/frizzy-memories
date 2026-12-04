import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  AUDIO_MAX_BYTES,
  IMAGE_STORED_MAX_BYTES,
  canAcceptUpload,
} from "@/lib/media/limits";
import { planUploads } from "@/lib/media/upload-plan";
import { requireOwner, UnauthorizedError } from "@/lib/require-owner";
import { neonStorageFromEnv } from "@/lib/storage/neon";

const uploadSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("image"),
    memoryId: z.uuid(),
    imageBytes: z.number().int().positive().max(IMAGE_STORED_MAX_BYTES),
    thumbBytes: z.number().int().positive().max(IMAGE_STORED_MAX_BYTES),
  }),
  z.object({
    kind: z.literal("audio"),
    memoryId: z.uuid(),
    contentType: z.string().min(1).max(100),
    bytes: z.number().int().positive().max(AUDIO_MAX_BYTES),
  }),
]);

export async function POST(request: Request) {
  try {
    await requireOwner();
  } catch (cause) {
    if (cause instanceof UnauthorizedError) {
      return Response.json({ error: "unauthorized" }, { status: 401 });
    }
    throw cause;
  }

  const body = await request.json().catch(() => null);
  const parsed = uploadSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "invalid upload request" }, { status: 400 });
  }

  const plan = planUploads(parsed.data, randomUUID());
  if (!plan.ok) {
    return Response.json(
      { error: "unsupported audio content type" },
      { status: 415 },
    );
  }

  const storage = neonStorageFromEnv();
  const usage = await storage.usage();
  if (!canAcceptUpload(usage.bytes, plan.incomingBytes)) {
    return Response.json({ error: "storage budget reached" }, { status: 409 });
  }

  const uploads = await Promise.all(
    plan.uploads.map(async (upload) => ({
      key: upload.key,
      contentType: upload.contentType,
      url: await storage.putSignedUrl(
        upload.key,
        upload.contentType,
        upload.maxBytes,
      ),
      publicUrl: storage.publicUrl(upload.key),
    })),
  );
  return Response.json({ uploads });
}
