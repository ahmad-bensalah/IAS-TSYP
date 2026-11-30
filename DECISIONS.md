# Decisions and assumptions

Every default chosen without asking is recorded here. **Assumption** marks a value to confirm with
GPC. All data is simulated.

## Process
- **Skills.** `ui-ux-pro-max` and `frontend-design` are installed into `.claude/skills/` and
  followed by hand from their `SKILL.md` files. The first install attempt was blocked by the
  session's safety check; it was retried once the user explicitly asked for it. The Skill Pack of
  the brief stays the minimum bar.
- **Recommender vs brief.** `ui-ux-pro-max` proposed a blue primary and an orange accent. Blue and
  orange are reserved for warehouse identity (domain rule), so the brand colour stays deep teal
  `#0F6E56`.
- **Python 3.13** (the brief says 3.11+). SQLModel 0.0.50 requires timezone-aware datetimes by
  default, so the models use `NaiveDatetime`: all timestamps are local Sfax time on one laptop.
  MQTT `ts` fields are ISO-8601 UTC as the appendix requires.

- **Palette from the GPC logo.** The brand action colour is the leaf green, deepened to `#0B7A3E`
  for AA contrast. W1 uses the logo blue `#1870B0`. Sun yellow `#F8E800` is a decorative accent
  only. Teal is retired.

## Data
- **Base seed** (`data/seed/*.csv`) is imported unchanged. Client names live only in `client`, not
  in `project`, so warehouse queries cannot leak them by accident.
- **History** (`scripts/seed_history.py`, fixed seed 2026, reference "today" 29 Nov 2026):
  - 114 completed projects (Jan–Nov, summer peak) plus 6 in progress, giving 120 historical
    projects with IDs A00021–A00140, so the next new project is **A00141** (the demo ID).
  - The 15 most recent completed projects are in **AFTER_SALES**; older ones are **ARCHIVED**.
    "Archived" in the seed means the after-sales follow-up file is closed. The warranty column
    still shows the real warranty end (24 months), so the archive list stays honest.
  - 90 days of stock movements, 26 purchase orders (late-delivery bias per supplier, so the ranking
    is meaningful), 12 closed incidents, 1 full count plus 2 rotating counts, 40 leads, and
    229 generated placeholder photos labelled "Before" / "After (simulated)" (no stock photos).
  - The 4 scenario incidents from `incidents.csv` are dated December. They are stored with
    `status=scenario` and feed the simulation; they are not open tickets in the app.
- **Coordinates** of Sfax districts and nearby towns are approximate (± 2 km jitter). Road distance
  is straight-line × 1.3, the same factor as the base seed (assumption).
- **Kerkennah:** a trip goes W1 → Sfax ferry port → (ferry) → Sidi Youssef → site. The ferry
  takes 60 min each way including boarding and costs 40 TND per vehicle for the round trip
  (assumptions). Port coordinates are approximate.
- **rated_w** is derived from the item name ("450 W" → 450, "3.6 kW" → 3600).

## State machine
- **One module** (`backend/app/state_machine.py`) holds every transition. Each transition checks the
  role and the current state, runs its guard, writes an event and sets the progress.
- **Progress values:** NEW 0, DATE_PROPOSED 5, ACCEPTED 10, STOCK_REQUESTED 15, PARTIAL_PICKED 25,
  MERGED 55, DISPATCH_APPROVED 70, LOADED 85, ON_SITE 90, INSTALLED 95, DONE / AFTER_SALES /
  ARCHIVED 100. The brief fixes 25 / 55 / 70 / 85 / 95 / 100; the others are our choice.
- **DONE is followed immediately by AFTER_SALES** (one click for the manager, two events in the log).
- **INSTALLED (95%)** requires the before photo, the after photo, a stopped install timer and the
  crew back at the warehouse ("Back at warehouse" button).
- **Archive** is only allowed after the warranty ends. In demo mode the manager can override, and
  the override is written in the event.
- **Incident:** any role can raise one. It creates a red ticket `TKnnn` and new carts only for the
  lines named (default: the full kit). The card goes back to STOCK_REQUESTED. After the re-pick the
  card merges again, keeps its box colour, and re-uses the same crew and vehicle. The trip
  timestamps restart. The ticket closes at INSTALLED.
