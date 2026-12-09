import { defaultCache } from "@serwist/next/worker";
import {
  CacheFirst,
  ExpirationPlugin,
  NetworkFirst,
  NetworkOnly,
  Serwist,
  StaleWhileRevalidate,
  type PrecacheEntry,
  type RuntimeCaching,
  type SerwistGlobalConfig,
} from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

void defaultCache; // intentionally NOT used: it caches /api responses.

/**
 * Caching policy
 * --------------
 * This app shows per-user, financial data, so the rule is: nothing from /api
 * (or any RSC/data request) is ever stored. Only code and static assets are
 * cached, plus two HTML pages that contain no user data.
 */
const runtimeCaching: RuntimeCaching[] = [
  // 1. Anything dynamic or authenticated: always the network, never the cache.
  {
    matcher: ({ url, request, sameOrigin }) =>
      sameOrigin &&
      (url.pathname.startsWith("/api/") ||
        url.pathname.startsWith("/_next/data/") ||
        url.searchParams.has("_rsc") ||
        request.headers.get("RSC") === "1"),
    handler: new NetworkOnly(),
  },
  // 2. Hashed build assets are immutable.
  {
    matcher: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith("/_next/static/"),
    handler: new CacheFirst({
      cacheName: "next-static",
      plugins: [new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 })],
    }),
  },
  // 3. App icons, fonts and other static files.
  {
    matcher: ({ url, sameOrigin }) =>
      sameOrigin && /\.(?:png|jpg|jpeg|svg|gif|webp|ico|woff2?)$/i.test(url.pathname),
    handler: new StaleWhileRevalidate({
      cacheName: "static-assets",
      plugins: [new ExpirationPlugin({ maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 30 })],
    }),
  },
  // 4. The offline-capable sales entry page: its HTML is generic (no user
  //    data), so it is safe to keep a copy and serve it when the network fails.
  {
    matcher: ({ url, request, sameOrigin }) =>
      sameOrigin && request.mode === "navigate" && url.pathname === "/requests/new",
    handler: new NetworkFirst({
      cacheName: "offline-pages",
      networkTimeoutSeconds: 4,
      plugins: [new ExpirationPlugin({ maxEntries: 4, maxAgeSeconds: 60 * 60 * 24 * 7 })],
    }),
  },
  // 5. Every other page: network only. Falls back to /offline when it fails.
  {
    matcher: ({ request, sameOrigin }) => sameOrigin && request.mode === "navigate",
    handler: new NetworkOnly(),
  },
];

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching,
  fallbacks: {
    entries: [
      {
        url: "/offline",
        matcher: ({ request }) => request.destination === "document",
      },
    ],
  },
});

serwist.addEventListeners();
