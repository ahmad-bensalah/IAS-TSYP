# Simulation report: manual planning vs our engines (December 2026)

**Everything here is simulated.** The numbers come from a model of GPC's work, filled with the fake
seed data and the assumptions listed below. They show how the engines change the work. They are
not a promise of savings. Re-run with `make simulate` (`simulation/run.py`, 100 seeds, about 1 min).

## Setup
- **What is simulated:** every working day of December 2026 (22 days) for the 20 projects of
  `projects.csv`, with real availability from the seed:
  - V03 is broken down on 10–11 December and V02 is in service on 16 December;
  - employees are on leave or sick as listed;
  - the 4 scenario incidents of `incidents.csv` are included.
- **Each seed changes:**
  - when pending STEG approvals arrive;
  - install times (±1 h);
  - random picking and kit errors.
- **Same world for both:** A and B face the same world within a seed.

| | Policy A: manual | Policy B: our engines |
|---|---|---|
| Order | requested date | 100% paid first, then urgency, then distance (M2 parts) |
| Vehicle and crew | first free vehicle that carries the load, first free people | M3: payload, seats, licence C, electrician, 24 h rest, cost rule |
| Trips | one project per trip | can join two nearby projects (detour ≤ 30 km) |
| Kit check | none | M1 at acceptance and departure |
| Picking | no scan check | light + QR check on look-alike breakers |
| Far project | sent anyway (overnight) | deferred, then forced as an overnight trip after 2 deferrals |

## Results (100 seeds, mean ± standard deviation)

| Metric | A manual | B engines | Difference |
|---|---:|---:|---:|
| Kilometres | 2 728 ± 256 | 2 354 ± 91 | −14% |
| Fuel cost (TND) | 539 | 605 ± 16 | **+12%** (B uses the Canter truck for joined trips) |
| Labour cost (TND) | 5 150 ± 72 | 4 981 ± 164 | −3% |
| Idle crew hours | 62 ± 13 | 1.8 ± 5.3 | −97% |
| Wrong picks | 2.0 ± 1.0 | 0.11 ± 0.34 | −95% |
| Kit errors (mismatch or missing part) | 2.6 ± 0.8 | 0.08 ± 0.27 | −97% |
| Incident cost (TND) | 4 899 ± 912 | 280 ± 465 | −94% |
| …of which the 4 scenario incidents | 4 270 | 163 | |
| Driver rest violations (< 24 h) | 8.1 | 0 | |
| Late projects (served after the requested date) | 0.16 | **2.2 ± 1.1** | **worse** |
| Trips (joined trips) | 20 (0) | 17.8 (2.2) | |
| **Total cost (TND)** | **10 588 ± 908** | **5 866 ± 506** | **−45%** |
| Total cost without the 4 scenario incidents | 6 318 ± 908 | 5 704 ± 506 | −10% |

![Total cost](out/total_cost.png)
![Metrics](out/metrics.png)

## How to read it honestly
1. **Most of the gap comes from avoided incidents.** The 4 scenario incidents (wrong breaker,
   burnt inverter, breakdown, missing earth cable) cost 4 270 TND under A. B's checks prevent three
   of them and soften the breakdown. Without them, routing and planning alone save about
   **10%** (≈ 600 TND for the month).
2. **B is not better on everything.**
   - **Fuel:** fuel is up 12%, because a joined trip needs the Canter truck (14 l/100 km).
   - **Late projects:** B is late on about 2 projects a month instead of 0.2. It respects the
     24 h rest and refuses wasteful trips, so some projects wait a day or two. Under A the same
     schedule is reached by breaking the rest rule about 8 times a month.
3. **Spread:** the 5th–95th percentile range of total cost does not overlap between A and B in
   any seed.

## Sensitivity (30 seeds each)

| Case | A total (TND) | B total (TND) | Saving |
|---|---:|---:|---:|
| Baseline | 10 862 | 6 085 | 4 777 TND (44%) |
| Wrong-pick probability 1% | 10 784 | 6 033 | 4 751 TND (44%) |
| Wrong-pick probability 5% | 10 973 | 6 078 | 4 895 TND (45%) |
| Fuel price −20% | 10 745 | 5 946 | 4 799 TND (45%) |
| Fuel price +20% | 10 979 | 6 212 | 4 767 TND (43%) |
| B residual errors 30% of A (instead of 10%) | 10 862 | 6 347 | 4 515 TND (42%) |
| Join detour limit 15 km | 10 862 | 5 907 | 4 955 TND (46%) |

The saving barely moves with the wrong-pick rate or the fuel price, because it is dominated by the
avoided incidents. The assumption that matters most is how often errors still happen with the
checks in place (B residual).

One result goes against intuition: a **tighter** join limit (15 km) makes B cheaper. A joined trip
needs the Canter truck, and its fuel use can cancel the kilometres saved. Before trusting the
join rule, check this with GPC's real fuel figures.

## Assumptions (to confirm with GPC)
| Assumption | Value |
|---|---|
| Wrong pick, manual, per look-alike line (2 breaker lines per kit) | 3% |
| Kit mismatch without compatibility check, per project | 1% |
| Missing part without BOM check, per project | 2% |
| Errors that still happen with our checks | 10% of the manual rates |
| Rework after a wrong pick / a missing part | 4 h / 5 h of crew time + a return trip |
| Burnt inverter (mismatch) | 2 300 TND (incidents.csv I02) |
| Breakdown with re-dispatch | 25% of the I03 cost remains |
| Fuel 2.525 TND/l, labour 12 TND per person-hour, speed 60 km/h, road = straight line × 1.3 | |
| Kerkennah ferry 60 min each way, 40 TND | |

## Files
- `out/results_by_seed.csv`: every metric for every seed and policy.
- `out/summary.csv`: mean, standard deviation, 5th and 95th percentile.
- `out/sensitivity.csv`: the sensitivity table.
- `out/total_cost.png`, `out/metrics.png`: the charts.
