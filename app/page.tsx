import { Suspense } from "react";
import { connection } from "next/server";
import Landing from "@/components/landing/landing";
import { getLangDict } from "@/lib/i18n/server";
import type { Lang } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { listPeopleWithCover, type PersonCoverRow } from "@/lib/db/people";
import { toCarouselItems } from "@/lib/people/landing";
import { mediaUrl } from "@/lib/storage/url";

// Localized text and the people list are per-request data.
export const instant = false;

function toLandingRows(rows: PersonCoverRow[], lang: Lang) {
  return rows.map((row) => ({
    slug: row.slug,
    name: row.name,
    relation: pick(row.relationEn, row.relationId, lang).text || null,
    coverKey: row.coverKey,
  }));
}

async function LandingView() {
  await connection();
  const { lang, dict } = await getLangDict();
  const people = await listPeopleWithCover();
  const carousel = toCarouselItems(toLandingRows(people, lang), mediaUrl);

  return (
    <Landing
      lang={lang}
      dict={dict.landing}
      langLabel={dict.lang.toggle}
      people={people.map((person) => ({ slug: person.slug, name: person.name }))}
      carousel={carousel}
    />
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div
          style={{ position: "fixed", inset: 0, background: "#05040a" }}
          aria-hidden="true"
        />
      }
    >
      <LandingView />
    </Suspense>
  );
}
