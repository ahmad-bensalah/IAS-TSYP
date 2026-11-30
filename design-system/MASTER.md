# GPC ERP — design system (MASTER)

Single source of truth for every screen. Tokens live in `frontend/src/styles/tokens.css` and
`frontend/tailwind.config.ts` and are changed **only there**. A page-specific note may add detail,
never override the domain rules (warehouse colours, roles, privacy).

Inputs used: the brief (section 7 of the master prompt), the `ui-ux-pro-max` recommender
(Swiss / minimal, "operations" pattern), and the `frontend-design` skill. Where the recommender
proposed blue primary and orange accent, the brief wins: blue and orange are reserved for warehouse
identity, so the brand colour is deep teal.

---

## 1. Brief

| User | Device | Environment | Main tasks | Frequency |
|---|---|---|---|---|
| Project manager (E01) | Desktop 1440, laptop | Office, calm | Triage cards, accept or delay dates, approve dispatch, final check | All day, 50+ actions per day |
| Stock manager W1 (E02) | Tablet 1024 landscape, mounted near the shelf | Warehouse: noise, gloves, dust, bright light | Pick, scan, approve carts, print labels, count | 10–30 picks per day |
| Stock manager W2 (E03) | Same | Same, smaller parts (breakers look alike) | Same | Same |
| Purchasing (E04) | Desktop | Office | Read stock runway, order before the latest date, rate suppliers | Daily check, weekly orders |
| Crew (E07–E15) | Phone 390, outdoors | Sun glare, roof, one hand, gloves | Follow the mission, take photos, tap timestamps | 1–2 missions per day |
| Commercial, HR (later) | Desktop | Office | Leads near installs; aggregated performance | Weekly |

Consequences: the warehouse UI uses big targets (48 px or more), high contrast and one huge confirm
button. The crew UI is one column and uses large buttons with very little text input. The PM UI is
dense, uses tables and supports the keyboard.

## 2. Style

| Direction | One line | Verdict |
|---|---|---|
| **A. Operations desk** | Warm paper, ink, one teal accent, hairlines, dense tables. A tool made by people who use it daily. | **Chosen** |
| B. Control room (dark) | Dark slate, glowing status, big map wall. | Loses: glare on tablets in a bright warehouse, reads as "demo", and dark-on-neon is on the blacklist. |
| C. Friendly SaaS | Rounded cards, soft shadows, pastel illustrations. | Loses: hides density, turns tables into card grids, and looks like every template. |

Where we spend boldness: the **project card's identity**. Each card has its ID in mono, a progress
rail and, once the carts are merged, a **unique box colour** that also appears on printed labels and
on the virtual shelf. Everything around it stays quiet.

## 3. Colour

**Palette from the GPC logo (Nov 2026).** Logo blue `#1870B0`, sun yellow `#F8E800`, leaf green `#089048`.
Blue stays reserved for warehouse identity (W1 cards are blue), so the brand action colour is the
*green* of Green Power Company. The logo itself is shown in its own colours.

Neutrals plus one brand colour plus three status colours. Warehouse colours are a **domain** colour
used only for warehouse identity, never for status or decoration.

