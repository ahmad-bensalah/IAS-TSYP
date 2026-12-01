// Browser check of the regional scenario (run after `make reset`): starting situation, P3 delivery note, P4 blocked,
// P5 30% blocked, P6 independent with date negotiation and assistant, +1 week, P7 -> group P4 + P7 approved, P4 unblocked.
const fs = require("fs"); const path = require("path"); const { chromium } = require("playwright");
const ACC = Object.fromEntries(fs.readFileSync(path.join(__dirname, "..", "data", "accounts.csv"), "utf8").trim().split(/\r?\n/).slice(1)
  .map((l) => l.split(",")).map(([id, , , email, password]) => [id, { email, password }]));
const BASE = process.env.BASE || "http://localhost:5173";
const SHOTS = process.env.SHOTS;
let n = 0; const ok = (c, w) => { n++; if (!c) { console.error(`✗ ${n}. ${w}`); process.exit(1); } console.log(`✓ ${n}. ${w}`); };
const seen = (l, t = 8000) => l.waitFor({ timeout: t }).then(() => true).catch(() => false);
(async () => {
  const b = await chromium.launch();
  const page = await (await b.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US", deviceScaleFactor: SHOTS ? 2 : 1 })).newPage();
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  const shot = async (name) => { if (SHOTS) { await page.waitForTimeout(700); await page.screenshot({ path: path.join(SHOTS, name) }); } };
  const tok = {};
  const tokenFor = async (id) => tok[id] ??= (await (await page.request.post(`${BASE}/api/auth/login`, { data: ACC[id] })).json()).token;
  const api = async (method, url, id, data) => {
    const r = await page.request.fetch(`${BASE}/api${url}`, { method, data, headers: id ? { Authorization: `Bearer ${await tokenFor(id)}` } : {} });
    if (!r.ok()) throw new Error(`${method} ${url} ${r.status()} ${await r.text()}`);
    return r.json();
  };
  const as = async (id, url) => {
    await page.goto(BASE + "/login"); await page.evaluate((t) => sessionStorage.setItem("gpc.token", t), await tokenFor(id));
    await page.goto(BASE + url, { waitUntil: "networkidle" });
  };
  const validateAll = async (pid) => { for (const x of await api("GET", `/finance/payments?project_id=${pid}&status=pending`, "E01")) await api("POST", `/finance/payments/${x.id}/validate`, "E21"); };

  // 1. starting situation
  await as("E01", "/pm/projects/A00119");
  ok(await seen(page.getByText("Electrical tests passed")) && await seen(page.getByText("Bidirectional meter installed")), "P2 Mahdia: completed, tests and STEG reception recorded");
  await shot("s01-p2-mahdia-history.png");
  await as("E01", "/pm/projects/A00010");
  ok(await seen(page.getByText(/Waiting for another eligible project within a 100 km radius/)), "P4 Sousse 50%: blocked with the grouping reason");
  await shot("s02-p4-sousse-blocked.png");

  // 2. P3: driver and delivery note
  let prop = null;  // its own date is fully booked: the planner defers it; try the next days
  for (let k = 0; k < 8 && !prop; k++) {
    const day = new Date(Date.now() + k * 864e5).toISOString().slice(0, 10);
    const r = await api("POST", "/dispatch/propose", "E01", { day, project_ids: ["A00137"] });
    if (r.assignments.length) prop = (await api("GET", "/projects/A00137", "E01")).dispatches.find((d) => d.status === "proposed");
  }
  ok(!!prop, "P3: the planner proposes a vehicle, a driver and a crew");
  await api("POST", "/dispatch/A00137/approve", "E01", { dispatch_id: prop.id });
  const bl = (await api("GET", "/projects/A00137", "E01")).delivery_notes[0];
  ok(bl && bl.number.startsWith("BL-") && !bl.confirmed_at, `P3: delivery note ${bl && bl.number} generated, not delivered yet`);
  await as("E01", `/delivery/${bl.number}`);
  ok(await seen(page.getByText("Delivery note", { exact: true })), "delivery note printable");
  await shot("s03-delivery-note.png");

  // 3. P5 Ahmed Trabelsi, 30%
  await as("E20", "/admin/scenario");
  await shot("s04-scenario-page.png");
  const waitEvent = async (i) => { for (let k = 0; k < 40; k++) { const e = (await api("GET", "/admin/scenario", "E20")).events[i]; if (e.project_id) return e; await page.waitForTimeout(500); } return {}; };
  await page.getByRole("button", { name: "Run" }).first().click();
  const p5 = (await waitEvent(0)).project_id;
  ok(!!p5, "admin: P5 Ahmed Trabelsi (Sousse) registered, quotation signed, 30% received");
  await as("E21", "/finance");
  await page.getByText("Ahmed Trabelsi").first().click();
  await page.getByRole("button", { name: "Validate payment" }).click();
  ok(await seen(page.getByText("Payment validated").first()), "finance validates the 30% payment");
  await as("E01", `/pm/projects/${p5}`);
  const p5ok = await seen(page.getByText(/Validated payment 30% is below 50%/));
  ok(p5ok, "P5 stays blocked: payment below 50%");
  await shot("s05-p5-blocked-payment.png");

  // 4. P6 Sidi Bouzid, 100%: independent, PM notified
  await api("POST", "/admin/scenario/events/p6", "E20");
  const ev = (await api("GET", "/admin/scenario", "E20")).events[1];
  await validateAll(ev.project_id);
  const notes = await api("GET", "/notifications", "E01");
  ok(notes.some((x) => /ready for planning/.test(x.title)), "P6 fully paid: the PM is told it is ready for planning");
  ok((await api("GET", `/projects/${ev.project_id}/planning`, "E01")).key === "independent", "P6 can be installed alone");

  // 5. date negotiation, live
  await as("E01", `/pm/projects/${ev.project_id}`);
  const d1 = new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10);
  await page.locator("#cd").fill(d1);
  await page.getByLabel("Message to the client").fill("Bonjour, nous proposons cette date pour la visite et l'installation.");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  ok(await seen(page.getByText("Waiting for the client")), "PM proposes a date from the conversation");
  await api("POST", `/public/requests/${ev.tracking_code}/date`, null, { accept: false, text: "Unfortunately I am not available that morning. Tuesday afternoon?" });
  ok(await seen(page.getByText(/Tuesday afternoon/), 8000), "client's request for another date appears live in the PM's conversation");
  await shot("s06-pm-conversation.png");
  const d2 = new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10);
  await page.locator("#cd").fill(d2);
  await page.getByLabel("Message to the client").fill("D'accord, mardi après-midi.");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await page.waitForTimeout(800);
  await page.goto(`${BASE}/track/${ev.tracking_code}`, { waitUntil: "networkidle" });
  ok(await seen(page.getByRole("button", { name: "Accept this date" })), "client sees the new date on the tracking page");
  // 6. assistant on the client page
  await page.getByLabel("Your message").fill("Quels documents dois-je préparer ?"); await page.keyboard.press("Enter");
  ok(await seen(page.getByText(/STEG bills for the last 12 months/)), "assistant answers the documents question");
  await page.getByLabel("Your message").fill("Je voudrais parler à un conseiller"); await page.keyboard.press("Enter");
  ok(await seen(page.getByText(/a GPC advisor will answer you here/)), "asking for a person reaches the PM");
  await page.getByRole("button", { name: "Accept this date" }).click();
  ok(await seen(page.getByText(/Installation date confirmed/)), "client accepts the date");
  await shot("s07-client-page.png");

  // 7. one week later: P7 Sayada -> group with P4
  await as("E20", "/admin/scenario");
  const before = await page.locator("p.text-2xl").innerText();
  await page.getByRole("button", { name: "+1 week" }).click(); await page.waitForTimeout(2500);
  await page.reload({ waitUntil: "networkidle" });
  ok((await page.locator("p.text-2xl").innerText()) !== before, "business date advanced by one week");
  await page.getByRole("button", { name: "Run" }).first().click();
  const p7 = (await waitEvent(2)).project_id;
  ok(!!p7, "P7 Sami Gharbi (Sayada) registered and signed");
  await validateAll(p7);
  await as("E01", "/pm/regions");
  ok(await seen(page.getByText("2 projects are ready for regional installation planning")), "the engine proposes a regional group to the PM");
  await shot("s08-regions-group.png");
  const g = (await api("GET", "/regions", "E01")).groups.find((x) => x.status === "proposed");
  ok(g && g.members.map((x) => x.project_id).sort().join() === ["A00010", p7].sort().join(), "group = P4 Sousse + P7 Sayada; P5 (30%) left out");
  await page.getByText("2 projects are ready for regional installation planning").click();
  await page.getByRole("button", { name: "Approve the group" }).click();
  ok(await seen(page.getByText(/approved: materials reserved/)), "PM approves: materials reserved");
  ok((await api("GET", "/projects/A00010/planning", "E01")).key === "grouped", "P4 is no longer blocked");
  ok((await api("GET", `/projects/${p5}/planning`, "E01")).key === "blocked_payment", "P5 still waits for payment");
  await api("POST", "/projects/A00010/actions/accept", "E01", {});
  await api("POST", "/projects/A00010/actions/request_stock", "E01", {});
  ok((await api("GET", "/projects/A00010", "E01")).state === "STOCK_REQUESTED", "P4 goes to the warehouses");
  ok(errors.length === 0, "no JavaScript errors" + (errors.length ? ": " + errors.join(" | ") : ""));
  await b.close();
})();
