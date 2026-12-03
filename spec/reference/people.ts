import type { CardSwapItem } from '../components/CardSwap';

export interface Person {
  slug: string;          // used in the URL: frizzy.my.id/people/<slug>
  name: string;
  relation: string;      // e.g. "Mama", "Best friend since 2012"
  intro?: string;
  cover?: string;        // thumbnail on the landing carousel; defaults to the first photo
  photos: CardSwapItem[];
}

// Put the image files in /public/photos/<slug>/ and reference them by path.
// Keep title short: it shows on the card header. alt is for screen readers.
export const people: Person[] = [
  {
    slug: 'mama',
    name: 'Mama',
    relation: 'Family',
    intro: 'Sunday lunches, long phone calls, and every trip home.',
    photos: [
      { title: 'Lebaran 2024', image: '/photos/mama/lebaran-2024.jpg', alt: 'Mama at Lebaran' },
      { title: 'Kitchen', image: '/photos/mama/kitchen.jpg', alt: 'Mama cooking' },
      { title: 'Bogor trip', image: '/photos/mama/bogor.jpg', alt: 'Mama in Bogor' }
    ]
  },
  {
    slug: 'budi',
    name: 'Budi',
    relation: 'Friend',
    photos: [
      { title: 'Graduation', image: '/photos/budi/graduation.jpg' },
      { title: 'Road trip', image: '/photos/budi/road-trip.jpg' },
      { title: 'Warung night', image: '/photos/budi/warung.jpg' }
    ]
  }
];

export const findPerson = (slug: string) => people.find(p => p.slug === slug);

// Thumbnail for the landing carousel.
export const coverOf = (person: Person) => person.cover ?? person.photos[0]?.image ?? '';
