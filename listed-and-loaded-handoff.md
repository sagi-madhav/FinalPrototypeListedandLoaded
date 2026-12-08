# Listed & Loaded — Final Prototype Handoff

**What this is:** the build spec for an interactive, final-fidelity web prototype of Listed & Loaded. It is used first for the project walkthrough video, and later for the in-person usability sessions planned in report §9.3 (this prototype fills the "TO BE DETERMINED" tool in that section).

**Sources:** the Figma frames (view-only) and the project report (needfinding, brainstorming, evaluation, second-iteration plan).

**Precedence:** where this file and Figma disagree, this file wins. §9 lists every known difference.

**Tags used throughout**
- **[FIGMA]** exists in the Figma frames
- **[EVAL]** comes from the evaluation results or the second-iteration plan (report §8–9)
- **[NEW]** not in Figma, but needed for a working prototype
- **[FIX]** corrects an inconsistency in Figma

---

## 0. How to use this file

### 0.1 Prompt to paste alongside this file

> Build the interactive web prototype specified in the attached handoff file. Follow it exactly: design tokens in §4, screens and flows in §5, data and route rules in §6–7, presenter tools in §10. Use the build order in §0.2. Do not add features that are not in the file. Where something is ambiguous, pick the option that best protects the walkthrough demo and list each assumption at the end of your reply.

### 0.2 Suggested build order

1. Design tokens and core components (§4)
2. Data, Demo Store config, and the route engine (§6–7), with unit tests for route recompute and badge math
3. Core trip screens: Aisle view, Full list, Aisle map (S09–S11)
4. Missing-item flows: Can't find sheet, Where was it?, Missing items, Trip review, Trip complete (S12–S15)
5. List creation: Home, Create, Editor, Import, Scan, pre-trip List, Store layout, Route preview (S01–S08)
6. Store Locator and My Lists (S16–S17)
7. Presenter tools (§10)
8. Accessibility, responsive, and performance pass (§11), then the acceptance checklist (§12)

The trip comes first because it is the core of the product and the heart of the video.

### 0.3 Recommended stack

React 18 + TypeScript + Vite, Tailwind (tokens in config), `lucide-react` icons, hash-based routing (works on any static host), state in a single store (Zustand or `useReducer` + context) persisted to `localStorage`. No backend, no accounts, no network calls at runtime. The store map is an inline SVG component driven by data. Host on Vercel, Netlify, or GitHub Pages.

---

## 1. Purpose, scope, fidelity

