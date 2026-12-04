"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createPerson, deletePerson, updatePerson } from "@/lib/db/people";
import { personFormResult, type PersonFormState } from "@/lib/people/form";
import { requireOwner, UnauthorizedError } from "@/lib/require-owner";

function isUniqueViolation(cause: unknown): boolean {
  return (
    typeof cause === "object" &&
    cause !== null &&
    "code" in cause &&
    (cause as { code?: unknown }).code === "23505"
  );
}

const slugTaken: PersonFormState = {
  status: "error",
  message: "Check the highlighted fields.",
  fieldErrors: { slug: ["this slug is already used"] },
};

export async function savePerson(
  _previous: PersonFormState,
  formData: FormData,
): Promise<PersonFormState> {
  try {
    await requireOwner();
  } catch (cause) {
    if (cause instanceof UnauthorizedError) {
      return { status: "error", message: "Not authorized." };
    }
    throw cause;
  }

  const result = personFormResult(formData);
  if (!result.ok) {
    return {
      status: "error",
      message: "Check the highlighted fields.",
      fieldErrors: result.fieldErrors,
    };
  }

  const input = result.input;

  if (result.id) {
    let updated;
    try {
      updated = await updatePerson(result.id, input);
    } catch (cause) {
      if (isUniqueViolation(cause)) return slugTaken;
      throw cause;
    }
    if (!updated) return { status: "error", message: "Person not found." };
    revalidatePath("/admin/people");
    revalidatePath(`/admin/people/${result.id}`);
    return { status: "saved", message: "Saved." };
  }

  let created;
  try {
    created = await createPerson(input);
  } catch (cause) {
    if (isUniqueViolation(cause)) return slugTaken;
    throw cause;
  }
  revalidatePath("/admin/people");
  redirect(`/admin/people/${created.id}`);
}

export type PersonActionResult = { ok: true } | { ok: false; error: string };

export async function removePerson(id: string): Promise<PersonActionResult> {
  try {
    await requireOwner();
  } catch (cause) {
    if (cause instanceof UnauthorizedError) {
      return { ok: false, error: "Not authorized." };
    }
    throw cause;
  }

  if (!(await deletePerson(id))) {
    return { ok: false, error: "Person not found." };
  }
  revalidatePath("/admin/people");
  revalidatePath("/admin");
  return { ok: true };
}
