"use client";

import { useActionState } from "react";
import { Field, inputClass } from "@/components/admin/form";
import { Button } from "@/components/ui/button";
import {
  initialGuestbookFormState,
  type GuestbookFormState,
} from "@/lib/guestbook/form";
import type { FormToken } from "@/lib/guestbook/hash";
import { submitGuestbook } from "@/lib/guestbook/submit";
import type { Dict } from "@/lib/i18n";

export function GuestbookForm({
  person,
  token,
  labels,
}: {
  person: string;
  token: FormToken;
  labels: Dict["guestbook"];
}) {
  const [state, formAction, pending] = useActionState<
    GuestbookFormState,
    FormData
  >(submitGuestbook, initialGuestbookFormState);

  if (state.status === "sent") {
    return (
      <p
        role="status"
        className="rounded-[var(--radius-lg)] border border-[var(--accent)]/40 bg-[var(--surface)] p-[var(--space-4)] text-sm"
      >
        {state.message ?? labels.thankYou}
      </p>
    );
  }

  const errorOf = (name: "name" | "message") =>
    state.fieldErrors?.[name]?.[0];

  return (
    <form
      action={formAction}
      className="flex flex-col gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--text-muted)]/20 bg-[var(--surface)] p-[var(--space-4)]"
    >
      <input type="hidden" name="person" value={person} />
      <input type="hidden" name="ts" value={token.ts} />
      <input type="hidden" name="sig" value={token.sig} />

      <div
        aria-hidden="true"
        className="absolute left-[-9999px] top-auto h-px w-px overflow-hidden"
      >
        <label htmlFor="guestbook-website">Website</label>
        <input
          id="guestbook-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <Field
        label={labels.name}
        name="name"
        id="guestbook-name"
        error={errorOf("name")}
      >
        <input
          id="guestbook-name"
          name="name"
          required
          maxLength={60}
          className={inputClass}
          placeholder={labels.namePlaceholder}
        />
      </Field>

      <Field
        label={labels.message}
        name="message"
        id="guestbook-message"
        error={errorOf("message")}
      >
        <textarea
          id="guestbook-message"
          name="message"
          required
          maxLength={500}
          rows={4}
          className={`${inputClass} py-[var(--space-2)]`}
          placeholder={labels.messagePlaceholder}
        />
      </Field>

      <div className="flex flex-wrap items-center gap-[var(--space-3)]">
        <Button type="submit" disabled={pending}>
          {pending ? labels.sending : labels.submit}
        </Button>
        {state.status === "error" && state.message ? (
          <p role="alert" className="text-sm text-[var(--accent-2)]">
            {state.message}
          </p>
        ) : null}
      </div>

      <p className="text-xs text-[var(--text-muted)]">{labels.note}</p>
    </form>
  );
}
