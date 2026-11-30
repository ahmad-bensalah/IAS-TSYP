// Browser end-to-end test (Playwright): the full project life cycle through the real screens.
// Usage: make e2e   (servers running on :5173 / :8000 and a fresh database: make reset)
// Exits with code 1 on the first failed check.
const { chromium } = require("playwright");
const zlib = require("zlib");

const BASE = process.env.BASE || "http://localhost:5173";
const PW = "gpc2026";
let step = 0;
const seen = (loc) => loc.waitFor({ timeout: 6000 }).then(() => true).catch(() => false);
const ok = (cond, what) => { step++; if (!cond) { console.error(`✗ ${step}. ${what}`); process.exit(1); } console.log(`✓ ${step}. ${what}`); };

function png() {
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = ~0; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (~c) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(40, 0); ihdr.writeUInt32BE(30, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(Buffer.alloc(30 * 121, 128))), chunk("IEND", Buffer.alloc(0))]);
}

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const api = async (method, url, token, data) => {
    const r = await page.request.fetch(`${BASE}/api${url}`, { method, data, headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!r.ok()) throw new Error(`${method} ${url} ${r.status()} ${await r.text()}`);
    return r.json();
  };
  const tokenFor = async (id) => (await api("POST", "/auth/login", null, { employee_id: id, password: PW })).token;
  const signIn = async (cardName, password = PW) => {
    await page.goto(BASE + "/login", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: cardName }).first().click();
    await page.locator("#pw").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
  };
  const as = async (id, url) => {
    const t = await tokenFor(id);
    await page.evaluate((tok) => sessionStorage.setItem("gpc.token", tok), t);
    await page.goto(BASE + url, { waitUntil: "networkidle" });
    return t;
  };

  // 1. Login
  await signIn(/Project manager/, "wrong-password");
  const refused = await page.getByText("Wrong employee ID or password.").waitFor({ timeout: 5000 }).then(() => true).catch(() => false);
  ok(refused, "wrong password is refused with a clear message");
  await page.locator("#pw").fill(PW);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/pm");
  ok(await seen(page.getByRole("heading", { name: "Dashboard" })), "manager signs in and lands on the dashboard");

  // 2. New project with a wrong kit, then a correct one
  await page.getByRole("button", { name: "New project" }).click();
  await page.locator("#client").fill("E2E Client Sakiet");
  await page.locator("#town").selectOption("Sakiet Ezzit");
  await page.getByLabel("Quantity of PV-450").fill("0");
  await page.getByRole("combobox", { name: "Add item" }).selectOption("PV-550");
  await page.getByLabel("Quantity of PV-550").fill("10");
  await page.waitForTimeout(600);
  ok(await seen(page.getByText("Kit not compatible").first()), "wrong kit (10 × 550 W on 3.6 kW) is flagged before creation");
  await page.getByLabel("Quantity of PV-550").fill("0");
  await page.getByLabel("Quantity of PV-450").fill("8");
  await page.waitForTimeout(600);
  ok(await seen(page.getByText("Kit compatible").first()), "correct kit passes the check");
  await page.getByRole("button", { name: "Create project" }).click();
  await page.waitForURL("**/pm/projects/**");
  const pid = page.url().split("/").pop();
  ok(/^A\d{5}$/.test(pid), `project ${pid} created`);
  await page.getByRole("button", { name: "Accept", exact: true }).click();
  await page.waitForTimeout(800);
  await page.getByRole("button", { name: "Send to warehouses" }).click();
  await page.waitForTimeout(800);
  const det1 = await api("GET", `/projects/${pid}`, await tokenFor("E01"));
  ok(det1.state === "STOCK_REQUESTED" && det1.carts.length === 2, "accepted and sent: two carts created");

  // 3. Warehouse 2: privacy, wrong pick, right pick
  await as("E03", "/warehouse");
  const body = await page.content();
  ok(!body.includes("E2E Client Sakiet"), "warehouse screen never shows the client name");
  await page.getByRole("button", { name: new RegExp(pid) }).first().click();
  await page.getByRole("button", { name: /BRK-AC-20/ }).click();
  await page.getByRole("button", { name: "Enter code" }).click();
  await page.getByRole("button", { name: /SKU\|BRK-AC-32/ }).click();
  await page.waitForTimeout(500);
  ok(await seen(page.getByText(/Wrong item/).first()), "look-alike breaker is rejected on screen");
  const stockAfterWrong = (await api("GET", "/warehouse/items", await tokenFor("E03"))).find((i) => i.sku === "BRK-AC-20").stock_qty;
  await page.getByRole("button", { name: /BRK-AC-20/ }).click();
  await page.getByRole("button", { name: "Enter code" }).click();
  await page.getByRole("button", { name: /SKU\|BRK-AC-20/ }).click();
  await page.waitForTimeout(500);
  ok(await seen(page.getByText(/Match: BRK-AC-20/)), "right breaker is accepted");
  const finish = async (emp) => {
    const t = await tokenFor(emp);
    const cart = (await api("GET", "/warehouse/queue", t)).open.find((c) => c.project_id === pid);
    for (const ln of cart.lines.filter((l) => l.qty_picked < l.qty_needed)) {
      await api("POST", `/warehouse/carts/${cart.cart_id}/light`, t, { line_id: ln.id });
      await api("POST", `/warehouse/carts/${cart.cart_id}/scan`, t, { line_id: ln.id, qr: `SKU|${ln.sku}`, qty: ln.qty_needed - ln.qty_picked, direction: "retrieve" });
    }
    return cart;
  };
  await finish("E03");
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("button", { name: new RegExp(pid) }).first().click();
  await page.getByRole("button", { name: "Approve cart" }).click();
  await page.getByRole("button", { name: "Approve and update stock" }).click();
  await page.waitForTimeout(800);
  const stockAfterApprove = (await api("GET", "/warehouse/items", await tokenFor("E03"))).find((i) => i.sku === "BRK-AC-20").stock_qty;
  ok(stockAfterApprove === stockAfterWrong - 1, "stock changes only on approval (−1 BRK-AC-20)");
  const c1 = await finish("E02");
  await api("POST", `/warehouse/carts/${c1.cart_id}/approve`, await tokenFor("E02"));

  // 4. Dispatch
  const det2 = await api("GET", `/projects/${pid}`, await tokenFor("E01"));
  ok(det2.state === "MERGED" && det2.progress_pct === 55 && det2.box_color, "carts merged at 55% with a box colour");
  await as("E01", `/pm/dispatch?day=${det2.launch_date}`);
  await page.getByRole("button", { name: /^Plan / }).click();
  await page.waitForTimeout(2500);
  await page.getByRole("button", { name: "Approve trip" }).first().click();
  await page.waitForTimeout(1200);
  const det3 = await api("GET", `/projects/${pid}`, await tokenFor("E01"));
  ok(det3.state === "DISPATCH_APPROVED", "trip planned and approved (70%)");

  // 5. Crew phone
  const trip = det3.dispatches.find((d) => d.status === "approved");
  const driver = trip.crew.find((c) => c.is_driver).employee_id;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => localStorage.setItem("gpc.consent.seen", "1"));
  const crewT = await as(driver, "/crew");
  await api("POST", "/crew/consent", crewT, { gps: true });
  await page.reload({ waitUntil: "networkidle" });
  const tab = page.getByRole("button", { name: new RegExp(pid) });
  if (await tab.count()) await tab.first().click();
  for (const ref of [...trip.crew.map((c) => c.employee_id), trip.vehicle_id, pid]) {
    await page.getByRole("button", { name: new RegExp(`^${ref}$`) }).click();
    await page.waitForTimeout(300);
  }
  await page.waitForTimeout(600);
  ok(await seen(page.getByRole("button", { name: "Record departure" })), "gate check passes: crew, truck and kit tags");
  await page.getByRole("button", { name: "Record departure" }).click();
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: "I have arrived" }).click();
  await page.waitForTimeout(800);
  await page.locator("input[type=file]").setInputFiles({ name: "before.png", mimeType: "image/png", buffer: png() });
  await page.waitForTimeout(800);
  await page.getByRole("button", { name: "Start install timer" }).click();
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: /Stop timer/ }).click();
  await page.waitForTimeout(600);
  await page.locator("input[type=file]").setInputFiles({ name: "after.png", mimeType: "image/png", buffer: png() });
  await page.waitForTimeout(800);
  await page.getByRole("button", { name: "Back at the warehouse" }).click();
  await page.waitForTimeout(800);
  ok(await seen(page.getByText(/Mission complete/)), "crew completes the mission on the phone (95%)");

  // 6. Close
  await page.setViewportSize({ width: 1440, height: 900 });
  await as("E01", `/pm/projects/${pid}`);
  await page.getByRole("button", { name: "Final check and payment" }).click();
  await page.getByLabel("Remaining payment received").check();
  await page.getByRole("button", { name: "Close project" }).click();
  await page.waitForTimeout(1000);
  const det4 = await api("GET", `/projects/${pid}`, await tokenFor("E01"));
  ok(det4.state === "AFTER_SALES" && det4.progress_pct === 100, "final check: 100%, project in after-sales");
  ok(errors.length === 0, `no JavaScript errors in the browser${errors.length ? ": " + errors.join(" | ") : ""}`);

  await browser.close();
  console.log(`\nAll ${step} checks passed for ${pid}.`);
})().catch((e) => { console.error("✗ e2e crashed:", e.message.split("\n")[0]); process.exit(1); });
