/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { Dict } from "@/lib/i18n";

export type PersonPhotoView = {
  id: string;
  shareId: string;
  src: string;
  alt: string;
  width: number | null;
  height: number | null;
};

export function PersonMosaic({
  photos,
  dict,
}: {
  photos: PersonPhotoView[];
  dict: Dict;
}) {
  return (
    <section aria-labelledby="person-photos-all" className="person-section">
      <div className="person-section-head">
        <p className="person-eyebrow">
          {photos.length} {dict.person.photos.toLowerCase()}
        </p>
        <h2 id="person-photos-all" className="person-section-title">
          {dict.person.allPhotos}
        </h2>
      </div>

      <div className="person-mosaic">
        {photos.map((photo) => (
          <Link
            key={photo.id}
            href={`/m/${photo.shareId}`}
            className="person-mosaic-tile"
          >
            <img
              src={photo.src}
              alt={photo.alt}
              width={photo.width ?? undefined}
              height={photo.height ?? undefined}
              style={
                photo.width && photo.height
                  ? { aspectRatio: `${photo.width} / ${photo.height}` }
                  : undefined
              }
              loading="lazy"
              decoding="async"
            />
          </Link>
        ))}
      </div>
    </section>
  );
}