**Purpose.** Show, in one continuous recording, the problem (lists don't match store order), the research behind the design, and a full in-store trip working end to end.

**Fidelity.** Final visual fidelity (matches Figma), fully interactive on one seeded **Demo Store** with the **16-item evaluation list**, including tahini as the misplaced item.

**Platform.** Mobile-first web app designed at **390 × 844** (verify frame size in Figma). Under 431 px wide it is full-bleed. At 431 px and wider it renders as a centered phone-sized frame (max-width 430 px), with the optional presenter panel beside it.

**In scope**
- Create a list (type, paste/import, scan a paper list)
- Auto-order the list by the Demo Store's walking order
- Route preview and the optional store map
- Aisle-by-aisle trip with single-tap check-off, skip, and next-aisle preview
- Missing-item handling: Can't find → Found elsewhere / Out of stock / Keep for later
- Location corrections saved per store
- Trip review before leaving
- Presenter tools for the video

**Out of scope (deferred in the report or not needed for the video)**
- Shared/real-time lists (17 app-review mentions, all positive; deferred in report Table 8)
- Real offline mode beyond the app simply being static
- Automatic indoor positioning (the report sketch says explicitly: no automatic indoor tracking)
- Smartwatch, earbud voice check-off, cart mount, employee-maintained store maps
- Real multi-store data, accounts, backend, crowdsourced corrections
- Dark mode (the brand is high-saturation; ship light only)

---

## 2. Research basis → design consequences

### 2.1 Findings that drive the design

| Finding | Source | Design consequence |
|---|---|---|
| 92.3% (24/26) backtrack on trips of 15+ items | Survey (N=26) | List is re-ordered into the store's walking order |
| 69.2% walk in with an unordered list; only 11.5% (3) order by aisle | Survey | Ordering happens automatically on "Begin trip" — zero manual setup |
| 73.1% prefer one tap over sub-menus | Survey | Whole row is the check target; no menus to check off |
| 46.2% keep the phone in a pocket/bag; 34.6% hold it in one hand | Survey | Controls at the bottom (thumb zone); glanceable large aisle name |
| 57.7% find scrolling a long list annoying while walking | Survey | One aisle at a time, with a "NEXT" preview |
| Aisle checklist and 2D map tied at 61.5% each | Survey | Both exist; the map is optional and one tap away |
| Dealbreakers: wrong aisle 69.2%, manual setup 65.4%, slow load 65.4%, rigid route 53.8% | Survey | Location correction, prebuilt store, fast static app, check items in any order |
| 57.7% have gotten home without a listed item | Survey | Trip review before leaving |
| No evaluated app ordered the list by walking order; tahini broke every one | Heuristic evaluation | Visible missing-item handling; unverified locations are marked |
| Design C preferred by 12/19; Design A rated just as easy overall (4.11 vs 4.05) | Evaluation (N=19) | Combine C's map/correction/review with A's focused aisle view |
| "Item not where expected" was the weakest task (A 3.24, B 2.47, C 4.00; p = .002) | Evaluation | Error recovery is the priority feature to get right |
| Shared-list praise and list-reliability complaints (Kroger: 9 of 30) | App reviews | Persist state so a refresh or sleep never loses check-offs; shared lists deferred |

### 2.2 The eight heuristics as an acceptance lens (and a video outline)

Each heuristic from report §2.2 maps to a visible feature. Use this table for the walkthrough narration.

| Heuristic | How the prototype satisfies it | Where to see it |
|---|---|---|
| H1 Store-layout match | List grouped and ordered by the Demo Store's walking order; map matches the same order | Begin trip → Aisle view, Store map |
| H2 Progress at a glance | `n/16` badge on the status card; NEXT card names the next aisle and its items | Aisle view |
| H3 Handling mistakes | Visible "Can't find" → Found elsewhere / Out of stock / Keep for later; Skip with Undo; Trip review | Aisle view, Can't find sheet, Trip review |
| H4 Fewest taps | One tap checks an item; no menus; NEXT is one tap | Aisle view |
| H5 Glanceability | Aisle name at ≥ 28 px with a color-coded card; aisle number never small grey text | Status card |
| H6 One-handed use | Primary actions and nav in the bottom third; ≥ 48 px targets | Everywhere |
| H7 Setup effort | Prebuilt Demo Store; import by paste or photo; no aisle mapping by the user | Create list, Import, Scan |
| H8 Switching stores | Corrections saved per store; Store Locator shows the active store | Store Locator, Where was it? |

---

## 3. Design direction and requirements

### 3.1 The combined design [EVAL]

The second iteration combines:
- **Design A (Aisle Now):** focused current-aisle view with a next-aisle preview
- **Design C (Map & List):** optional map, location correction ("Not here?" → correct aisle), trip review before leaving
- **Design B (paper-list capture):** photo/paste list creation

The Figma frames implement most of this. The changes the evaluation asked for (report Table 9) that are **not** in Figma are tagged [NEW] below.

### 3.2 Requirements

**Must**

| ID | Requirement |
|---|---|
| R1 | Create a list by typing items; remove items (with Undo) |
| R2 | "Begin trip" sorts the list into the Demo Store walking order and groups items by stop |
| R3 | Aisle view: status card, item rows with single-tap check, View full list, NEXT card, End trip |
| R4 | Store map with route, current-position dot, and the stop's items below it; map is optional (one tap) |
| R5 | Items can be collected in any order (from Aisle view, Full list, or by tapping an aisle on the map) |
| R6 | [EVAL][NEW] Visible **Can't find** button on every unchecked row → Out of stock / Found elsewhere / Keep for later |
| R7 | "Where was it?" correction; saved for this store only; item becomes verified |
| R8 | Skip the current aisle, with an Undo toast (no confirmation modal) |
| R9 | Trip review: `n/16` collected, "Still on your list", Return to map, Finish without X |
| R10 | State persists across refresh (`localStorage`), with try/catch and an empty-state fallback |

**Should**

| ID | Requirement |
|---|---|
| R11 | [EVAL] Import by paste and "Scan a paper list" (OCR is simulated; see §5, S05) |
| R12 | [EVAL][NEW] Full-list view with search; add an item mid-trip (Table 8: "Adding items mid-trip") |
| R13 | [EVAL] Route recalculates when items are collected out of order or a location is corrected |
| R14 | Store Locator and My Lists screens (the Home tiles need destinations) |
| R15 | Map pins: aisles with remaining items show a small marker; tapping jumps to that stop |
| R16 | Meat shop / Bakery / Produce are treated as stops like any aisle |

**Could**
- Haptic tick on check-off (`navigator.vibrate(10)` where supported)
- Local event log for usability sessions (see §10)
- Heuristic callout overlay for the video (see §10)
- Product icons/logos on rows (one participant asked)
- Start-side-aware ordering (ascending vs descending by the shopper's starting side)

---

## 4. Design system

> **Colors below are eyeballed from screenshots** (the Figma file is view-only). Replace with exact values from Figma (select a layer → Fill) before final. Keep the token names.

### 4.1 Color tokens

| Token | ≈ Hex | Used for |
|---|---|---|
| `--yellow` | `#F9E400` | Brand, hero card, bottom nav, pantry aisle cards |
| `--yellow-pale` | `#FAF3A6` | Bakery card, Store Layout header, Not found header, active nav segment |
| `--green` | `#3DFF14` | Produce card, green buttons, title text on purple banner |
| `--cyan` | `#00F0FF` | Frozen card, count badges, Import and Store Locator tiles |
| `--lavender` | `#F3D6FB` | Meat card, Trip review header, Scan card, Store Layout tile, checkbox fill |
| `--purple` | `#7A1F86` | Shopping List banner, End trip button, checkbox border and checked fill, back arrow |
| `--ink` | `#151515` | Dairy card, primary buttons, body text |
| `--bg` | `#FCFEF4` | Page background |
| `--surface` | `#FFFFFF` | Rows, map card |
| `--cell` | `#F0F0EA` | Map aisle cells |
| `--border` | `#E2E2DA` | Row borders |

### 4.2 Stop card themes [FIGMA]

| Stop | Card bg | Title | Badge bg / text |
|---|---|---|---|
| Produce | `--green` | ink | lavender / ink |
| Meat | `--lavender` | purple | purple / white |
| Frozen | `--cyan` | ink | lavender / ink |
| Dairy | `--ink` | white | white / ink |
| Chips, Italian, Cereal, Soft drinks | `--yellow` | ink | cyan / ink |
| Bakery | `--yellow-pale` | ink | cyan / ink |
| Trip review | `--lavender` | ink | cyan / ink |
| Not found | `--yellow-pale` | ink | cyan / ink |

Color is never the only signal: every card also carries the stop name and aisle label as text.

### 4.3 Typography

Font: **Inter** (self-hosted or `@fontsource/inter`; system-ui fallback). Minimum text size 12 px.

| Role | Size / weight |
|---|---|
| Status card title ("Produce") | 28 / 800 |
| Page title ("Create new list") | 24 / 700 |
| Wordmark | 14 / 600 |
| Row label | 15 / 500 |
| Aisle label in rows | 14 / 700 (never small grey text) |
| Button | 14 / 700 |
| Nav label | 12 / 600 |
| Helper / subtitle | 13 / 400 |

### 4.4 Shape, spacing, motion

- Page padding 16 px; gaps 8–12 px
- Card radius 16–20; row radius 12; button radius 12; chips and pills fully rounded
- Row min-height 56 px; buttons 48–52 px tall; all tap targets ≥ 48 px with ≥ 8 px between
- Bottom nav: yellow container (radius 16) with segments (radius 12); active segment fills `--yellow-pale`; 12 px margin plus `env(safe-area-inset-bottom)`
- Motion 150–220 ms: check circle fill + tiny scale, sheet slide-up, route dot glides along the path (≈ 400 ms). Respect `prefers-reduced-motion`.

### 4.5 Components

| Component | Notes |
|---|---|
| **AppHeader** | Back button (white rounded square, purple arrow), logo (yellow circle + cart icon), "Listed & Loaded" wordmark. Export the logo from Figma if possible; otherwise Lucide `ShoppingCart` on a yellow circle. |
| **SearchField** | "Search groceries"; filters the list live; with no match offers "Add '<query>'" [NEW] |
| **ListBanner** | Purple card, "Shopping List" in `--green`, lavender count circle |
| **StatusCard** | Small "Now" label, stop name, "Aisle 9L", badge `n/16` (collected / total). Themes in §4.2. |
| **ItemRow** | White row, circle checkbox (lavender fill, purple border; checked = purple fill + white check), name, trailing slot. Whole row toggles. Trailing slot is one of: aisle label, **Remove**, **Can't find**. |
| **ActionButton** | Observed usage: black = forward ("Begin trip", "NEXT", "Create route"; arrow icon right); purple = terminal ("End trip", "Create new list"); green = view/navigate ("View full list", "Return to map"); cyan = alternative ("Finish without X") |
| **NextStopCard** | Black bar: "NEXT: Aisle 10A" + one-line item summary + arrow |
| **BottomNav** | Variants in §5.3 |
| **StoreMap** | SVG; props: `mode` (preview / trip), `currentStopId`, `routeStopIds`, `pins`. See §6.3. |
| **BottomSheet** | Rounded top, drag handle, scrim; used by Can't find and Where was it? |
| **Chip** | Grey rounded rect, 44 px tall, used in the Where was it? grid |
| **Toast** | Bottom, above the nav, with an Undo action; auto-dismiss ≈ 5 s |
| **FeatureTile** | Home / Create tiles: green, cyan, lavender, with icon top-right |
| **HeroCard** | Yellow "Plan a trip" card with cyan icon tile and black button |

**Item row states:** default, pressed, checked, deferred (tag "Later"), out of stock (tag), corrected (tag "Found in Aisle 8"), unverified location (tag "Aisle 7 ?").

**Icons (Lucide suggestions):** Produce `Leaf`, Frozen `Snowflake`, Dairy `Milk`, Meat shop `Beef`, Bakery `Wheat` or `ChefHat`, route `Route`, map `Map` / `MapPin`, list `List`, skip `ChevronsRight`, camera `Camera`, scan `ScanLine`, import `Download`, back `ArrowLeft`.

---

## 5. Screens and flows

### 5.1 Flow

```
Home ─► Create list ─► Editor / Import / Scan ─► List (pre-trip)
 │                                                  │ Begin trip (auto-routes)
 ├─► Store Layout ─► Create route ─► Route preview ─┤ Begin trip
 ├─► Store Locator                                  ▼
 └─► My Lists                      Aisle view ◄──► Aisle map ◄──► Full list
                                       │ Can't find ─► sheet ─► Found elsewhere / Out of stock / Later
                                       ▼ End trip  (last stop: "All done!")
                                   Trip review ─► Missing items ("Where was it?")
                                       │ Return to map ─► Aisle map
                                       ▼ Finish
                                   Trip complete ─► Home
```

### 5.2 Screen inventory

| ID | Route | Figma frame(s) | Status |
|---|---|---|---|
| S01 Home | `/` | Main menu | [FIGMA] |
| S02 Create list | `/new` | Create new list | [FIGMA] |
| S03 List editor | `/list/:id/edit` | Paper list ("New list") | [FIGMA] stub + [NEW] editor |
| S04 Import | `/new/import` | — | [NEW] |
| S05 Scan | `/new/scan` | — (opened from "Open camera") | [NEW] |
| S06 List (pre-trip) | `/list/:id` | Produce checklist (Shopping List, Remove buttons) | [FIGMA] |
| S07 Store layout | `/map` | Store map | [FIGMA] |
| S08 Route preview | `/trip/preview` | Frame 12 (rename "Route preview") | [FIGMA] |
| S09 Aisle view | `/trip/stop/:stopId` | Produce checklist, Aisle 3, Aisle 8, Aisle checklist, Aisle 7, Aisle 9 (one template, nine stops) | [FIGMA] |
| S10 Aisle map | `/trip/stop/:stopId/map` | Store map aisle 9 L … aisle 9 | [FIGMA] |
| S11 Full list | `/trip/list` | Produce checklist (Shopping List with aisle labels, End trip, Map / Aisle view nav) | [FIGMA] |
| S12 Can't find sheet | overlay | — | [EVAL][NEW] |
| S13 Missing items | `/trip/missing` | Not found opt 2 (use this; drop opt 1) | [FIGMA] |
| S14 Trip review | `/trip/review` | Trip review | [FIGMA] |
| S15 Trip complete | `/trip/done` | — | [NEW] |
| S16 Store Locator | `/stores` | — (Home tile) | [NEW] |
| S17 My Lists | `/lists` | — (Home "View List" tile) | [NEW] |

**Why Not found opt 2:** the evaluation's weakest task was handling an item that isn't where the design says. Opt 2 puts the recovery action (the "Where was it?" panel) on the same screen as the missing item, which is the behavior participants asked for.

### 5.3 Bottom nav variants [FIX]

Figma uses several inconsistent navs. Use exactly these:

| Context | Segments | Active |
|---|---|---|
| Outside a trip (S01, S06, S07, S16, S17) | **Map** · **List** | current |
| Create flow (S02–S05) | **Home** (single) | — |
| In a trip (S09, S10) | **Skip** · **Map** · **Aisle view** | Aisle view on S09, Map on S10 |
| Full list (S11) | **Map** · **Aisle view** | Aisle view |
| Trip review (S14) | **Map** · **Aisle view** | — |

"Skip" is an action, not a tab; it never shows as active. It is hidden before a trip starts.

### 5.4 Screen specs

**S01 Home**
- Yellow HeroCard: small "Plan a trip", title "Shopping with precision", black **Get Started** button, cyan route-icon tile.
- Section "Get Started": two-up tiles **Create List** (green, "+", "Create new shopping list") and **Store Locator** (cyan, pin, "Find supported stores"); full-width **Store Layout** (lavender, map icon, "View map of the store layout"); tall **View List** (green, eye icon, "View your lists").
- Get Started and Create List → S02. Store Locator → S16. Store Layout → S07. View List → S17.
- [NEW] If a trip is in progress, show a "Resume trip" card above the hero.

**S02 Create list**
- Title "Create new list"; tiles **Create List** (green, "Create new shopping list") and **Import** (cyan, "Import a list from your notes").
- Lavender card: scan icon, "Scan a paper list", "Take a photo of your list.", purple **Open camera** button.
- Create List → S03. Import → S04. Open camera → S05.

**S03 List editor**
- Empty state uses the Figma copy: "New list" / "A blank shopping list, ready for your items." with the purple **Create new list** button, which opens the add field.
- [NEW] Add-item field with autocomplete from the catalog (§6.4); each suggestion shows its aisle label. Free-text items not in the catalog prompt "Which aisle?" using the Where was it? chips (§S12).
- Once the list has items the purple button becomes **Save list** → S06.

**S04 Import** [NEW]
- Textarea ("Paste your list — one item per line"), link **Use sample list** (loads the 16 items in the unordered seed order, §6.5), purple **Import** button. Items matched to the catalog get aisles; unmatched ones prompt for an aisle.

**S05 Scan** [NEW]
- "Open camera" opens a file input (`accept="image/*" capture="environment"`). After a photo is chosen, show a 1.5 s "Reading your list…" state, then show the **sample list** as the recognized result for the user to confirm/edit. **OCR is simulated on purpose** so the video is deterministic; do not call any network service.

**S06 List (pre-trip)** [FIGMA]
- Search field; purple ListBanner "Shopping List" with the count (16).
- Rows in **insertion order** (deliberately unsorted — this is the problem the product solves): circle, name, black **Remove** button.
- Black **Begin trip →** button; nav Map · List.
- **Begin trip** builds the route and goes straight into the first stop (S09). Reaching the same place via Map → Create route → Begin trip shows the preview first (S07 → S08).
- Pre-trip circles are visual only; tapping one shows a toast "Items are checked off once your trip begins." [FIX]
- Remove shows an Undo toast.

**S07 Store layout** [FIGMA]
- Pale-yellow header card "Store Layout"; map card (§6.3); "Shopping list" subheading; the list rows with aisle labels on every row [FIX] (Figma omits it for Bread); black **Create route** button pinned above the nav, with enough bottom padding that rows are never hidden behind it [FIX].
- **Create route** → S08.

**S08 Route preview** [FIGMA]
- Same map with the purple route drawn through the stops in order; black **Begin trip →**. Begin trip → S09 for the first stop.

**S09 Aisle view** (core screen) [FIGMA]
- Header + SearchField (searches the whole list; picking a result jumps to that item's stop).
- **StatusCard:** "Now", stop name, "Aisle 9L", badge `collected/16`.
- **Item rows for this stop only.** Tap anywhere on a row to check/uncheck. Unchecked rows show a **Can't find** button on the right (≥ 44 px target, muted purple text) [EVAL][NEW]. Unverified items carry a "?" tag next to the aisle label.
- Green **View full list** → S11.
- Black **NEXT: Aisle 10A** card with the next stop's pending items (max two names, then "+N") → goes to the next stop [FIX: derive from data; Figma has placeholder text].
- Purple **End trip** → S14. On the last stop, hide the NEXT card and relabel the button **All done!** [FIX: Figma shows "All done !"].
- Nav: Skip · Map · **Aisle view**.
- When the last pending row in a stop is checked, give the NEXT card one subtle pulse. **Never auto-advance** — the shopper decides when to move.

**S10 Aisle map** [FIGMA]
- Same StatusCard. Map card with the route (completed segments solid, upcoming dashed), a green current-position dot, and small pins on aisles that still have unchecked items [EVAL, R15]. Below: "Shopping list" with this stop's rows. Purple **End trip**. Nav: Skip · **Map** · Aisle view.
- Tapping an aisle cell with pending items jumps to that stop (R5). Tapping an aisle with none shows a toast, e.g. "Nothing on your list in Aisle 6."
- The dot shows the **current stop**, not the shopper's real position. Do not imply tracking anywhere in the copy.

**S11 Full list** [FIGMA]
- Search; purple "Shopping List" banner with count; all 16 rows in **route order** with the aisle label right-aligned (e.g. "9L", "4"); checked rows stay in place. Rows can be checked here (free order). Tapping an aisle label jumps to that stop. Purple **End trip**; nav Map · Aisle view.
- [NEW] Searching for a word that isn't in the list shows "Add '<query>'" → adds the item at its catalog aisle (or asks for one). If the aisle is already behind the shopper, toast: "Added — Aisle 3 is behind you. It's on your route at the end."

**S12 Can't find sheet** [EVAL][NEW]
- Title "Can't find {item}?", subtitle with the expected aisle. Three large rows (≥ 56 px):
  1. **Found it somewhere else** → "Where was it?" panel (chips below)
  2. **Out of stock** → status `out_of_stock`; toast with Undo
  3. **Keep for later** → status `deferred`; moves to the end of the route; toast with Undo
- **"Where was it?"** chip grid [FIGMA, fix copy]: `1 2 3 4` / `5 6 7 8` / `4F 5F` / `Bakery` `Meat shop` `Produce`, plus **Didn't find**.
  - Choosing an aisle = "I found it there": item becomes `collected`, a **correction is saved for this store only**, location marked verified. Toast: "Saved — Tahini is in Aisle 8 at this store."
  - **Didn't find** → status `not_found`.
- Copy: "Where was it?" (not "Where Was it?"), "Meat shop" (not "Meat-shop").

**S13 Missing items** [FIGMA opt 2]
- Pale-yellow card "Missing items" / "Not found" with cyan count badge; rows for every `deferred` and `not_found` item; persistent "Where was it?" panel at the bottom that applies to the selected row (auto-select if there is only one).
- Reached by tapping an item under "Still on your list" in S14.

**S14 Trip review** [FIGMA]
- Lavender card "Trip review" / "Items Collected" with cyan badge `15/16`.
- "Still on your list": rows for `deferred` and `not_found` items. [NEW] A second group "Out of stock" for `out_of_stock` items.
- Green **Return to map** → S10 on the first stop that still has a pending item, route recalculated for only those.
- Cyan **Finish without {item}** (label: "Finish without N items" if several; "Finish trip" if none are missing) → S15.
- Tapping a row → S13.

**S15 Trip complete** [NEW]
- Simple summary: collected `n/16`, out-of-stock items, a toggle "Keep unfound items on my list for next time", **Back to home**. No confetti; one quiet check animation.

**S16 Store Locator** [NEW]
- Searchable list. **Demo Store** (selected, "Layout verified") plus two greyed "Coming soon" entries. Shows "Corrections saved here: N". This is where the "corrections apply to this store only" idea (H8) becomes visible.

**S17 My Lists** [NEW]
- One list: "Weekly groceries — 16 items" with Resume/Edit, plus **New list**.

---

## 6. Data and the Demo Store

### 6.1 Types (reference, not final code)

```ts
type Theme = 'green' | 'lavender' | 'cyan' | 'ink' | 'yellow' | 'yellowPale';
type ItemStatus = 'pending' | 'collected' | 'out_of_stock' | 'deferred' | 'not_found';

interface Stop {
  id: string;            // 'produce', 'meat', ...
  aisleLabel: string;    // '9L', '10A', '5F', '10B', '4', ...
  name: string;          // 'Produce'
  theme: Theme;
  map: { kind: 'block' | 'cell' | 'pill'; col?: number; row?: number; rowSpan?: number };
  laneAnchor: { x: number; y: number };   // where the route touches this stop, in map units
}

interface Store { id: string; name: string; verified: boolean; stops: Stop[]; walkOrder: string[]; }

interface ListItem {
  id: string;
  name: string;
  stopId: string;              // current best-known stop for this store
  status: ItemStatus;
  locationVerified: boolean;   // false for tahini until corrected
  addedAt: number;             // preserves insertion order for the unsorted list
}

interface Trip {
  id: string; listId: string; storeId: string;
  phase: 'planning' | 'preview' | 'active' | 'review' | 'complete';
  currentStopId: string | null;
  visitedStopIds: string[];
}

// Corrections are per store: { [storeId]: { [itemName]: stopId } }
```

### 6.2 Demo Store stops and walking order [FIGMA]

Walking order (the "golden path" in Figma): **Entrance → Produce → Meat shop → Frozen → Dairy → Chips → Italian → Bakery → Cereal → Soft drinks → Checkout**.

| # | `id` | Label | Name | Theme | Items in demo list |
|---|---|---|---|---|---|
| 1 | `produce` | 9L | Produce | green | Apples, Bananas, Potatoes |
| 2 | `meat` | 10A | Meat | lavender | Chicken breast |
| 3 | `frozen` | 5F | Frozen | cyan | Frozen pizza |
| 4 | `dairy` | 4 | Dairy | ink | Milk, Butter, Cheese, Eggs |
| 5 | `chips` | 3 | Chips | yellow | Lay's chips |
| 6 | `italian` | 8 | Italian | yellow | Pasta |
| 7 | `bakery` | 10B | Bakery | yellowPale | Bread |
| 8 | `cereal` | 7 | Cereal | yellow | Cereal, Tahini (unverified) |
| 9 | `softdrinks` | 2 | Soft drinks | yellow | Coca-Cola, Bottled water |

Total: 3 + 1 + 1 + 4 + 1 + 1 + 1 + 2 + 2 = **16 items**.

### 6.3 Map geometry [FIGMA]

```
 Pills (back wall):   [Meat shop 10A]      [Bakery 10B]
                      ┌────────┬────┬────┬────┬────┬────┐
                      │        │ 5F │ 4F │ 8  │ 7  │ 6  │   ← top row (5F, 4F = freezer, cyan, snowflake)
                      │Produce │    │    │    │    │    │
                      │  9L    ├────┼────┼────┼────┼────┤
                      │ (green,│ 5  │ 4  │ 3  │ 2  │ 1  │   ← bottom row (4 has the dairy icon)
                      │ leaf)  │    │    │    │    │    │
                      └────────┴────┴────┴────┴────┴────┘
                      Entrance ⤷                      ⤶ Checkout
```

- Produce is a tall green block at the left spanning both rows. 5F and 4F are cyan cells; all other aisles are `--cell` grey; stops with items may add a thin purple ring.
- Meat shop (lavender, `10A`) and Bakery (pale yellow, `10B`) are pills above the grid, roughly over columns 5F–4F and 8–7.
- Entrance bottom-left, Checkout bottom-right, each with a small icon and label.
- Route = a purple polyline (2–3 px, round joins) through the `laneAnchor` of each stop in walking order; completed segments solid, upcoming dashed; current stop = green dot with an ink outline. Exact path points are an implementation detail; keep the line inside the lanes between rows and never across cells.
- Aisles 6, 5, 4F, 1 have no items in the demo list: render them as plain cells.
- Provide a visually hidden ordered list of stops as the map's text alternative (§11).

### 6.4 Catalog (for autocomplete and import)

Items may only map to the nine stops above.

| Stop | Catalog items |
|---|---|
| Produce | Apples, Bananas, Potatoes, Onions, Tomatoes, Lettuce, Carrots, Oranges |
| Meat | Chicken breast, Ground beef, Bacon, Salmon |
| Frozen | Frozen pizza, Ice cream, Frozen vegetables, Waffles |
| Dairy | Milk, Butter, Cheese, Eggs, Yogurt, Cream cheese |
| Chips | Lay's chips, Pretzels, Popcorn, Crackers |
| Italian | Pasta, Pasta sauce, Olive oil |
| Bakery | Bread, Bagels, Tortillas, Muffins |
| Cereal | Cereal, Oatmeal, Peanut butter, Honey, **Tahini** (default stop here, `locationVerified: false`) |
| Soft drinks | Coca-Cola, Bottled water, Sparkling water, Orange juice |

Matching is case-insensitive, contains-based, and ignores a trailing "s".

### 6.5 Seed list (unordered, as typed over a week) [FIGMA]

Insertion order used for S06 and "Use sample list":

1. Milk
2. Frozen pizza
3. Butter
4. Bread
5. Cheese
6. Eggs
7. Potatoes
8. Apples
9. Bananas
10. Chicken breast
11. Coca-Cola
12. Cereal
13. Pasta
14. Tahini
15. Lay's chips
16. Bottled water

(The first seven match the order visible in Figma's pre-trip list.)

---

## 7. Behavior rules

### 7.1 Counts
- **Total** = items on the list (removed items don't count; out-of-stock items still count).
- **Collected** = items with status `collected`.
- The badge on every StatusCard shows `collected/total` for the **whole trip** (e.g. `4/16` on Meat after produce and chicken are collected). Always derive it; never hard-code. [FIX: Figma's per-screen numbers are not fully consistent.]
- Trip review shows `collected/total` (15/16 in the demo path).

### 7.2 Route engine
- `walkOrder` is defined on the store. A stop is **active** if it has at least one item with status `pending` (or `deferred`, once it's re-queued).
- **Begin trip:** `route = walkOrder.filter(stop is active)`. First stop = the first element.
- **NEXT stop** from stop X = the next active stop after X in `walkOrder`; if none, the earliest active stop **before** X (a backtrack); if none, the trip is "All done!".
- **Jump** (tap an aisle on the map, tap an aisle label in the full list, or pick a search result): `currentStopId` becomes that stop; NEXT is recomputed with the rule above. This is how "check items in any order" works without a rigid route.
- **Skip:** the current stop's `pending` items become `deferred`; move to NEXT; deferred stops are re-queued after the last upcoming stop in walking order. Toast "Skipped Aisle 7 — Undo" (Undo restores statuses and the current stop).
- **Correction:** when an item is found elsewhere, its `stopId` changes to the chosen stop for this store (saved in the per-store corrections map), its status becomes `collected`, and the route/pins update immediately.
- Don't build an optimizer. Walking order plus the rules above is the whole algorithm.

### 7.3 Check-off
- Tapping a row toggles `pending` ↔ `collected`. Visual response < 100 ms. Checked rows stay in place (no reordering, no strikethrough) so the screen stays glanceable.
- Checking a `deferred` or `not_found` item (e.g. from Trip review) sets it to `collected`.

### 7.4 Missing-item statuses

| Action | Resulting status | Appears in |
|---|---|---|
| Keep for later | `deferred` | End of route, then Trip review → "Still on your list" |
| Out of stock | `out_of_stock` | Trip review → "Out of stock" |
| Didn't find | `not_found` | Trip review → "Still on your list" |
| Found elsewhere (aisle chip) | `collected` + saved correction | Counts toward collected |

"Out of stock" and "misplaced" are deliberately separate actions (two evaluation participants asked for exactly this split).

### 7.5 Persistence
- Save lists, the active trip, per-store corrections, and the active store to `localStorage` under one versioned key (e.g. `ll.v1`) on every change. Wrap every read/write in try/catch; if storage is empty or unavailable, start from the seed state and carry on silently.
- A refresh mid-trip lands on the same stop with the same check-offs (the list-reliability complaint from app reviews).

### 7.6 Edge cases
- Empty list: Begin trip disabled with helper text "Add at least one item."
- Duplicate item name: merge and toast "Already on your list."
- Item removed mid-trip: remove it, recompute totals and route, offer Undo.
- All items collected: last-stop button reads **All done!**; Trip review shows 16/16 and only **Finish trip**.
- Very long names: one line with ellipsis; the full name is available to screen readers.
- Back button in a trip returns to the previous trip screen; it never exits the trip without confirmation via Trip review.

### 7.7 Microcopy

| Moment | Copy |
|---|---|
| Pre-trip circle tap | "Items are checked off once your trip begins." |
| Item removed | "Removed {item} — Undo" |
| Skip | "Skipped Aisle {label} — Undo" |
| Out of stock | "Marked {item} out of stock — Undo" |
| Keep for later | "{item} moved to the end of your route — Undo" |
| Correction saved | "Saved — {item} is in Aisle {label} at this store." |
| Tap an empty aisle | "Nothing on your list in Aisle {label}." |
| Last stop button | "All done!" |

---

## 8. Heuristic and accessibility notes for the build

- **Aisle number is never small grey text.** The Walmart app's version of this was a severity-3 problem in the evaluation. Minimum 14 px bold ink on rows, 16 px+ on cards.
- **Primary actions live in the bottom 40% of the screen.** If a screen would push End trip or NEXT off-screen, make the list region scroll and keep these pinned above the nav.
- **No hidden gestures required.** Swipe-left on a row may exist as an accelerator for Can't find, but the visible button is the primary path (two participants missed the swipe in Design A).
- **Map clutter:** the map never opens by itself; remember the last choice (Aisle view vs Map) per trip.

---

## 9. Known Figma gaps and inconsistencies (and how to resolve them)

| # | Where | Issue | Resolution |
|---|---|---|---|
| 1 | NEXT card (all aisle frames) | Subtitle is placeholder text ("Pasta, Tahini", "Chicken breast", "Frozen pizza") and often names the wrong items | Derive from the next stop's pending items |
| 2 | Status badges | Counts are inconsistent between frames (e.g. Bakery shows 12/16 with Bread unchecked) | Derive `collected/total` (§7.1) |
| 3 | Aisle labels | "9 L" / "9L", "5 F" / "5F", "10 A" | Store labels without spaces: `9L`, `10A`, `5F`, `10B`; display "Aisle {label}" |
| 4 | Bakery | Subtitle reads "Baked goods" on the map frame, "Aisle 10 B" on the list frame | Use "Aisle 10B" on both |
| 5 | Pre-trip nav | Shows **Skip** before a trip exists | Hide Skip outside a trip (§5.3) |
| 6 | Nav labels | Mix of Map/List and Map/Aisle view and 2- vs 3-segment | Use the table in §5.3 |
| 7 | Store layout list | "Bread" row has no aisle label; the last rows hide behind **Create route** | Show labels on all rows; add bottom padding for the pinned button |
| 8 | Where was it? | "Where Was it?", "Meat-shop" | "Where was it?", "Meat shop" |
| 9 | Frame names | "Frame 12", duplicate "Produce checklist" | Rename: "Route preview", "List (pre-trip)", "Aisle view – Produce" |
| 10 | Last stop | "All done !" has a stray space | "All done!" |
| 11 | Pre-trip list | Check circles look tappable | Visual only; toast on tap (S06) |
| 12 | Home tiles | Store Locator and View List have no destination frames | Build S16 and S17 |
| 13 | Create flow | Scan, Import, and the list editor have no frames | Build S03–S05 |
| 14 | Missing items | No visible "Can't find" entry point on the aisle screens | Add per-row **Can't find** and the S12 sheet |
| 15 | Aisle 8 naming | Labeled "Italian", but the tahini story elsewhere says "International" | Optional: rename the Aisle 8 card to "Italian & International" so the tahini correction reads naturally |
| 16 | Not found | Two options (opt 1 and opt 2) | Use opt 2 |

**Recommendation:** add frames for S12 (Can't find sheet), S13 with the sheet states, S15, S16, and S17 to the Figma file, so the design shown in the video matches the working prototype. The file is currently view-only; ask a teammate for edit access, or at least Dev Mode, to confirm the exact hex values, frame sizes, and to export the logo.

---

## 10. Presenter tools (for the video)

Enabled with `?demo=1`. Hidden on phones; on screens ≥ 900 px the panel sits beside the phone frame, so it is never in the recorded phone area unless wanted.

- **Reset demo** (also key `R`): clears storage and returns to Home with the seeded state.
- **Load sample list:** puts the 16 items in the unordered seed order.
- **Jump to…:** a list of every screen S01–S17 in trip-ready states (e.g. "Aisle view – Dairy", "Trip review – 15/16").
- **Step through golden path** (keys `]` / `[`): advances or rewinds one beat of Path A below.
- **Autoplay trip:** checks one item every 1.2 s and advances stops, for B-roll.
- **Recording mode** (`?frame=iphone`): fixed 390 × 844 frame, hides scrollbars, shows a small tap ripple so viewers can see every tap, and keeps the clock/status bar still.
- **Heuristic callouts** [Could]: toggle that overlays small tags (H1 Store-layout match, H2 Progress at a glance, H3 Handling mistakes …) on the relevant UI, matching §2.2.
- **Event log** [Could] (`?log=1`): records screen views, check-offs, Can't find actions, skips, and jumps with timestamps; export as JSON. Supports the task success / time / errors measures in report §9.3.

### Demo path A — the Figma path (tahini not found)

| Beat | Screen | Action | Point to make |
|---|---|---|---|
| 1 | S01 → S02 → S04 | Create List → Import → Use sample list | 69.2% start with an unordered list; setup is one tap |
| 2 | S06 | Scroll the unsorted list | This is how people actually write lists |
| 3 | S07 → S08 | Store Layout → Create route → Begin trip | The list now follows the store (H1) |
| 4 | S09 Produce | Check Apples; badge reads 1/16 | One tap, progress at a glance (H2, H4) |
| 5 | S09 | Tap NEXT through Meat, Frozen | Next aisle always visible |
| 6 | S09 Dairy | Check the four dairy items | Items that stores scatter, grouped for you |
| 7 | S10 | Switch to the map | Optional map, one tap away |
| 8 | S09 Cereal | Check Cereal; tap **Can't find** on Tahini → **Keep for later** | Error recovery (H3), the weakest task in the first round |
| 9 | S09 Soft drinks | Check both; **All done!** | |
| 10 | S14 | Review shows 15/16, "Still on your list: Tahini" → **Finish without Tahini** | Catches the 57.7% "got home without it" problem |

### Demo path B — correction (shows the best-rated feature)

Replace beats 8–10: on Cereal, tap **Can't find** on Tahini → **Found it somewhere else** → chip **8**. The badge reaches 16/16, the toast confirms the correction, and Store Locator shows "Corrections saved here: 1".

---

## 11. Non-functional requirements

- **Responsive:** full-bleed at ≤ 430 px; centered phone frame above that. Respect `env(safe-area-inset-*)`. Use `100dvh`, not `100vh`.
- **Touch:** ≥ 48 px targets, ≥ 8 px spacing, no hover-only affordances. Test one-handed on a real phone (report §9.3 has participants hold the phone in one hand).
- **Performance:** static build under ~300 KB gzipped, no runtime network requests (slow loading was a dealbreaker for 65.4% of survey respondents). Self-host the font. First load under 2 s on a throttled 4G profile.
- **Accessibility:** WCAG AA contrast for text; ItemRow is a button with `role="checkbox"` and `aria-checked`; BottomNav is a `<nav>` with `aria-current`; sheets trap focus and close on Escape; the map has a visually hidden ordered list of stops; checked state uses an icon, not color alone; honor `prefers-reduced-motion`.
- **Browsers:** latest iOS Safari and Chrome (desktop and Android) at minimum.
- **Offline-friendly:** because nothing is fetched at runtime, the built app works offline once loaded. A service worker is optional, not required.
- **Privacy:** no analytics, no third-party scripts, no data leaves the device. The event log (if enabled) is local and exported manually.

---

## 12. Acceptance checklist

**The five evaluation tasks from report §9.3 must be completable without help on a real phone:**
- [ ] Start a trip
- [ ] Check off an item
- [ ] Handle a missing item (target: at least 80% of testers succeed unaided)
- [ ] Collect an item out of order
- [ ] Review the trip before leaving

**Core behavior**
- [ ] The seeded 16-item list sorts into the nine stops in the golden-path order
- [ ] Badge counts are always correct after check, uncheck, skip, correction, and undo
- [ ] NEXT card always names the real next stop and its real items
- [ ] Refreshing mid-trip restores the exact state
- [ ] Skip, Remove, Out of stock, and Keep for later are all undoable
- [ ] A correction is stored per store and visible in Store Locator
- [ ] Demo paths A and B run start to finish without a dead end
- [ ] Reset returns to a clean seeded Home

**Visual fidelity**
- [ ] Side-by-side check against Figma for S01, S02, S06, S07, S08, S09 (all nine stop themes), S10, S11, S13, S14
- [ ] Aisle numbers are never small grey text; all tap targets ≥ 48 px
- [ ] No text smaller than 12 px; Inter renders correctly with no layout shift

**Quality**
- [ ] No console errors; no network requests after the first load
- [ ] Works one-handed on a phone-sized viewport; works in the desktop phone frame
- [ ] Keyboard and screen-reader pass on the trip screens

---

## 13. Open questions for the team

1. **Exact tokens:** confirm hex values and frame size (390 × 844?) from Figma and swap them into §4.
2. **Can't find sheet:** are you adding it to Figma, or should the video show it only in the web prototype?
3. **Aisle 8 label:** keep "Italian" or rename to "Italian & International"? (§9, item 15)
4. **Begin trip shortcut:** does the team want the list's Begin trip to skip the route preview (current spec) or always show it?
5. **Shared lists:** do you want a non-functional "Share" affordance as a nod to the app-review finding, or leave it out entirely? (Current spec: leave out.)
