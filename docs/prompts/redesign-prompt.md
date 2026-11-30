# GPCOps redesign: from admin template to a product a solar company would buy

## Role
Act as a principal product designer and a senior frontend engineer working in the existing GPCOps
repository. You redesign the **experience**; the engineering underneath stays.

## Context (read before anything else)
- **Repository:** `gpc-erp/`.
  - Backend: FastAPI + SQLModel + OR-Tools.
  - Frontend: React 18 + Vite + TypeScript + Tailwind + Leaflet + lucide-react, fonts IBM Plex
    (self-hosted).
- **Read first:** `README.md`, `DECISIONS.md`, `design-system/MASTER.md`, `docs/design-review.md`,
  `docs/demo-script.md`.
- **Roles (passwordless demo sign-in):**

  | ID | Role |
  |---|---|
  | E01 | Project manager |
  | E02 | Warehouse 1 |
  | E03 | Warehouse 2 |
  | E04 | Purchasing |
  | E07–E15 | Crew (phone) |

- **Source of truth:**
  - Business state: the backend API and the state machine (`backend/app/state_machine.py`).
  - Hardware: the payloads of `backend/app/services/hardware.py` (`gpc/{wh}/led/set`, `led/clear`,
    `gate/feedback`, `tower/set`), received over SSE.
- **Baseline:** `make test` gives 28 passing. `npx tsc -b` and `npm run build` are clean.
- **Code freeze: 10 December 2026.**

## The problem to solve
Engineering is about 8/10; experience is about 5/10. The screens explain in sentences what they
should show:
- the kit is a list of codes like `CAB-MC4-F`;
- the map is a grid without streets;
- the sign-in is a list of names;
- nothing moves when a card advances.

**Goal:** a judge understands what GPCOps does within 5 seconds of the first screen, and every
screen shows its information as a picture when a picture is clearer than text.

## Hard rules
1. **No backend rewrites.**
   - No API, permission or state-machine change, except new read-only endpoints when a visual truly
     needs data that is not exposed yet. Each one needs a role guard and a test.
2. **No fake data.**
   - Every number, part, slot, vehicle and position comes from the API.
   - Simulated data stays labelled "Simulated".
   - If a value is missing, show "not available", never an invented one.
3. **No removed features** and no disconnected demo screens.
4. **Offline first.**
   - Every screen must work with no internet (one laptop at the jury).
   - Online-only extras, such as street tiles, need an automatic offline fallback.
   - No CDN fonts, no remote images.
5. **Colours: GPC logo palette.** Change values only in `frontend/src/styles/tokens.css`.

   | Token | Value | Use |
   |---|---|---|
   | Actions / brand | `#0B7A3E` (leaf green) | buttons, links, focus |
   | `--w1` | `#1870B0` (logo blue) | **Warehouse 1 only** |
   | `--w2` | `#E8892F` | **Warehouse 2 only** |
   | `--sun` | `#F8E800` | decorative accent, never text on a light background |
   | ok / risk / blocked | | status, always with an icon and text |

   - No navy or orange accent themes, no gradients as decoration, no glass blur.
6. **Sign-in stays passwordless** (demo). Redesign it; do not add a password form or any role
   bypass.
7. **Images:**
   - Illustrations are SVG drawn in the repo: parts, kits, the sign-in scene, empty states.
   - No stock photos, no AI-generated photos, no remote images.
8. **Dependencies:** allowed new ones are `three`, `@react-three/fiber` and `@react-three/drei`.
   - Pin exact versions and lazy-load them so they are not in the main bundle.
   - Anything else needs a written reason in `DECISIONS.md`.
9. **Accessibility:**
   - Contrast AA.
   - Touch targets 48 px on the tablet and 44 px on the phone.
   - Full keyboard use and visible focus.
   - `prefers-reduced-motion` respected.
   - Every visual has a text equivalent for screen readers.

## Work, in priority order (cut from the bottom if time runs out)
Report after each step in 5 lines: done, screenshots, what is next, what you cut, any question.
Keep `make test`, `tsc` and `build` green after every step.

### 1. Parts and kit visuals (highest value)
- **Part icons:** a `PartIcon` component, one consistent line-and-fill SVG per category: panel,
  inverter, DC breaker, AC breaker, cable male, cable female, earth cable, rail 2 m, rail 1 m,
  clamp, ballast stone, breaker box, inverter box, cable ties.
- **Look-alike breakers:** the three breakers must be told apart **visually**, by pole count,
  rating label and DC/AC marking, not by colour alone.
