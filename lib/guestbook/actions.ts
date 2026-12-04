"use server";

import { revalidatePath } from "next/cache";
import {
  deleteGuestbookEntry,
  setGuestbookStatus,
} from "@/lib/db/guestbook";
import { requireOwner, UnauthorizedError } from "@/lib/require-owner";

export type GuestbookActionResult = { ok: true } | { ok: false; error: string };

async function guard(): Promise<GuestbookActionResult | null> {
  try {
    await requireOwner();
    return null;
  } catch (cause) {
    if (cause instanceof UnauthorizedError) {
      return { ok: false, error: "Not authorized." };
    }
    throw cause;
  }
}

export async function moderateGuestbook(
  id: string,
  status: "approved" | "rejected",
): Promise<GuestbookActionResult> {
  const denied = await guard();
  if (denied) return denied;

  if (!(await setGuestbookStatus(id, status))) {
    return { ok: false, error: "Message not found." };
  }
  revalidatePath("/admin/guestbook");
  revalidatePath("/admin");
  return { ok: true };
}

export async function restoreGuestbook(
  id: string,
): Promise<GuestbookActionResult> {
  const denied = await guard();
  if (denied) return denied;

  if (!(await setGuestbookStatus(id, "pending"))) {
    return { ok: false, error: "Message not found." };
  }
  revalidatePath("/admin/guestbook");
  revalidatePath("/admin");
  return { ok: true };
}

export async function removeGuestbookEntry(
  id: string,
): Promise<GuestbookActionResult> {
  const denied = await guard();
  if (denied) return denied;

  if (!(await deleteGuestbookEntry(id))) {
    return { ok: false, error: "Message not found." };
  }
  revalidatePath("/admin/guestbook");
  return { ok: true };
}
