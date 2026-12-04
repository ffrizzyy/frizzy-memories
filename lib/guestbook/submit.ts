"use server";

import { headers } from "next/headers";
import { env } from "@/lib/env";
import {
  countRateEvents,
  countSiteRateEvents,
  createGuestbookEntry,
  recordRateEvent,
} from "@/lib/db/guestbook";
import { getPersonBySlug } from "@/lib/db/people";
import { getLangDict } from "@/lib/i18n/server";
import {
  guestbookFormSchema,
  readText,
  type GuestbookFormState,
} from "./form";
import { hashIp, verifyFormToken } from "./hash";
import {
  GUESTBOOK_SCOPE,
  decideRateLimit,
  rateWindows,
} from "./rate-limit";

function clientIp(headerStore: Headers): string {
  const forwarded = headerStore.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first || headerStore.get("x-real-ip")?.trim() || "unknown";
}

export async function submitGuestbook(
  _previous: GuestbookFormState,
  formData: FormData,
): Promise<GuestbookFormState> {
  const { dict } = await getLangDict();
  const labels = dict.guestbook;

  // Honeypot: pretend it worked so the bot has nothing to tune.
  if (readText(formData, "website").trim() !== "") {
    return { status: "sent", message: labels.thankYou };
  }

  const token = verifyFormToken(
    {
      ts: readText(formData, "ts"),
      sig: readText(formData, "sig"),
    },
    env.FORM_SIGN_SECRET,
    Date.now(),
  );
  if (token !== "ok") {
    return {
      status: "error",
      message: token === "too_fast" ? labels.tooFast : labels.error,
    };
  }

  const parsed = guestbookFormSchema.safeParse({
    name: readText(formData, "name"),
    message: readText(formData, "message"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: labels.invalid,
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const person = await getPersonBySlug(readText(formData, "person"));
  if (!person) {
    return { status: "error", message: labels.error };
  }

  const ipHash = hashIp(clientIp(await headers()), env.GUEST_HASH_SALT);
  const { hourStart, dayStart } = rateWindows(Date.now());
  const [perIpLastHour, perIpLastDay, siteLastDay] = await Promise.all([
    countRateEvents(ipHash, GUESTBOOK_SCOPE, hourStart),
    countRateEvents(ipHash, GUESTBOOK_SCOPE, dayStart),
    countSiteRateEvents(GUESTBOOK_SCOPE, dayStart),
  ]);

  if (
    decideRateLimit({ perIpLastHour, perIpLastDay, siteLastDay }) !== "allowed"
  ) {
    return { status: "error", message: labels.rateLimited };
  }

  await createGuestbookEntry({
    personId: person.id,
    name: parsed.data.name,
    message: parsed.data.message,
    ipHash,
  });
  await recordRateEvent(ipHash, GUESTBOOK_SCOPE);

  return { status: "sent", message: labels.thankYou };
}
