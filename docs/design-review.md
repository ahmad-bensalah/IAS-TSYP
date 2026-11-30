# Design review (Pack D)

**Method:** screenshots with Playwright (`scripts/screenshots.cjs`) at 1440, 1024 and 390 px are
critiqued against `design-system/MASTER.md` and the blacklist in section 7. The top fixes are
applied and the screen is scored again. Scores are 0–10. **Status:** 4 screens have been through
the full loop; the others were screenshotted once and are queued for the loop in Phase 6.

Score lines: H hierarchy, S spacing rhythm, A alignment, C colour use, T typography, St all states,
Co consistency with MASTER, Cp copy, Ac accessibility, Hu "looks made by a human team".

## Project manager, Today (1440 / 1024 / 390)

| | H | S | A | C | T | St | Co | Cp | Ac | Hu |
|---|---|---|---|---|---|---|---|---|---|---|
| Before | 6 | 6 | 7 | 8 | 8 | 8 | 8 | 7 | 7 | 6 |
| After | 8 | 8 | 8 | 8 | 8 | 8 | 8 | 8 | 8 | 8 |

Fixes applied:
1. The intake column (20 cards) made the page 3 900 px tall. Columns are now capped at 540 px, with
   a keyboard-focusable scroll.
2. The sixth column was cut off at 1440. The board is now a 6-column grid from `xl`, with
   horizontal scroll below that.
3. The timeline showed future events as "just now". The seed is now anchored to the run day and
   events are never in the future.
4. Middle-dot meta strings (a generated-UI tell) were replaced with commas. Card meta was shortened
   so it no longer truncates.
5. The left rail collapses to icons below 1280 px, giving the board 160 px more.

## Warehouse 1 pick screen (1024 tablet, 1440)

| | H | S | A | C | T | St | Co | Cp | Ac | Hu |
|---|---|---|---|---|---|---|---|---|---|---|
| Before | 7 | 7 | 7 | 9 | 7 | 7 | 8 | 8 | 6 | 7 |
| After | 8 | 8 | 8 | 9 | 8 | 8 | 8 | 8 | 8 | 8 |

Fixes applied:
1. Shelf slot labels were truncated ("PV…"). They now wrap at the hyphen onto two lines, with
   12 px mono minimum and the 10 px sizes removed.
2. The fixed confirm bar covered the scan buttons, because the right column was sticky and taller
   than the viewport. The column is no longer sticky and the page has bottom padding.
3. At 1024 the rail is icons only, so the shelf has more room beside the task (brief: the shelf is
   always visible).
4. The `useMemo` call inside the dialog JSX (a hook-order risk) was moved to the component body.
5. Touch targets were checked: lines 64 px, direction and quantity 48 px, confirm 64 px.

## Crew mission (390 phone)

| | H | S | A | C | T | St | Co | Cp | Ac | Hu |
|---|---|---|---|---|---|---|---|---|---|---|
| Before | 7 | 7 | 7 | 8 | 8 | 7 | 7 | 8 | 7 | 7 |
| After | 8 | 8 | 8 | 8 | 8 | 8 | 8 | 8 | 8 | 8 |

Fixes applied:
1. The left rail and search took 64 px and a line on the phone. Crew now get a plain top bar with
   the title, bell and sign out.
2. One crew member was booked on two same-day trips (a seed bug). The seed now prevents
   double-booking of people and vehicles per day.
3. One primary action per step, 56 px high, with a vertical stepper below for status.
4. The consent copy frames recording as traceability and safety, and says what is collected.
5. Photo input accepts only JPEG/PNG/WebP and uses the rear camera.

## Purchasing, stock runway (1440)

| | H | S | A | C | T | St | Co | Cp | Ac | Hu |
|---|---|---|---|---|---|---|---|---|---|---|
| Before | 8 | 8 | 8 | 7 | 8 | 8 | 8 | 8 | 8 | 8 |
| After | 8 | 8 | 8 | 8 | 8 | 8 | 8 | 8 | 8 | 8 |

Fixes applied:
1. The "Rising" flag was on almost every item (noise). The rule now compares against an 8-week
   baseline with a minimum volume.
2. The order-by date wrapped onto two lines; it is now `nowrap`.
3. Chart title states the finding ("6 items need an order. CAB-EARTH-6 first…"). Bars start at
   zero, labels are direct, risk is shown in text as well as colour, and the lead-time line is
   explained.

## Queued for the next loop (screenshotted, not yet scored)
Project detail, New project, Ranking, Dispatch, Live map, After-sales, Admin, W2 pick, Cycle count,
Suppliers, Inventory, Login.

Known items:
- Map town labels overlap in the Sfax cluster.
- The project-detail stepper wraps on narrow screens.
- The label page has not been printed on paper yet.