- **Kit diagram:** a `KitDiagram` component draws the real kit from the API.
  - A roof with exactly N panels (8 or 10).
  - The inverter, the breakers in their box, and cables and rails as counted stacks.
  - Each M1 failure is drawn on the part it concerns. For example, panels and inverter turn red
    with "1.53 > 1.3" on the connection, and a missing earth cable shows as a dashed empty
    outline.
- **Where it appears:** use `KitDiagram` on New project, Project detail and the crew mission. Use
  `PartIcon` everywhere a SKU appears.

### 2. Manager home ("Today")
- **Top band:** a visual pipeline of the 6 board stages, with counts and the cards' progress rings.
  Clicking a stage filters the board.
- **Four operational numbers, each with its source and a link:**
  - cards in flow;
  - trips today;
  - items to order this week;
  - open incidents.
  - No trend arrows, no numbers without a meaning.
- **Board cards:** a progress ring, the box-colour swatch and a mini kit glyph. When state changes
  over SSE, a card animates to its new column (FLIP animation, 200 ms).
- **Alerts:** at most 3 sentences on the whole page; everything else is chips, icons and numbers.

### 3. Warehouse: 3D twin
- **Scene:** a 3D shelf matching `warehouses.led_slots` and `items.led_index`, with boxes labelled by
  `PartIcon` and the SKU. It is driven by the same SSE hardware messages as the 2D shelf.
- **Behaviour:**
  - The lit slot glows in the warehouse colour.
  - A correct scan slides the box out and flashes green.
  - A wrong scan shakes the box and turns the slot red.
  - Approving the cart returns the camera to rest.
  - Simple orbit controls with a reset button.
- **Fallback:** the current 2D shelf stays as the fallback for reduced motion, no WebGL, or a
  manual toggle. The two must always show the same state.
- **Pick screen:** large pick cards (part icon, quantity in 28 px type, slot code). At most 3 taps
  from choosing a line to a counted pick.
- **Gate (optional if time):** a 3D gate arch on the crew gate step where the truck rolls through
  on "ok".

### 4. Map
- **Online:** Leaflet with OpenStreetMap standard tiles, with attribution, light interactive use
  only and no bulk download, per the OSM tile policy.
- **Offline:** the current grid with town labels, switched automatically when tiles fail to load.
- **Content:** vehicles from `/api/map` move smoothly between polls.
  - The trip path is a straight line, labelled "approximate route (simulated)".
  - Never draw a road path the data does not have.

### 5. Sign-in
- **Layout:** GPCOps logo, one sentence, and an SVG scene (rooftops with panels, a warehouse, a
  truck).
- **Role cards:** 4 role cards (manager, warehouse 1, warehouse 2, purchasing), each with an
  illustration and the person's name, plus "Field crew" opening the crew list.
- **Label:** "Demo access, simulated data".

### 6. Everything else
- **Screens:** dispatch (trip cards with vehicle and crew avatars, reasons collapsed behind
  "Why?"), purchasing runway, project detail, archive, admin, crew mission. Apply the same
  components; remove explanatory sentences that a visual now carries.
- **Motion:**
  - progress tweens;
  - drawer and dialog transitions (150–200 ms);
  - a pick confirmation pulse.
  - Nothing animates without a cause.

## Done means
- **Checks:** `make test` is 28/28 or more, and `npx tsc -b` and `npm run build` are clean.
- **Bundle:** the main JS stays under 600 kB; the 3D code is in its own chunk.
- **Screenshots:** `node scripts/screenshots.cjs` at 1440, 1024 and 390, then reviewed. Every redesigned
  screen scores at least 8 on each line of the design review in `docs/design-review.md` (update
  it).
- **5-second test:** from the manager home alone, without scrolling at 1440, a reader can answer:
  - how many projects are in flow;
  - what is blocked;
  - which trips leave today;
  - what must be ordered.
- **Warehouse test:** a wrong look-alike breaker is obvious within 1 second in both 3D and 2D, and
  stock does not change. The existing test still passes.
- **Offline test:** with the network blocked, every screen loads and the map falls back.
- **Demo video:** re-recorded with `node scripts/record_demo.cjs`. Captions must say when a step is
  done behind the scenes.

## Deliverables
1. **Summary:** what changed, screen by screen, with before and after screenshots in
   `docs/screenshots/`.
2. **New components and their props:** `PartIcon`, `KitDiagram`, `WarehouseTwin3D`, `StagePipeline`,
   `ProgressRing`, …
3. **Dependencies added:** with exact versions and the reason for each.
4. **How the 3D twin is driven by state:** which SSE messages, and what the fallback rules are.
5. **Map provider, licence and fallback.**
6. **Test, type-check and build output.**
7. **Known limitations and what was cut.**
8. **Records kept up to date:** `DECISIONS.md` and `design-system/MASTER.md` reflect every new rule.
