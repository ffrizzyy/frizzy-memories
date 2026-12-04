export type LandingPersonRow = {
  slug: string;
  name: string;
  relation: string | null;
  coverKey: string | null;
};

export type LandingCarouselItem = {
  slug: string;
  src: string;
  title: string;
  subtitle?: string;
};

export function toCarouselItems(
  rows: LandingPersonRow[],
  urlFor: (key: string) => string | null,
): LandingCarouselItem[] {
  return rows.flatMap((person) => {
    const src = person.coverKey ? urlFor(person.coverKey) : null;
    if (!src) return [];
    return [{ slug: person.slug, src, title: person.name, subtitle: person.relation ?? undefined }];
  });
}