- **Re-dispatch** (vehicle breakdown) is a system transition DISPATCH_APPROVED → MERGED. The new
  proposal waits for the manager's approval.
- **Box colours:** 8 named colours (blue, orange and red excluded), choosing the least used among
  cards in flow.
- **Idle alert:** fires once per proposed date, only for cards created in the app (not for seeded
  history). It takes 48 h normally and 1 min in demo mode (both settings).

## Engines
- **M1:** the AC breaker must be the smallest standard rating ≥ 1.25 × inverter W / 230 V (16, 20,
  25, 32, 40 A…). An oversized breaker is rejected because it would not protect the cable; this is
  how a 32 A breaker in a 3.6 kW kit is caught.
- **M2:** weights crew 0.25, distance 0.20, payment 0.25, stock 0.15, urgency 0.15 (editable).
- **M3:**
  - Plans one day at a time; consecutive days are chained so the 24 h rest uses real return times.
  - A **joined trip** (two projects in one vehicle) means two sub-crews installing in parallel, so
    it needs at least 4 seats: in practice only the Canter. Two installs of 6–8 h cannot fit
    sequentially in a 10 h day.
  - R08 is applied per trip: at least one electrician (they do both electrical connections). GPC has
    only two electricians, so requiring two per joined trip would make joins nearly impossible.
  - Crew size = min(3, seats) for a single trip; min(5, seats) for a joined trip.
  - A trip is "wasteful" if its cost per kWp > 400 TND (assumption). It is deferred with the
    reason, and the manager can override.
  - Fuel price 2.525 TND/l, labour 12 TND per person-hour, late penalty 150 TND per day
    (assumptions).
- **M4:**
  - 7-day forecast = max(smoothed daily use × 7, committed kit lines in the next 7 days).
  - Reorder covers lead time + 30 review days of demand, plus safety stock (5 days), minus stock and
    incoming.
  - Latest order date = the date of the first project that would run the stock out, minus the lead
    time.
- **M5:** supplier score = 0.5 quality + 0.3 on-time rate + 0.2 lead-time score.

## Security and privacy
- **Demo login:** pick a seeded user and receive a JWT (8 h). No passwords. Roles are enforced on
  the server for every endpoint, with object checks for carts (own warehouse) and missions (own
  trip).
- **Warehouse API** returns only project ID, box colour, ticket and lines. A test asserts that no
  client field or client name appears.
- **Photos:** JPEG/PNG/WebP only, max 5 MB, verified with Pillow, random file name, path checked on
  read.
- **Rate limits:** login allows 20 per minute per IP (in memory).
- **GPS** is stored only after consent; without consent, arrival is recorded without a position.

## Redesign (Nov 30): light logistics-dashboard style
- **Direction:** the style comes from reference screenshots supplied by the team: light canvas, white
  rounded cards, one accent colour, a stat strip, a map card, list rows and shipment tracks. Only the
  style is followed; nothing is copied.
- **Accent:** GPC logo blue `#1870B0` (the team chose blue). Leaf green `#0B7A3E` is now kept for
  success actions only. W1 is also logo blue, so warehouses always appear as labelled `W1` / `W2`
  chips. This replaces the earlier green-accent rule.
- **Font:** Rubik (self-hosted, `@fontsource/rubik` 5.1.0) replaces IBM Plex Sans for the UI. It is
  closer to the reference's rounded look. IBM Plex Mono stays for codes.
- **Product photos** (`frontend/public/parts`, `frontend/public/fleet`) were supplied by the team.
  They are manufacturer and web images, used as *illustrative* product photos for this
  non-commercial student prototype. They need supplier permission before any commercial use.
  - All 17 parts now have a photo. BOX-INV uses a "PV combiner box" photo and BOX-BRK a breaker
    enclosure photo, supplied later by the team.
  - Photo and catalogue now agree (Nov 30):
    - the inverter catalogue entries were changed to **SolaX X1-Boost 3.6K / 5.0K** to match the
      photos (ratings unchanged);
    - CLAMP-AL is now an aluminium panel mid clamp;
    - RAIL-2M and RAIL-1M show an aluminium mounting rail (the same photo for both);
    - BRK-AC-32 shows a Legrand DX3 2-pole **C32** breaker, matching the item exactly.
  - V02 reuses the V01 photo (same model).
