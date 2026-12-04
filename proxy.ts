import { NextResponse, type NextRequest } from "next/server";
import { getAuth } from "@/lib/auth/server";
import { publicShareExists } from "@/lib/db/memories";
import { getPersonBySlug } from "@/lib/db/people";

// Redirects unauthenticated admin visits to the login page, refreshes the
// session cookie, and turns unknown share links or person slugs into a real 404
// before the page shell streams (Cache Components fixes the status once
// streaming starts).
export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin")) {
    return getAuth().middleware({
      loginUrl: "/admin/login",
      publicRoutes: ["/admin/login"],
    })(request);
  }

  const share = /^\/m\/([^/]+)\/?$/.exec(pathname);
  if (share) {
    const shareId = decodeURIComponent(share[1]);
    const known = await publicShareExists(shareId).catch(() => true);
    if (!known) {
      return NextResponse.rewrite(new URL("/not-found", request.url), {
        status: 404,
      });
    }
  }

  const person = /^\/people\/([^/]+)\/?$/.exec(pathname);
  if (person) {
    const slug = decodeURIComponent(person[1]);
    const known = await getPersonBySlug(slug)
      .then((row) => row !== null)
      .catch(() => true);
    if (!known) {
      return NextResponse.rewrite(new URL("/not-found", request.url), {
        status: 404,
      });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/m/:path*", "/people/:path*"],
};
