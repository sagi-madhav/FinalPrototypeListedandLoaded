# Listed & Loaded

An interactive, mobile-first grocery navigation prototype built from [the handoff](listed-and-loaded-handoff.md). React 18, TypeScript, Vite, Tailwind tokens, Lucide icons, and locally bundled Inter. No backend, accounts, analytics, or runtime third-party services.

## Run

Requires Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev
```

- App: http://localhost:5173/
- Presenter tools: http://localhost:5173/?demo=1
- Fixed 390 × 844 recording frame: http://localhost:5173/?demo=1&frame=iphone
- Presenter tools and local event log: http://localhost:5173/?demo=1&log=1

The presenter panel appears at widths of 900 px and above. Use `R` to reset and `[` / `]` to step through the golden path. Keyboard shortcuts do not run while typing. The dropdown includes all 17 screens and every demo aisle. Autoplay checks one item every 1.2 seconds.

## Walkthrough

1. Get Started → Import → Use sample list → Import list.
2. Map → Create route → Begin trip (or begin directly from the list).
3. Tap item rows to collect groceries. Use NEXT to move at your own pace.
4. In Cereal, check Cereal and choose **Can't find** on Tahini.
5. Path A: **Keep for later**, collect the Soft drinks items, **All done!**, then **Finish without Tahini** from the 15/16 review.
6. Path B: **Found it somewhere else** → **8**. The correction is saved for Demo Store and the trip can finish 16/16. Store Locator reports the saved correction.

Skipped or deferred stops follow remaining pending stops. At the final pending stop, the optional **REVISIT** card returns to deferred items; **All done!** opens review so the walkthrough can finish without them. Reviewing early also includes unchecked items, preventing an accidental omission.

Progress, route choice, list contents, current screen, and corrections persist under `ll.v1` in localStorage. Malformed or unavailable storage falls back to the seeded 16-item list. Presenter reset restores a clean seeded Home, including clearing corrections. Event logs stay local and can be exported as JSON when `?log=1` is enabled.

## Verification

```sh
npm test
npm run test:e2e
npm run build
npm run test:production
npm run preview
```

The browser tests use installed Google Chrome through Playwright. If Chrome is unavailable, install it or change `launchOptions.channel` in `playwright.config.ts` to another installed Playwright-supported browser. Playwright starts the dev server when one is not already running.

Unit tests cover route recomputation, deferred-stop priority, whole-trip badge math, correction scope, and storage recovery. Browser tests exercise both full demo paths, free-order collection, map navigation, refresh, Undo, missing-item recovery, focus trapping, list editing/import, simulated scan, and responsive presenter tools.

Verified locally: 11 unit tests and 9 browser scenarios pass. Map tests also check every possible stop-to-stop connection for shelf collisions and verify that all stops have distinct route positions. The production smoke check confirms no console errors, external requests, or additional requests while shopping.

Build output is in `dist/`. It can be served by any static host; hash routes do not require server rewrites. Fonts and icons are bundled. The Vite development server has a development-only hot-reload connection; the production build has no runtime network services. Offline use applies to an already-loaded app; a fresh offline visit requires a separately configured cache/service worker.

## Deploy to Vercel

Import this GitHub repository into Vercel and keep the repository root as the Root Directory. The included `vercel.json` selects Vite, installs with `npm ci`, builds with `npm run build`, and publishes `dist/`. No environment variables or backend services are required. Hash routing works without rewrite rules. Local Vercel project metadata is gitignored.

## Source guide

- `src/model.ts`: catalog, seed data, route engine, badge math, persistence validation.
- `src/App.tsx`: all screens, trip state, corrections, Undo, presenter tools, and local logging.
- `src/StoreMap.tsx`: interactive inline SVG and textual route alternative.
- `src/mapGeometry.ts`: hard-coded Demo Store fixtures, distinct aisle access points, and the explicit nine-stop demo path. Other aisle selections connect through the same fixed walking lanes.
- `src/styles.css`: mobile layout, all stop themes, bottom sheets, recording frame, and reduced motion.
- `src/model.test.ts` and `tests/trip.spec.ts`: automated acceptance checks.

## Assumptions and verification limits

- No Figma link or export was supplied. The handoff's color values and 390 × 844 frame are used; the logo uses the permitted Lucide cart fallback. Exact side-by-side Figma fidelity remains unverified.
- Aisle 8 retains the specified name **Italian**. It accepts Tahini corrections.
- The prototype keeps one editable saved list, as specified in S17. Creating or importing a new list replaces it; finishing can carry unfound items into the next trip.
- The catalog uses the nine specified stops. The correction grid additionally supports physical aisles 1, 5, 6, and 4F shown in the map; these extra stops follow the golden-path stops when explicitly assigned an item.
- Scanning intentionally returns the deterministic sample result after 1.5 seconds, with editable confirmation. It does not perform OCR or upload the image.
- Automated browser checks run in desktop Chrome at mobile sizes. Physical one-handed usability, iOS Safari, assistive-technology user testing, and throttled real-device load time still need the team's evaluation session.
