"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  adminGetMemory,
  createMemory,
  deleteMemory,
  updateMemory,
} from "@/lib/db/memories";
import { memoryFormResult, type MemoryFormState } from "@/lib/memories/form";
import { requireOwner, UnauthorizedError } from "@/lib/require-owner";
import { neonStorageFromEnv } from "@/lib/storage/neon";

export async function saveMemory(
  _previous: MemoryFormState,
  formData: FormData,
): Promise<MemoryFormState> {
  try {
    await requireOwner();
  } catch (cause) {
    if (cause instanceof UnauthorizedError) {
      return { status: "error", message: "Not authorized." };
    }
    throw cause;
  }

  const result = memoryFormResult(formData);
  if (!result.ok) {
    return {
      status: "error",
      message: "Check the highlighted fields.",
      fieldErrors: result.fieldErrors,
    };
  }

  if (result.id) {
    const updated = await updateMemory(result.id, result.input);
    if (!updated) return { status: "error", message: "Memory not found." };
    revalidatePath("/admin/memories");
    revalidatePath(`/admin/memories/${result.id}`);
    return { status: "saved", message: "Saved." };
  }

  await createMemory(result.input, result.memoryId);
  revalidatePath("/admin/memories");
  redirect(`/admin/memories/${result.memoryId}`);
}

export async function removeMemory(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireOwner();
  } catch (cause) {
    if (cause instanceof UnauthorizedError) {
      return { ok: false, error: "Not authorized." };
    }
    throw cause;
  }

  const memory = await adminGetMemory(id);
  if (!(await deleteMemory(id))) {
    return { ok: false, error: "Memory not found." };
  }

  if (memory) {
    try {
      const storage = neonStorageFromEnv();
      const keys = memory.media.flatMap((row) =>
        [row.storageKey, row.thumbKey].filter(
          (key): key is string => typeof key === "string" && key.length > 0,
        ),
      );
      await Promise.all(keys.map((key) => storage.delete(key)));
    } catch {
      // The weekly orphan sweep removes anything left behind.
    }
  }

  revalidatePath("/admin/memories");
  return { ok: true };
}