| Token | Hex | Use |
|---|---|---|
| `--paper` | `#F5F7F4` | Page background (cool off-white that matches the logo's white) |
| `--surface` | `#FFFFFF` | Panels, tables, inputs |
| `--line` | `#DFE5DE` | Hairline borders, dividers (decorative, not a control boundary) |
| `--line-strong` | `#8C8F93` | Input and control borders (meets 3:1) |
| `--ink` | `#1B1F23` | Text |
| `--muted` | `#5B6168` | Secondary text |
| `--brand` | `#0B7A3E` | Primary actions, links, focus ring: GPC leaf green `#089048` deepened for 5.43:1 with white |
| `--w1` | `#1870B0` | Warehouse 1 (heavy) identity: the GPC logo blue (white text 5.27:1) |
| `--sun` | `#F8E800` | GPC sun yellow: decorative only (active-nav marker, login rule), never text on light |
| `--w2` / `--w2-text` | `#E8892F` / `#A84F0C` | Warehouse 2 (small) identity — orange (fill / text) |
| `--ok` / `--ok-bg` | `#1E7A3C` / `#E6F2E9` | Status ok |
| `--risk` / `--risk-bg` | `#8A5A00` / `#FBF0D9` | Status at risk |
| `--blocked` / `--blocked-bg` | `#B42318` / `#FBE7E5` | Status blocked, incident ticket |

Contrast (WCAG 2.1, computed):

| Foreground | Background | Ratio | Use |
|---|---|---|---|
| ink | paper | 15.08:1 | body |
| ink | surface | 16.58:1 | body |
| muted | paper | 5.70:1 | secondary text |
| muted | surface | 6.26:1 | secondary text |
| brand | surface | 6.20:1 | links |
| white | brand | 6.20:1 | primary button |
| w1 | surface | 6.48:1 | W1 label |
| white | w1 | 6.48:1 | W1 chip |
| w2-text | surface | 5.54:1 | W2 label |
| ink | w2 | 6.35:1 | W2 chip |
| ok / risk / blocked | surface | 5.38 / 5.93 / 6.57 :1 | status text |
| ok / risk / blocked | own -bg | 4.67 / 5.24 / 5.53 :1 | status chip |
| line-strong | surface | 3.25:1 | control borders |

Body text passes 4.5:1 everywhere; controls and borders pass 3:1. Status always shows **icon plus
text**, never colour alone.

**Box colours** (the unique colour of a merged card) come from a fixed set of eight named colours
that excludes blue, orange and red, so they never clash with warehouse identity or incident tickets:
teal, plum, olive, ochre, slate, rose, moss, indigo-grey. Each one has a printable name as well
("Plum"), so the label works in black-and-white too.

## 4. Type

- **IBM Plex Sans** for the UI and **IBM Plex Mono** for IDs, SKUs, plates and QR payloads. Both
  are self-hosted (`@fontsource`), so the app works offline. Plex comes from industrial and
  engineering documentation, which suits a shop-floor tool. Inter, Roboto and system-ui are never
  used as the main face.
- Scale (px): **12** caption, **13** table and meta, **14** body, **16** emphasis and tablet body,
  **20** section title, **28** page title. No other sizes.
- Line height: 1.45 for body, 1.25 for titles, 1.2 for table rows.
- Weights: 400 regular, 500 labels and table headers, 600 titles. No bold 700.
- `font-variant-numeric: tabular-nums` on the whole app. Sentence case everywhere and no all-caps
  labels.

## 5. Spacing and layout

- 4 px base. Steps 4, 8, 12, 16, 24, 32, 48. Whitespace **groups** related items; it is not padding
  for its own sake.
- Radius: controls 6 px, panels 10 px. No pills (except the round status dot). Borders over shadows;
  the only shadow is the dialog and popover (`0 8px 24px rgba(27,31,35,.12)`).
- Shell: a left rail (220 px with icon plus label, which collapses to a 64 px icon rail with tooltips
  under 1100 px), a top bar (search, Ctrl+K palette, notifications, user) and a footer that says
  "Simulated data".
- Page templates:
  - **List:** header (title, context line, one primary action), then filter bar, then table.
  - **Detail:** header, then a two-column layout (main 2/3: timeline and lines; side 1/3: facts and
    actions).
  - **Board:** columns by stage with counts, horizontally scrollable, cards 240 px wide.
  - **Task screen (tablet):** task queue (left 40%) and `VirtualShelf` (right 60%, always visible),
    with a fixed confirm bar at the bottom (64 px button).
  - **Mobile flow:** one column, a stepper at the top, the current step's single big action at the
    bottom (56 px).

## 6. Components (all states)

States for every interactive component: default, hover (tint 4%), focus (2 px brand ring, 2 px
offset), active (tint 8%), disabled (40% opacity, no pointer, still readable), loading (inline
spinner and label "Saving…", width kept), and error (blocked border plus message under the field).

| Component | Notes |
|---|---|
| Button | `primary` (brand fill), `secondary` (surface + line-strong border), `danger` (blocked fill), `ghost`. Heights: 32 desktop, 48 tablet (`size="lg"`), 56 phone (`size="xl"`). Always a text label; icon optional on the left. |
| Input, Select | Label above, helper or error below, 36 px high (48 tablet). Never clears typed input on error. |
| Table | Sticky header, 40 px rows, row hover, sortable headers with an arrow plus `aria-sort`, filter bar, skeleton rows while loading, empty state row, keyboard row focus with Enter to open. |
| Status chip | Icon + text, tinted background, 6 px radius. Kinds: ok, risk, blocked, neutral, w1, w2. |
| Panel | Surface, 1 px line, 10 px radius, header row 44 px. |
| Tabs | Underline style, brand underline on the active tab, arrow-key navigation. |
| Dialog | Focus trap, Esc closes, primary on the right. Irreversible actions repeat the object ("Archive A00141"). |
| Toast | Bottom-left, 6 s, with an action ("Undo") when the action is reversible. |
| Stepper | Horizontal on desktop, vertical on phone. Done steps show a check and timestamp, the current step is in brand colour, future steps are muted. |
| Progress | Thin rail (4 px) plus a tabular percentage. It animates its width over 200 ms on change, which is the only "moving" element on most pages. |
| Empty state | A small line illustration (inline SVG, 1.5 px stroke, drawn per context), one sentence on what this is, and the next action. |
| Command palette | Ctrl+K: jump to a project ID, page or action. Arrow keys, Enter, Esc. |
| `VirtualShelf` | A grid of slots matching the real shelf (`led_index`). Unlit slots are dark grey; the lit slot glows in warehouse colour with the SKU in mono. Scan result: a green outline with "Match", or a red outline with "Wrong item — expected BRK-AC-20". With reduced motion, blink becomes solid. |
| Map marker | Small circle: brand for projects, warehouse colour for warehouses, a vehicle glyph for trucks. The selected marker gets a ring. Labels are in mono. |

## 7. UX rules

1. One primary action per screen.
2. Always show system status (saving, live connection, hardware mode "Simulated").
3. Confirm irreversible actions and offer undo when possible.
4. Labels above inputs, inline validation, never lose typed input.
5. Tables have sort, filter, loading and empty states.
6. Touch targets are at least 48 px on the tablet and 44 px on the phone, with 8 px gaps.
7. Error messages say what happened and what to do ("Stock is 3, cart needs 8. Lower the quantity or
   tell purchasing.").
8. One word per concept: **project** (never job or order), **cart**, **pick**, **dispatch**,
   **crew**, **incident**.
9. Everything is reachable by keyboard; the focus ring is always visible.
10. Fewer steps for frequent tasks (the pick flow is tap, scan, add; approve is one tap plus confirm).
11. Dates look like "Tue 2 Dec" and times use the 24-hour clock. Numbers use a space as the thousands
    separator and always show units: "1 240 TND", "427 kg", "3.6 kWp".
12. Copy uses specific verbs ("Approve cart", "Send to dispatch"), no exclamation marks and no
    greetings.

## 8. Pre-delivery checklist (used in the QA loop)

- [ ] One primary action; header has title + context line.
- [ ] Only the type scale sizes (12, 13, 14, 16, 20, 28).
- [ ] Tokens only — no raw hex in components.
- [ ] Blue and orange used only for warehouse identity.
- [ ] Status = icon + text.
- [ ] Contrast checked (text 4.5:1, controls 3:1).
- [ ] Loading skeleton, empty state with a next action, and a human error state.
- [ ] Keyboard: tab order, visible focus, Esc closes dialogs.
- [ ] Touch: 48 px tablet / 44 px phone.
- [ ] Screenshots at 1440, 1024 and 390 with no horizontal scroll.
- [ ] `prefers-reduced-motion` respected; animation 120–200 ms ease-out, no bounce.
- [ ] No blacklist items (gradients, glass, emoji, KPI tiles with arrows, card grids for tables, John Doe).
- [ ] "Simulated data" footer visible.
- [ ] Role guard: a wrong role gets a clear "not available for your role" page.