- **Map:** OpenStreetMap standard tiles, with attribution, for light interactive use only (OSM tile
  policy), toned to grey with a CSS filter. If no tile loads within 5 s, the offline grid is used
  instead.
- **Board:** the kanban columns are replaced by a filterable pipeline (stage chips with counts) and
  cards with progress rings. The first 9 cards are shown, plus a "Show all" button.
- **Production wording (team decision, Nov 30):** the interface no longer shows "demo", "simulated",
  "virtual" or "prototype" labels. The footer, sign-in notice, map chips, photo captions and scan
  button were renamed (e.g. "Simulate scan" became "Enter code"). The data is still invented sample
  data and the hardware still runs as on-screen twins (`HARDWARE_MODE=fake`). This is stated here,
  in the README and in the simulation report; say it aloud when presenting.
- **Map (Nov 30, final):** real OpenStreetMap tiles with attribution, lightly desaturated. The live map
  frames the active sites once, leaving room for the vehicle cards; after that the user's own zoom
  and pan are kept. In the production build the service worker keeps the tiles you have viewed, so
  the streets still show offline at the jury once the map has been opened online. This is cache
  as you browse; there is no bulk download (OSM tile policy). If no tile loads at all, the plain
  grid with town names is the fallback. The road lines from W1 to a site stay straight lines; no
  invented road route is drawn.

## Login, tests and motion (Nov 30)
- **Real login:** employee ID plus password. Passwords are stored as PBKDF2-HMAC-SHA256 with a random
  salt and 200 000 rounds (standard library, no new dependency), compared in constant time. The same
  message is shown for an unknown ID and for a wrong password. The initial password of every seeded
  account is `gpc2026` (README). The sign-in page still lists the desks and staff names, which suits
  an internal tool on the company network; a public deployment would hide that list.
- **Browser end-to-end test** (`scripts/e2e.cjs`, `make e2e`): 16 checks through the real screens,
  including:
  - wrong password, wrong kit, look-alike breaker rejected;
  - stock changes only on approval;
  - privacy on the warehouse screen;
  - gate check, crew mission and final check;
  - no JavaScript errors.

  Two warehouse cart lines are completed through the API, as the screen would do, to keep it fast.
- **Motion:**
  - vehicles glide to their new position (1.2 s ease-out);
  - project cards slide to their new place when their stage changes (FLIP, 260 ms), with the grid
    in pipeline order;
  - stat numbers count up (300 ms).

  All of it is off under `prefers-reduced-motion`.

## Client portal, site study and automatic sizing (Nov 30)
- Public portal: `/request` (name, phone, address, map pin) gives a tracking code; `/track/{code}` shows one animated scene per stage, a percentage and 8 milestones. The public view never returns the phone number or coordinates. Public endpoints are rate-limited (30/min/IP).
- Primary acceptance by the project manager. Distance to Sfax ≤ `survey_radius_km` (100, constants M8) → a technical engineer is assigned with a visit date; farther → the online assistant collects the information.
- Two new roles: technical engineer (site visits, 5-block survey, photos) and technical manager (approves the kit and answers for information collected by the assistant).
- Assistant: fixed questions with checks. Bill, roof and panel photos are read by an AI model through Groq (`GROQ_API_KEY`, model in `GROQ_MODEL`); if the key is missing or the call fails, rule checks apply. A SONEDE (water) bill is refused as not a STEG bill. National ID, ownership and STEG/ANME/PROSOL documents are stored only and never sent to the AI; the project manager cannot open ID documents.
- Grid-connected only: hybrid and off-grid answers are refused (not allowed for residential PROSOL installations in Tunisia).
- M8 sizing: yearly kWh × (1 + increase) / specific yield 1600 → target kWp; panels limited by 60 % of roof area; inverter DC/AC 0.9–1.3; three-phase sites get INV-T6/INV-T10 and a 4-pole AC breaker (BRK-AC4-16/20) sized for 3 × 400 V. The result passes M1 before it reaches the technical manager. Approval creates the client, a kit template `AUTO-Rxxxx` and the project.
- Shelf screen: the physical LEDs light in the warehouse. The ERP only marks the requested slot (outlined) and prints the scan result as text; no lit colours, red or blinking on screen.
