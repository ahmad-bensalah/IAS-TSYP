# GPCOps: project-card ERP for a solar installer in Sfax

A student prototype for the IEEE IAS TSYP14 challenge. One **project card** travels from 0% to
100% and then to the archive, and each person works on their own desk:

- the **project manager** plans;
- **two warehouses** pick by project ID only, with an LED shelf and QR check;
- **purchasing** watches the stock runway;
- **crews** follow the mission on their phone.

**All data is simulated.** The brands and towns are real. People, plates, prices, stock and dates
are invented. Hardware is simulated on screen as digital twins (`HARDWARE_MODE=fake`).

## Run it

You need Python 3.11+, Node 18+ and `make`.

```bash
make demo
```

This creates `.venv`, installs the packages, writes `.env` with a random secret, resets the
database, imports `data/seed/*.csv`, adds the simulated history, and starts:

- app: <http://localhost:5173>
- API docs: <http://localhost:8000/docs>

Pick a desk on the sign-in screen and enter the password. Every seeded account starts with the
password `gpc2026` (stored only as a PBKDF2 hash); change it on a real deployment.

| ID | Role |
|---|---|
| E01 | Project manager (also admin) |
| E02 | Warehouse 1, blue |
| E03 | Warehouse 2, orange |
| E04 | Purchasing |
| E07–E15 | Crew (drivers E07, E09, E12, E15; electricians E08, E13) |
| E16, E17 | Technical engineers (site visits) |
| E18 | Technical manager (kit approval) |

Other commands:

| Command | Does |
|---|---|
| `make test` | 35 backend tests: every transition, forbidden transitions, the engines, privacy, login, the full happy path |
| `make e2e` | browser end-to-end tests (Playwright): full project life cycle (16 checks) and the client request flow (6 checks); needs `make demo` running and a fresh database |
| `make simulate` | the December experiment: 100 seeds, CSV and charts in `simulation/out/` |
| `node scripts/screenshots.cjs` | design QA screenshots at 1440 / 1024 / 390 px (servers running) |

## Client portal

- Request an installation: http://localhost:5173/request
- Track a request: http://localhost:5173/track (sample codes: SFX7Q2M9KA new, THY9C3L5WD visit planned, MDN2H7P4QE assistant, SKE5V1R8MF kit to review, AGR3K6W2ZT in progress)
- Staff: E16 technical engineer (Site visits), E18 technical manager (Technical reviews); project manager has Requests. Password `gpc2026`.
- AI checks of photos need `GROQ_API_KEY` in `.env`; without it, rule checks apply.

## What is inside

| Part | Where |
|---|---|
| State machine (one module, every transition) | `backend/app/state_machine.py` |
| M1 compatibility, M2 ranking, M3 dispatch (OR-Tools), M4 forecast, M5 analytics | `backend/app/engines/` |
| Engine constants (one place, editable on the admin page) | `backend/app/constants.py` |
| Virtual shelf, gate, tower (same payloads as MQTT, appendix A) | `backend/app/services/hardware.py`, `frontend/src/hw/` |
| GPS simulator | `backend/app/services/gps.py` |
| Seed import and one year of simulated history | `backend/app/seed.py`, `scripts/seed_history.py` |
| Design system and tokens | `design-system/MASTER.md`, `frontend/src/styles/tokens.css` |
| Simulation experiment and report | `simulation/run.py`, `simulation/REPORT.md` |

## Documents

- [Demo script (5 minutes)](docs/demo-script.md)
- [User manual, one page per role](docs/user-manual.md)
- [Architecture and state diagrams](docs/architecture.md)
- [API overview](docs/api.md) (full interactive docs at `/docs`)
- [Design review](docs/design-review.md)
- [Decisions and assumptions](DECISIONS.md)
- [Simulation report](simulation/REPORT.md)
- [Closing note: finished, simulated, missing](docs/closing-note.md)
