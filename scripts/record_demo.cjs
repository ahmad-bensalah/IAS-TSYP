// Records a short captioned walkthrough of the happy path + wrong-pick scenario (simulated data).
// Usage: node scripts/record_demo.cjs   (servers running: make demo, fresh DB: make reset)
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");
const zlib = require("zlib");

const BASE = process.env.BASE || "http://localhost:5173";
const OUT = path.join(__dirname, "..", "docs", "video");
const W = 1280, H = 800;

function png(w = 320, h = 200, rgb = [120, 160, 140]) {
  // tiny valid PNG without dependencies
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = ~0; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (~c) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * (w * 3 + 1) + 1 + x * 3; raw[i] = rgb[0]; raw[i + 1] = rgb[1] - (y % 40 < 3 ? 60 : 0); raw[i + 2] = rgb[2]; }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ slowMo: 60 });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: OUT, size: { width: W, height: H } } });
  const page = await ctx.newPage();
  const api = async (method, url, token, data) => {
    const r = await page.request.fetch(`${BASE}/api${url}`, { method, data, headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!r.ok()) throw new Error(`${method} ${url} ${r.status()} ${await r.text()}`);
    return r.json();
  };
  const tokenFor = async (id) => (await api("POST", "/auth/login", null, { employee_id: id, password: "gpc2026" })).token;
  const wait = (ms) => page.waitForTimeout(ms);

  let lastCaption = "";
  const caption = async (text, step) => {
    lastCaption = text;
    await page.evaluate(([t, s]) => {
      let el = document.getElementById("__cap");
      if (!el) {
        el = document.createElement("div"); el.id = "__cap";
        el.style.cssText = "position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:99999;max-width:900px;" +
          "background:#1B1F23;color:#F6F4EF;font:500 17px 'IBM Plex Sans',sans-serif;padding:12px 18px;border-radius:8px;" +
          "box-shadow:0 8px 24px rgba(0,0,0,.25);display:flex;gap:12px;align-items:baseline;pointer-events:none";
        document.body.appendChild(el);
      }
      el.innerHTML = (s ? `<span style="font:500 13px 'IBM Plex Mono';color:#9fd3c4;white-space:nowrap">${s}</span>` : "") + `<span>${t}</span>`;
    }, [text, step || ""]);
  };
  const as = async (id, url) => {
    const t = await tokenFor(id);
    await page.evaluate((tok) => sessionStorage.setItem("gpc.token", tok), t);
    await page.goto(BASE + url, { waitUntil: "networkidle" });
    await caption(lastCaption);
    return t;
  };

  // 1. Sign in
  await page.goto(BASE + "/login", { waitUntil: "networkidle" });
  await caption("GPCOps: one project card, from first call to warranty. All data is simulated.", "Intro");
  await wait(2500);
  await page.getByRole("button", { name: /Project manager/ }).first().click();
  await page.locator("#pw").fill("gpc2026");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/pm");
  await caption("The project manager's desk: alerts, the card board by stage, the map and the timeline.", "Manager");
  await wait(3000);

  // 2. New project with live kit check
  await page.getByRole("button", { name: "New project" }).click();
  await caption("New project: client, map pin and a BOM template. The kit is checked while you type (M1).", "1 / Create");
  await page.locator("#client").fill("Demo Client Sakiet");
  await page.locator("#town").selectOption("Sakiet Ezzit");
  await wait(800);
  await page.locator(".leaflet-container").click({ position: { x: 300, y: 120 } });
  await wait(1200);
  await page.getByLabel("Quantity of PV-450").fill("0");
  await page.getByRole("combobox", { name: "Add item" }).selectOption("PV-550");
  await page.getByLabel("Quantity of PV-550").fill("10");
  await caption("Wrong kit on purpose: 10 × 550 W panels with a 3.6 kW inverter. M1 blocks it: DC/AC ratio 1.53.", "2 / Wrong kit");
  await page.locator("#np-mat").scrollIntoViewIfNeeded().catch(() => {});
  await page.getByText("Kit not compatible").first().scrollIntoViewIfNeeded();
  await wait(3500);
  await page.getByLabel("Quantity of PV-550").fill("0");
  await page.getByLabel("Quantity of PV-450").fill("8");
  await caption("Back to 8 × 450 W: the kit is compatible. Create the card.", "1 / Create");
  await wait(2000);
  await page.getByRole("button", { name: "Create project" }).click();
  await page.waitForURL("**/pm/projects/**");
  const pid = page.url().split("/").pop();
  await caption(`Card ${pid} is born at 5%, launch date proposed.`, "1 / Create");
  await wait(2500);
  await page.getByRole("button", { name: "Accept", exact: true }).click();
  await wait(1500);
  await page.getByRole("button", { name: "Send to warehouses" }).click();
  await caption("Accepted, then sent to both warehouses. They receive the project ID only, never the client.", "3 / Request");
  await wait(2800);

  // 3. Warehouse 2: wrong pick then right pick
  await as("E03", "/warehouse");
  await caption("Warehouse 2 (orange): tap a line and the virtual shelf lights its slot.", "4 / Pick");
  await page.getByRole("button", { name: new RegExp(pid) }).first().click();
  await wait(800);
  await page.getByRole("button", { name: /BRK-AC-20/ }).click();
  await wait(2000);
  await page.getByRole("button", { name: "Enter code" }).click();
  await caption("The picker grabs the look-alike AC 32 A breaker…", "4 / Wrong pick");
  await wait(1500);
  await page.getByRole("button", { name: /SKU\|BRK-AC-32/ }).click();
  await caption("…red on the shelf: wrong item, nothing added, stock unchanged (rule R01).", "4 / Wrong pick");
  await wait(3500);
  await page.getByRole("button", { name: /BRK-AC-20/ }).click();
  await wait(800);
  await page.getByRole("button", { name: "Enter code" }).click();
  await page.getByRole("button", { name: /SKU\|BRK-AC-20/ }).click();
  await caption("Right box from the lit slot: green, match.", "4 / Pick");
  await wait(2500);

  // finish both carts through the API (same calls the screen makes) to keep the video short
  const finish = async (emp) => {
    const t = await tokenFor(emp);
    const q = await api("GET", "/warehouse/queue", t);
    const cart = q.open.find((c) => c.project_id === pid);
    for (const ln of cart.lines.filter((l) => l.qty_picked < l.qty_needed)) {
      await api("POST", `/warehouse/carts/${cart.cart_id}/light`, t, { line_id: ln.id });
      await api("POST", `/warehouse/carts/${cart.cart_id}/scan`, t, { line_id: ln.id, qr: `SKU|${ln.sku}`, qty: ln.qty_needed - ln.qty_picked, direction: "retrieve" });
    }
    return cart;
  };
  await finish("E03");
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("button", { name: new RegExp(pid) }).first().click();
  await caption("All lines scanned. One big button approves the cart; stock moves only now (R02).", "5 / Approve");
  await wait(1500);
  await page.getByRole("button", { name: "Approve cart" }).click();
  await wait(800);
  await page.getByRole("button", { name: "Approve and update stock" }).click();
  await wait(2500);
  const c1 = await finish("E02");
  await api("POST", `/warehouse/carts/${c1.cart_id}/approve`, await tokenFor("E02"));

  // 4. Dispatch
  const pmT = await tokenFor("E01");
  const det = await api("GET", `/projects/${pid}`, pmT);
  await as("E01", `/pm/projects/${pid}`);
  await caption(`Warehouse 1 approved too: carts merged at 55%, box colour "${det.box_color}" printed on every label.`, "5 / Merged");
  await wait(3000);
  await page.goto(`${BASE}/pm/dispatch?day=${det.launch_date}`, { waitUntil: "networkidle" });
  await caption("Dispatch (M3, OR-Tools): payload, seats, licence, electrician, 24 h driver rest, cost.", "6 / Dispatch");
  await page.getByRole("button", { name: /^Plan / }).click();
  await wait(3500);
  await page.getByRole("button", { name: "Approve trip" }).first().click();
  await caption("Every choice comes with its reason. The manager approves: 70%.", "6 / Dispatch");
  await wait(3000);

  // 5. Crew
  const d2 = await api("GET", `/projects/${pid}`, pmT);
  const trip = d2.dispatches.find((d) => d.status === "approved");
  const driver = trip.crew.find((c) => c.is_driver).employee_id;
  await page.evaluate(() => localStorage.setItem("gpc.consent.seen", "1"));
  const crewT = await as(driver, "/crew");
  await api("POST", "/crew/consent", crewT, { gps: true });
  await page.reload({ waitUntil: "networkidle" });
  const tab = page.getByRole("button", { name: new RegExp(pid) });
  if (await tab.count()) await tab.first().click();
  await caption("Crew phone app: at the gate, tap each crew card, the truck tag, then the kit tag.", "7 / Gate");
  await wait(2000);
  for (const ref of [...trip.crew.map((c) => c.employee_id), trip.vehicle_id, pid]) {
    await page.getByRole("button", { name: new RegExp(`^${ref}$`) }).click();
    await wait(700);
  }
  await caption("Departure check passed: right crew, right truck, right kit. Loaded, 85%.", "7 / Gate");
  await wait(3000);
  await page.getByRole("button", { name: "Record departure" }).click();
  await wait(1200);
  await page.getByRole("button", { name: "I have arrived" }).click();
  await caption("Departure and arrival timestamped; position stored only because the crew consented.", "8 / On site");
  await wait(2500);
  await page.locator("input[type=file]").setInputFiles({ name: "before.png", mimeType: "image/png", buffer: png() });
  await wait(1800);
  await page.getByRole("button", { name: "Start install timer" }).click();
  await caption("Before photo, install timer, after photo, back at the warehouse.", "8 / On site");
  await wait(2500);
  await page.getByRole("button", { name: /Stop timer/ }).click();
  await wait(1200);
  await page.locator("input[type=file]").setInputFiles({ name: "after.png", mimeType: "image/png", buffer: png(320, 200, [40, 110, 86]) });
  await wait(1800);
  await page.getByRole("button", { name: "Back at the warehouse" }).click();
  await wait(2500);

  // 6. Close
  await as("E01", `/pm/projects/${pid}`);
  await caption("Installed at 95%. The manager records the remaining payment.", "9 / Close");
  await wait(1500);
  await page.getByRole("button", { name: "Final check and payment" }).click();
  await wait(800);
  await page.getByLabel("Remaining payment received").check();
  await page.getByRole("button", { name: "Close project" }).click();
  await wait(1500);
  await page.locator("#pd-timeline").scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, -80));
  await caption(`${pid}: 100%, now in after-sales. Every step is in the timeline: who, when, what.`, "9 / Done");
  await wait(4500);

  await ctx.close();
  const vid = await page.video().path();
  await browser.close();
  console.log("video", vid);
})();
