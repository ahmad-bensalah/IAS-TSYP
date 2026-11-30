# User manual

Sign in by picking your name (demo: no password). You see only your own desk. Press **Ctrl K**
anywhere to jump to a project ID or a page. The bell shows your notifications. Everything is
simulated data.

---

## Project manager (E01)

**Today** is your home:
- **Alerts:** blocked cards (red icon) and cards at risk (amber icon).
- **Board:** columns by stage, with counts.
- **Map:** warehouses, active projects and the simulated truck.
- **Timeline:** the latest events.

**Day-to-day tasks**

| Task | How |
|---|---|
| New project | **New project**: client, town, map pin, template (materials editable), dates, STEG. The kit check runs while you edit. |
| Accept or delay | Open the card. **Accept** runs the compatibility check (M1). **Delay** sets a new launch date. |
| Choose what to launch first | **Ranking**: score 0–1. Click a row to see the five parts and their reasons. STEG-pending cards are excluded (R11). |
| Send to warehouses | **Send to warehouses** creates one cart per warehouse with the project ID only. |
| Plan a trip | **Dispatch**: pick the day, press **Plan**, read the reasons, **Approve trip** (needs both carts merged). Use **Override** on a deferred project to plan it anyway. |
| Vehicle broke down | **Dispatch**, then **Report breakdown**: its trips are re-planned. Approve the new proposal. |
| Close a project | On an installed card, **Final check**: confirm the remaining payment. The card moves to after-sales. |
| Incident | **Raise incident** on any card in flow: a red ticket, and the card goes back to the stock request. |
| Constants | **Admin**: engine weights and limits, virtual hardware, rules, event log. |

---

## Warehouse 1, blue (E02) and Warehouse 2, orange (E03)

You only see **project IDs**, never client names or places.

1. **Pick queue**: tap a cart (project ID). Red-edged carts are incident tickets.
2. Tap a **line**: its slot lights on the virtual shelf.
3. Choose **Retrieve** (or **Add back** to return extra items) and set the quantity.
4. **Scan** the box QR with the camera, or use **Simulate scan** in the demo.
   - **Green "Match"** means the quantity is added to the cart.
   - **Red "Wrong item"** means nothing is added and stock does not change (rule R01). Put the box
     back and take it from the lit slot.
5. When every line is scanned, use the big **Approve cart** button. Stock changes only now
   (rule R02).
6. Under **Recently approved**, open **Labels** and print: project ID, box colour, QR.

**Cycle count:** type what is on the shelf. The expected quantity and the variance appear after
you type. Saving corrects the stock and logs each change.

---

## Purchasing (E04)

| Page | What it tells you |
|---|---|
| **Stock runway** | Days of cover per item against the supplier lead time (dashed line), sorted by risk. The **reorder proposal** gives the quantity and the **latest order date**: the first project that would run the stock out, minus the lead time. **Order** places a purchase order. |
| **Orders** | Open and past orders, late deliveries. **Receive** adds an order to stock. |
| **Suppliers** | Score = 0.5 quality + 0.3 on-time rate + 0.2 lead time; most-consumed items by value. |
| **Inventory** | Full and rotating counts with variances in units and TND. |

---

## Crew (E07–E15), phone

The app is installable (add to home screen).

1. **First time:** the consent screen explains what is recorded: step times, photos, and your
   position at arrival only if you allow it. It is for traceability and safety.
2. **Mission:** client, place (tap to open the map), vehicle, crew, materials.
3. Follow the one big button each time:
   - **Virtual gate:** tap every crew card, the truck tag, then the kit tag. The gate goes green
     when all are there and the carts are approved.
   - **Record departure.**
   - **I have arrived:** with your position if allowed.
   - **Take the before photo.**
   - **Start install timer**, then **Stop timer** when the installation is done.
   - **Take the after photo.**
   - **Back at the warehouse.**
4. **Report a problem** raises a red ticket. The office is notified.
