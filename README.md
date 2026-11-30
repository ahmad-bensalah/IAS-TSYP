# GPCOps

Project-card ERP for Green Power Company, a solar installer in Sfax (IEEE IAS TSYP14).
Clients request an installation, the site is studied, the kit is sized automatically, then one
project card goes through warehouses, dispatch and installation to after-sales.

Sample data only: people, prices, stock and dates are invented.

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
| `make e2e` | browser end-to-end tests (Playwright): full project life cycle (15 checks) and the client request flow (6 checks); needs `make demo` running and a fresh database |
| `make simulate` | the December experiment: 100 seeds, CSV and charts in `simulation/out/` |

## Client portal

- Request an installation: http://localhost:5173/request
- Track a request: http://localhost:5173/track (sample codes: SFX7Q2M9KA, THY9C3L5WD, MDN2H7P4QE, SKE5V1R8MF, AGR3K6W2ZT)
- AI checks of bills and photos need `GROQ_API_KEY` in `.env`; without it, rule checks apply.

## Code map

| Part | Where |
|---|---|
| API (FastAPI) | `backend/app/routers/` |
| State machine | `backend/app/state_machine.py` |
| Engines: M1 compatibility, M2 ranking, M3 dispatch, M4 forecast, M5 analytics, M8 sizing | `backend/app/engines/` |
| Requests, assistant, AI checks | `backend/app/services/requests_flow.py`, `chatbot.py`, `llm.py` |
| Hardware messages (shelf, gate, tower) | `backend/app/services/hardware.py` |
| Constants | `backend/app/constants.py` |
| Seed data and history | `data/seed/`, `backend/app/seed.py`, `scripts/seed_history.py` |
| Frontend (React) | `frontend/src/` |
| Simulation | `simulation/run.py` |
