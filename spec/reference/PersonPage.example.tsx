// Example page. Adapt to your router.
//
// React Router:  <Route path="/people/:slug" element={<PersonPage />} />
//   const { slug } = useParams();
//
// Next.js (app router): app/people/[slug]/page.tsx
//   export default function Page({ params }: { params: { slug: string } }) { ... params.slug ... }
//
import PersonGallery from './components/PersonGallery';
import { findPerson } from './data/people';

export default function PersonPage({ slug }: { slug: string }) {
  const person = findPerson(slug);
  if (!person) return <p>Page not found.</p>;
  return <PersonGallery person={person} />;
}
