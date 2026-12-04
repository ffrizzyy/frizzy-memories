import type { NextConfig } from "next";
// Side-effect import: zod-validates process.env and throws on every
// dev/build/start when a required variable is missing or malformed.
import "./lib/env";

const isDev = process.env.NODE_ENV === "development";

// Exact bucket origin for presigned uploads and public media. Optional so CI
// builds without storage variables still produce a tighter policy.
const storageOrigin = (() => {
  const endpoint = process.env.STORAGE_ENDPOINT;
  if (!endpoint) return null;
  try {
    return new URL(endpoint).origin;
  } catch {
    return null;
  }
})();

const contentSecurityPolicy = [
  "default-src 'self'",
  isDev ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'" : "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data:${storageOrigin ? ` ${storageOrigin}` : ""}`,
  `media-src 'self'${storageOrigin ? ` ${storageOrigin}` : ""}`,
  "font-src 'self'",
  "frame-src https://www.youtube-nocookie.com",
  `connect-src 'self'${isDev ? " ws: http://localhost:*" : ""}${storageOrigin ? ` ${storageOrigin}` : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive, noimageindex" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
];

const permissionsPolicyLocked = "camera=(), geolocation=(), microphone=()";
const permissionsPolicyAdmin = "camera=(), geolocation=(), microphone=(self)";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          ...securityHeaders,
          { key: "Permissions-Policy", value: permissionsPolicyLocked },
        ],
      },
      // Last matching rule wins in next.config headers, so these two entries
      // override only Permissions-Policy under /admin (voice recording lives there).
      {
        source: "/admin",
        headers: [{ key: "Permissions-Policy", value: permissionsPolicyAdmin }],
      },
      {
        source: "/admin/:path*",
        headers: [{ key: "Permissions-Policy", value: permissionsPolicyAdmin }],
      },
    ];
  },
};

export default nextConfig;
