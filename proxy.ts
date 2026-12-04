import type { NextRequest } from "next/server";
import { getAuth } from "@/lib/auth/server";

// Redirects unauthenticated admin visits to the login page and refreshes the
// session cookie. Authorization still happens per page/endpoint via requireOwner.
export default function proxy(request: NextRequest) {
  return getAuth().middleware({
    loginUrl: "/admin/login",
    publicRoutes: ["/admin/login"],
  })(request);
}

export const config = {
  matcher: ["/admin/:path*"],
};
