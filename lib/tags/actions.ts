"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createTag, deleteTag, updateTag } from "@/lib/db/tags";
import { requireOwner, UnauthorizedError } from "@/lib/require-owner";
import {
  tagFormResult,
  type TagFormState,
} from "@/lib/tags/form";

function isUniqueViolation(cause: unknown): boolean {
  return (
    typeof cause === "object" &&
    cause !== null &&
    "code" in cause &&
    (cause as { code?: unknown }).code === "23505"
  );
}

const slugTaken: TagFormState = {
  status: "error",
  message: "Check the highlighted fields.",
  fieldErrors: { slug: ["this slug is already used"] },
};

export async function saveTag(
  _previous: TagFormState,
  formData: FormData,
): Promise<TagFormState> {
  try {
    await requireOwner();
  } catch (cause) {
    if (cause instanceof UnauthorizedError) {
      return { status: "error", message: "Not authorized." };
    }
    throw cause;
  }

  const result = tagFormResult(formData);
  if (!result.ok) {
    return {
      status: "error",
      message: "Check the highlighted fields.",
      fieldErrors: result.fieldErrors,
    };
  }

  if (result.id) {
    let updated;
    try {
      updated = await updateTag(result.id, result.input);
    } catch (cause) {
      if (isUniqueViolation(cause)) return slugTaken;
      throw cause;
    }
    if (!updated) return { status: "error", message: "Tag not found." };
    revalidatePath("/admin/tags");
    return { status: "saved", message: "Saved." };
  }

  try {
    await createTag(result.input);
  } catch (cause) {
    if (isUniqueViolation(cause)) return slugTaken;
    throw cause;
  }
  revalidatePath("/admin/tags");
  redirect("/admin/tags");
}

export async function removeTag(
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

  if (!(await deleteTag(id))) {
    return { ok: false, error: "Tag not found." };
  }
  revalidatePath("/admin/tags");
  return { ok: true };
}
