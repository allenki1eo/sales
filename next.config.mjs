import { randomUUID } from "node:crypto";
import withSerwistInit from "@serwist/next";

// Changes on every build so precached HTML is refreshed together with its JS chunks.
const revision = process.env.VERCEL_GIT_COMMIT_SHA || randomUUID();

// Service worker (src/app/sw.ts -> public/sw.js). Disabled in `next dev` so
// hot reload is never fighting a cache; build and run `npm start` to test it.
const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
  // We sync queued offline requests ourselves; a forced reload on reconnect
  // would wipe a form the user is in the middle of filling in.
  reloadOnOnline: false,
  // Pages that must open with no network. /offline is the fallback page;
  // /requests/new is the offline-capable sales entry form.
  additionalPrecacheEntries: [
    { url: "/offline", revision: revision },
    { url: "/requests/new", revision: revision },
  ],
  // The only public assets worth precaching are the app icons.
  globPublicPatterns: ["icons/*.png"],
});

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  serverExternalPackages: ["@libsql/client"],
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // API responses are per-user and must never be cached by the browser,
      // a proxy or the service worker.
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
      // The service worker script itself must always be revalidated so a new
      // deploy can replace it.
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      {
        source: "/manifest.webmanifest",
        headers: [{ key: "Cache-Control", value: "public, max-age=3600" }],
      },
    ];
  },
};

export default withSerwist(nextConfig);
