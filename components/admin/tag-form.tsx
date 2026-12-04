"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/admin/form";
import type { Tag } from "@/lib/db/tags";
import { saveTag } from "@/lib/tags/actions";
import {
  initialTagFormState,
  type TagFormState,
} from "@/lib/tags/form";

export function TagForm({ tag }: { tag?: Tag }) {
  const [state, formAction, pending] = useActionState<TagFormState, FormData>(
    saveTag,
    initialTagFormState,
  );
  const errorOf = (name: string) => state.fieldErrors?.[name]?.[0];
  const key = tag?.id ?? "new";
  const idFor = (name: string) => `${name}-${key}`;

  return (
    <form action={formAction} className="flex flex-col gap-[var(--space-3)]">
      {tag ? <input type="hidden" name="id" value={tag.id} /> : null}

      <div className="grid gap-[var(--space-3)] sm:grid-cols-2">
        <Field
          label="Label — English"
          name="labelEn"
          id={idFor("labelEn")}
          error={errorOf("labelEn")}
        >
          <input
            id={idFor("labelEn")}
            name="labelEn"
            defaultValue={tag?.labelEn ?? ""}
            className={inputClass}
            placeholder="Childhood"
          />
        </Field>
        <Field
          label="Label — Indonesian"
          name="labelId"
          id={idFor("labelId")}
          error={errorOf("labelId")}
        >
          <input
            id={idFor("labelId")}
            name="labelId"
            defaultValue={tag?.labelId ?? ""}
            className={inputClass}
            placeholder="Masa kecil"
          />
        </Field>
      </div>

      <details className="rounded-[var(--radius-sm)]">
        <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm text-[var(--text-muted)]">
          Advanced
        </summary>
        <div className="pt-[var(--space-2)]">
          <Field
            label="Slug"
            name="slug"
            id={idFor("slug")}
            error={errorOf("slug")}
            hint="Lowercase letters, digits and hyphens. Leave empty to derive it from the label."
          >
            <input
              id={idFor("slug")}
              name="slug"
              maxLength={80}
              defaultValue={tag?.slug ?? ""}
              className={inputClass}
              placeholder="childhood"
            />
          </Field>
        </div>
      </details>

      <div className="flex flex-wrap items-center gap-[var(--space-3)]">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : tag ? "Save" : "Add tag"}
        </Button>
        {state.status === "error" && state.message ? (
          <p role="alert" className="text-sm text-[var(--accent-2)]">
            {state.message}
          </p>
        ) : null}
        {state.status === "saved" ? (
          <p role="status" className="text-sm text-[var(--accent)]">
            {state.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}
