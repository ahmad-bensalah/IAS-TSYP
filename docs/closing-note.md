# Closing note

## Finished and tested
- **Project card:** NEW → ARCHIVED in one state machine, with every step timestamped. A00141 goes
  end to end in an automated test.
- **Warehouses:** project ID only (privacy test), virtual LED shelf, QR scan check (a wrong
  look-alike breaker gives red and leaves stock unchanged), stock moves only on approval, box
  colour on merge, printable labels, cycle counts.
- **M1 compatibility** blocks the 10 × 550 W + 3.6 kW kit, wrong or oversized breakers and missing
  parts, at acceptance and at departure.
- **M2 ranking**, with every part and its reason; STEG-pending projects are excluded.
- **M3 dispatch (OR-Tools):** payload, seats, licence C, electrician, 24 h rest, joins of nearby
  projects, deferral of wasteful trips with the reason, manager override, Kerkennah ferry,
  re-dispatch after a breakdown.
- **M4 forecast** (days of cover, 7-day forecast, reorder quantity, latest order date, rising flag)
  and **M5** (supplier ranking, most consumed).
- **Crew PWA:** consent, virtual gate, departure, arrival with GPS only with consent, photos (type,
  size and content checked, random names), install timer, return.
- **Incidents:** red ticket, back to the stock request, same pick flow, same crew. Idle alert in
  demo mode.
- **Simulation:** 100 seeds, A vs B, with an honest report.
- **Tests:** 28 backend tests passing (`make test`).

## Simulated, not real
- All data: people, clients, plates, prices, stock, history, photos.
- Hardware: the shelf, gate and tower are on-screen twins (`HARDWARE_MODE=fake`). The MQTT link of
  appendix A is not written yet.
- GPS: the vehicle moves on a straight line at an adjustable speed. Phone GPS is used only with
  consent.
- Road distances are straight line × 1.3. Coordinates are approximate.
- Every value marked *assumption* in `DECISIONS.md` and the admin page.

## Missing or partial (by priority)
1. **Design QA loop** for the remaining 12 screens (see `docs/design-review.md`). An accessibility
   pass with a screen reader has not been done.
2. **Security review.**
   - Done: server-side role and object checks, the privacy test, Pydantic validation, photo checks,
     login rate limit, JWT secret in `.env`, limited CORS.
   - Still to do: an independent review pass and rate limiting of the demo endpoints.
3. **Offline map tiles:** the map uses an offline lat/lon grid with town labels. Cached tiles can
   be plugged in with `VITE_TILE_URL`.
4. **LATER items not started:** Commercial (M7 leads; the data is seeded) and HR (M6 scores).
5. **Appendix A:** a real MQTT link (`paho-mqtt`) behind `HARDWARE_MODE=mqtt`.
6. **Frontend tests:** the end-to-end flow is tested through the API, not through the browser.
