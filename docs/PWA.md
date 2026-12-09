# Sales as a PWA

The app is installable (Android/Chrome/Edge: install prompt; iPhone/iPad: Share > Add to Home Screen) and
keeps working with a weak or missing connection.

## What is cached (and what never is)

| Thing | Strategy |
| --- | --- |
| `/_next/static/*` (hashed JS/CSS/fonts) | precached + cache-first |
| Icons, other static files | stale-while-revalidate |
| `/offline`, `/requests/new` HTML (contain no user data) | precached |
| **`/api/*`, RSC/data requests** | **network only, never cached** (also sent with `Cache-Control: no-store`) |
| Every other page | network only; `/offline` is shown if the network fails |

Service worker source: `src/app/sw.ts` (Serwist). It is built to `public/sw.js` by `next build` (git-ignored)
and is disabled in `next dev`. To test: `npm run build && npm start`, then DevTools > Application.

## Offline sales entry

* `GET /api/sales-snapshot` returns customers, products and per-customer prices in one call. The New Request form
  keeps a copy in IndexedDB (`src/lib/offline-snapshot.ts`) and prices from it when offline.
* If submitting fails with no connection, the request is saved in IndexedDB (`src/lib/offline-queue.ts`) and sent
  automatically when the connection returns (also on app start and every 30 s while anything is waiting).
* Every request carries a `client_ref` (UUID). The server stores it in `request_client_refs`
  (`src/lib/request-refs.ts`, created automatically) so a retry after a lost response never creates a duplicate.
* Requests rejected by the server (e.g. the customer was deleted) are kept, flagged, and can be discarded.
* Signing out wipes the cached customers/prices from the device. Unsent requests are kept until sent.
* Other pages (requests list, payments, customers, ...) need a connection and show the offline page.

## Icons and branding

`public/icons/*` are generated from the logo glyph used on the login page. To use a real logo, replace
`icon-192.png`, `icon-512.png` (any), `maskable-512.png` (logo inside the central 80% safe zone),
`apple-touch-icon.png` (180x180) and `favicon-32.png`. Theme colour `#4f46e5` and background `#1e1b4b` are set in
`src/app/manifest.ts` and `src/app/layout.tsx`.
