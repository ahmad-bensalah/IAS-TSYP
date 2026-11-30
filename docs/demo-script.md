# Demo script (5 minutes)

Start with `make demo` and open <http://localhost:5173>. Use two browser windows, or sign out and
in again. Times are approximate. Every number on screen is simulated.

## 0:00 The problem (20 s)
"GPC installs solar kits around Sfax. Three breakers look alike, a wrong kit burns an inverter, and
wasted trips cost fuel. One project card, seen differently by each person, fixes this, and we
measure it."

## 0:20 Happy path, part 1: the manager (60 s)
1. Sign in as **E01**. Show **Today**: the alerts strip, the board by stage, the map and the
   timeline.
2. Click **New project**:
   - client "Demo Client", Sakiet Ezzit, click the map to place the pin;
   - template T3.6, launch date in 3 days, STEG approved.
   - The kit check is green. Click **Create project**: it becomes **A00141** at 5%.
3. **Accept** (10%), then **Send to warehouses** (15%). Point out that the warehouses get only
   the project ID.

## 1:20 Scenario 2: wrong kit is blocked (30 s)
- Click **New project** again. In Materials, set PV-450 to 0 and PV-550 to 10. The kit check
  turns red: *"DC/AC ratio 1.53, above 1.3: panels too strong for the inverter"*.
- Create the project and try **Accept**: it is refused with that reason. *Blocked before
  approval.*

## 1:50 Scenario 3: wrong pick, then a good pick (60 s)
1. Sign in as **E03** (Warehouse 2, orange). The queue shows **A00141** only, with no client.
2. Tap **BRK-AC-20**: slot B1-04 lights orange on the virtual shelf.
3. **Simulate scan**, then pick **BRK-AC-32** (the look-alike): the shelf turns **red**, "Wrong
   item", and stock is unchanged.
4. Scan the right box: green "Match". Pick the other lines, then **Approve cart**.
5. Sign in as **E02** (W1, blue), pick and approve. The card reaches 25%, then **55% merged**
   with a box colour. Open **Labels** to show project ID, colour and QR.

## 2:50 Scenario 5: dispatch (50 s)
1. As **E01**, open **Dispatch** on the launch day and press **Plan**. Read the reasons: payload,
   seats, licence C, electrician, driver rest. Click **Approve trip** (70%).
2. Show a joined trip on a day with two nearby projects (detour ≤ 30 km). Show the deferral
   reason for a far project such as Bizerte, and the **Override** button.
3. Click **Report breakdown** on the trip's vehicle. The trip is re-planned on another vehicle.

## 3:40 Field: the crew (50 s)
1. Sign in as the driver named on the trip, at phone width.
   - Consent screen: allow position.
   - Use the **virtual gate**: crew cards, truck tag, kit tag. Gate green, 85%.
2. **Record departure**, then **I have arrived**. Take the before photo and start the timer.
   Stop it, take the after photo, then **Back at the warehouse**: 95%.
3. Show the **Live map** with the simulated truck.

## 4:30 Close the card and show the proof (30 s)
1. As **E01**:
   - **Final check**: tick "remaining payment received". The card is done at 100% and moves to
     after-sales.
   - Archive with the demo override. Show the timeline: every step timestamped.
2. As **E04**, the **Stock runway** shows PV-550 runs out at a named project, with the latest
   order date.
3. Open `simulation/REPORT.md`: "B costs 45% less than A in this model. Most of it is avoided
   incidents; without them, about 10%. B is late more often." *Measured, not promised.*

## If something goes wrong
- **Idle alert:** propose a date on a new card and wait 1 minute (demo mode). A second
  notification arrives.
- **Incident:** on a merged card, click **Raise incident**. A red ticket appears and the card goes
  back to the stock request, with the same pick flow.
- **Reset:** `make reset` restores the seed.
