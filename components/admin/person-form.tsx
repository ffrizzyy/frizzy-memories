"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import {
  Field,
  SectionTitle,
  cardClass,
  inputClass,
} from "@/components/admin/form";
import type { Person } from "@/lib/db/people";
import { savePerson } from "@/lib/people/actions";
import {
  initialPersonFormState,
  type PersonFormState,
} from "@/lib/people/form";

export type CoverOption = {
  id: string;
  url: string;
  label: string;
};

export function PersonForm({
  person,
  coverCandidates = [],
}: {
  person?: Person;
  coverCandidates?: CoverOption[];
}) {
  const [state, formAction, pending] = useActionState<
    PersonFormState,
    FormData
  >(savePerson, initialPersonFormState);
  const errorOf = (name: string) => state.fieldErrors?.[name]?.[0];

  return (
    <form
      action={formAction}
      className="flex w-full max-w-2xl flex-col gap-[var(--space-4)]"
    >
      {person ? <input type="hidden" name="id" value={person.id} /> : null}

      <section className={cardClass}>
        <SectionTitle
          title="Basics"
          hint="A name, and how you know them in at least one language."
        />
        <Field label="Name" name="name" error={errorOf("name")}>
          <input
            id="name"
            name="name"
            required
            maxLength={120}
            defaultValue={person?.name ?? ""}
            className={inputClass}
            placeholder="Bude Sri"
          />
        </Field>
        <div className="grid gap-[var(--space-3)] sm:grid-cols-2">
          <Field
            label="Relation — English"
            name="relationEn"
            error={errorOf("relationEn")}
          >
            <input
              id="relationEn"
              name="relationEn"
              defaultValue={person?.relationEn ?? ""}
              className={inputClass}
              placeholder="Aunt"
            />
          </Field>
          <Field
            label="Relation — Indonesian"
            name="relationId"
            error={errorOf("relationId")}
          >
            <input
              id="relationId"
              name="relationId"
              defaultValue={person?.relationId ?? ""}
              className={inputClass}
              placeholder="Bibi"
            />
          </Field>
        </div>
      </section>

      <section className={cardClass}>
        <SectionTitle
          title="A few words"
          hint="Optional, and shown at the top of the person's page."
        />
        <div className="grid gap-[var(--space-3)] sm:grid-cols-2">
          <Field label="Intro — English" name="introEn" error={errorOf("introEn")}>
            <textarea
              id="introEn"
              name="introEn"
              rows={4}
              defaultValue={person?.introEn ?? ""}
              className={`${inputClass} py-[var(--space-2)]`}
            />
          </Field>
          <Field
            label="Intro — Indonesian"
            name="introId"
            error={errorOf("introId")}
          >
            <textarea
              id="introId"
              name="introId"
              rows={4}
              defaultValue={person?.introId ?? ""}
              className={`${inputClass} py-[var(--space-2)]`}
            />
          </Field>
        </div>
      </section>

      <section className={cardClass}>
        <SectionTitle
          title="Cover photo"
          hint="The thumbnail on the landing carousel. Only listed people with a cover appear there."
        />
        {coverCandidates.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">
            {person
              ? "No published photo memories for this person yet. Add one to pick a cover."
              : "Save this person first, then add a photo memory to choose a cover."}
          </p>
        ) : (
          <fieldset className="flex flex-col gap-[var(--space-2)]">
            <legend className="sr-only">Cover photo</legend>
            <div className="grid grid-cols-2 gap-[var(--space-2)] sm:grid-cols-4">
              <label className="flex cursor-pointer flex-col items-center gap-[var(--space-1)] rounded-[var(--radius-sm)] border border-[var(--text-muted)]/30 p-[var(--space-2)] text-xs has-[:checked]:border-[var(--accent)]">
                <input
                  type="radio"
                  name="coverMediaId"
                  value=""
                  defaultChecked={!person?.coverMediaId}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                No cover
              </label>
              {coverCandidates.map((option) => (
                <label
                  key={option.id}
                  className="flex cursor-pointer flex-col items-center gap-[var(--space-1)] rounded-[var(--radius-sm)] border border-[var(--text-muted)]/30 p-[var(--space-2)] has-[:checked]:border-[var(--accent)]"
                >
                  <input
                    type="radio"
                    name="coverMediaId"
                    value={option.id}
                    defaultChecked={person?.coverMediaId === option.id}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element -- remote bucket thumbs, not next/image assets */}
                  <img
                    src={option.url}
                    alt=""
                    loading="lazy"
                    className="h-20 w-full rounded-[var(--radius-sm)] object-cover"
                  />
                  <span className="line-clamp-1 w-full text-center text-xs text-[var(--text-muted)]">
                    {option.label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
      </section>

      <section className={cardClass}>
        <label className="flex cursor-pointer items-start gap-[var(--space-3)]">
          <input
            type="checkbox"
            name="unlisted"
            defaultChecked={person?.unlisted ?? false}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--accent)]"
          />
          <span className="flex flex-col gap-[var(--space-1)]">
            <span className="text-sm font-medium">Hide from the public list</span>
            <span className="text-xs text-[var(--text-muted)]">
              The person&rsquo;s page still opens from a direct link.
            </span>
          </span>
        </label>
      </section>

      <details className={cardClass}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm font-semibold">
          Advanced
        </summary>
        <div className="flex flex-col gap-[var(--space-3)] pt-[var(--space-1)]">
          <Field
            label="Slug"
            name="slug"
            error={errorOf("slug")}
            hint="Lowercase letters, digits and hyphens. Leave empty to derive it from the name."
          >
            <input
              id="slug"
              name="slug"
              maxLength={80}
              defaultValue={person?.slug ?? ""}
              className={inputClass}
              placeholder="bude-sri"
            />
          </Field>
          <Field
            label="Sort order"
            name="sort"
            error={errorOf("sort")}
            hint="Lower numbers show first on the public list."
          >
            <input
              id="sort"
              name="sort"
              type="number"
              step={1}
              defaultValue={person?.sort ?? 0}
              className={`${inputClass} sm:w-32`}
            />
          </Field>
        </div>
      </details>

      <div className="flex flex-wrap items-center gap-[var(--space-3)]">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : person ? "Save changes" : "Create person"}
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
