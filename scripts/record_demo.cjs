// Narrated demo of the regional scenario, recorded from the real app (servers running, after `make reset`).
// Usage: node scripts/record_demo.cjs <work dir>. The dir holds narration_timed.json (scripts/demo-narration.json with each
// voice clip duration) and receives raw.webm + offsets.json; ffmpeg then adds the voice clips at those offsets.
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const BASE = process.env.BASE || "http://localhost:5173";
const DIR = process.argv[2];
const ASSETS = path.join(__dirname, "scenario-assets");
const scenes = JSON.parse(fs.readFileSync(path.join(DIR, "narration_timed.json"), "utf8"));
const ACC = Object.fromEntries(fs.readFileSync(path.join(__dirname, "..", "data", "accounts.csv"), "utf8").trim().split(/\r?\n/).slice(1)
  .map((l) => l.split(",")).map(([id, , , email, password]) => [id, { email, password }]));

(async () => {
  for (const f of fs.readdirSync(DIR)) if (f.endsWith(".webm")) fs.unlinkSync(path.join(DIR, f));
  const browser = await chromium.launch();
  const setup = await (await browser.newContext()).newPage();
  const tok = {};
  const tokenFor = async (id) => tok[id] ??= (await (await setup.request.post(`${BASE}/api/auth/login`, { data: ACC[id] })).json()).token;
  const api = async (method, url, id, data) => {
    const r = await setup.request.fetch(`${BASE}/api${url}`, { method, data, headers: id ? { Authorization: `Bearer ${await tokenFor(id)}` } : {}, timeout: 90000 });
    if (!r.ok()) throw new Error(`${method} ${url} ${r.status()} ${await r.text()}`);
    return r.json();
  };
  // --- off camera: Gafsa request goes to the assistant; A00137 gets a trip on a free day
  await api("POST", "/requests/R0002/accept", "E01", {});
  let day = null;
  for (let k = 1; k < 9 && !day; k++) {
    const d = new Date(Date.now() + k * 864e5).toISOString().slice(0, 10);
    if ((await api("POST", "/dispatch/propose", "E01", { day: d, project_ids: ["A00137"] })).assignments.length) day = d;
  }

  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "en-US", recordVideo: { dir: DIR, size: { width: 1280, height: 800 } } });
  await ctx.addInitScript(() => { localStorage.setItem("gpc.lang", "en"); localStorage.setItem("gpc.consent.seen", "1"); });
  const page = await ctx.newPage();
  const T0 = Date.now();
  const wait = (ms) => page.waitForTimeout(ms);
  let cap = "";
  const caption = async (t) => {
    cap = t;
    await page.evaluate((t) => {
      let el = document.getElementById("__cap");
      if (!el) {
        el = document.createElement("div"); el.id = "__cap";
        el.style.cssText = "position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:99999;max-width:1000px;background:rgba(26,29,41,.92);" +
          "color:#fff;font:500 18px Rubik,sans-serif;padding:11px 20px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.25);pointer-events:none;text-align:center";
        document.body.appendChild(el);
      }
      el.textContent = t;
    }, t).catch(() => {});
  };
  const go = async (url) => { await page.goto(BASE + url, { waitUntil: "networkidle" }); await caption(cap); };
  const as = async (id, url) => { await page.goto(BASE + "/login"); await page.evaluate((t) => sessionStorage.setItem("gpc.token", t), await tokenFor(id)); await go(url); };
  const scrollTo = async (sel) => { await page.locator(sel).first().scrollIntoViewIfNeeded().catch(() => {}); await caption(cap); };
  const offsets = [];
  const scene = async (i, fn) => {
    const s = scenes[i], start = Date.now();
    offsets.push({ id: s.id, at: (start - T0) / 1000, dur: s.dur });
    await caption(s.caption);
    await fn();
    const left = s.dur * 1000 + 700 - (Date.now() - start);
    if (left > 0) await wait(left);
    console.log("scene", s.id, ((Date.now() - start) / 1000).toFixed(1), "s");
  };
  const validateAll = async (pid) => { for (const x of await api("GET", `/finance/payments?project_id=${pid}&status=pending`, "E01")) await api("POST", `/finance/payments/${x.id}/validate`, "E21"); };
  const waitEvent = async (i) => { for (let k = 0; k < 60; k++) { const e = (await api("GET", "/admin/scenario", "E20")).events[i]; if (e.project_id) return e; await wait(500); } return {}; };
  const file = (name) => path.join(ASSETS, name);

  await as("E20", "/admin/scenario");
  await scene(0, async () => { await wait(2500); await scrollTo("text=Client events"); await wait(2500); });

  await scene(1, async () => {
    await go("/track/GFS4N8T2RB"); await wait(1500);
    await page.locator("input[type=file]").first().setInputFiles(file("sonede-bill.jpg"));
    await page.getByText(/SONEDE bill/).waitFor({ timeout: 60000 }).catch(() => {}); await wait(2500);
    await page.locator("input[type=file]").first().setInputFiles(file("steg-bill.jpg"));
    await page.getByText(/STEG electricity bill recognised/).waitFor({ timeout: 60000 }).catch(() => {}); await wait(2000);
    await page.getByPlaceholder("Type your answer…").fill("Quels documents dois-je préparer ?"); await page.keyboard.press("Enter"); await wait(2500);
    await page.getByPlaceholder("Type your answer…").fill("بقداش؟ je veux un devis"); await page.keyboard.press("Enter"); await wait(2500);
  });

  await scene(2, async () => {
    await as("E01", "/pm/projects/A00010"); await wait(5500);
    await go("/pm/regions"); await wait(3000);
  });

  await scene(3, async () => {
    await as("E20", "/admin/scenario"); await wait(800);
    await page.getByRole("button", { name: "Run" }).first().click();
    const e = await waitEvent(0);
    await as("E21", "/finance"); await wait(1200);
    await page.getByText("Ahmed Trabelsi").first().click(); await wait(1500);
    await page.getByRole("button", { name: "Validate payment" }).click(); await wait(1500);
    await as("E01", `/pm/projects/${e.project_id}`); await wait(2500);
  });

  let p6;
  await scene(4, async () => {
    await api("POST", "/admin/scenario/events/p6", "E20");
    p6 = (await api("GET", "/admin/scenario", "E20")).events[1];
    await as("E01", "/pm"); await wait(1200);
    await validateAll(p6.project_id); await wait(2500);  // live notification arrives on screen
    await page.getByRole("button", { name: /Notifications/ }).click(); await wait(1800);
    await page.keyboard.press("Escape");
    await go(`/pm/projects/${p6.project_id}`); await scrollTo("#messages"); await wait(800);
    await page.locator("#cd").fill(new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10));
    await page.getByLabel("Message to the client").pressSequentially("Bonjour, nous proposons cette date.", { delay: 25 });
    await page.getByRole("button", { name: "Send", exact: true }).click(); await wait(1200);
  });

  await scene(5, async () => {
    await api("POST", `/public/requests/${p6.tracking_code}/date`, null, { accept: false, text: "Unfortunately I am not available that morning. Tuesday afternoon?" });
    await page.getByText(/Tuesday afternoon/).waitFor({ timeout: 8000 }).catch(() => {}); await wait(2000);
    await page.locator("#cd").fill(new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10));
    await page.getByLabel("Message to the client").pressSequentially("D'accord, mardi après-midi.", { delay: 25 });
    await page.getByRole("button", { name: "Send", exact: true }).click(); await wait(1000);
    await go(`/track/${p6.tracking_code}`); await scrollTo("text=Proposed installation date"); await wait(1500);
    await page.getByRole("button", { name: "Accept this date" }).click(); await wait(2000);
  });

  await scene(6, async () => {
    await as("E20", "/admin/scenario"); await wait(800);
    await page.getByRole("button", { name: "+1 week" }).click(); await wait(2500);
    await page.reload({ waitUntil: "networkidle" }); await caption(cap); await wait(1000);
    await page.getByRole("button", { name: "Run" }).first().click();
    const e = await waitEvent(2);
    await validateAll(e.project_id);
    await as("E01", "/pm/regions"); await wait(2500);
    await page.getByText("2 projects are ready for regional installation planning").click(); await wait(3500);
    await page.getByRole("button", { name: "Approve the group" }).click(); await wait(2000);
  });

  let trip;
  await scene(7, async () => {
    const prop = (await api("GET", "/projects/A00137", "E01")).dispatches.find((d) => d.status === "proposed");
    await as("E01", `/pm/dispatch?day=${day}`); await wait(2500);
    await api("POST", "/dispatch/A00137/approve", "E01", { dispatch_id: prop.id });
    const det = await api("GET", "/projects/A00137", "E01");
    trip = det.dispatches.find((d) => d.status === "approved");
    await go(`/delivery/${det.delivery_notes[0].number}`); await wait(3500);
  });

  await scene(8, async () => {
    const driver = trip.crew.find((c) => c.is_driver).employee_id;
    await api("POST", "/crew/consent", driver, { gps: true });
    await as(driver, "/crew"); await wait(800);
    const tab = page.getByRole("button", { name: /A00137/ });
    if (await tab.count()) await tab.first().click();
    for (const ref of [...trip.crew.map((c) => c.employee_id), trip.vehicle_id, "A00137"]) {
      await page.getByRole("button", { name: new RegExp(`^${ref}$`) }).click(); await wait(350);
    }
    await wait(800);
    await page.getByRole("button", { name: "Record departure" }).click(); await wait(900);
    await page.getByRole("button", { name: "I have arrived" }).click(); await wait(1000);
    await page.locator("input[type=file]").setInputFiles(file("roof-before.jpg")); await wait(1400);
    await page.locator("#rcv").fill("Client on site"); await page.getByRole("button", { name: "Confirm delivery" }).click(); await wait(900);
    await page.getByRole("button", { name: "Start install timer" }).click(); await wait(900);
    await page.getByRole("button", { name: /Stop timer/ }).click(); await wait(800);
    await page.locator("input[type=file]").setInputFiles(file("roof-after.jpg")); await wait(1400);
    const checks = ["DC polarity correct", "Frames and rails earthed", "Warning labels fixed", "Inverter running on the grid"];
    await page.locator("#tdc").fill("384"); await page.locator("#tins").fill("0.4"); await page.locator("#tea").fill("12");
    for (const c of checks) await page.getByLabel(c).check();
    await page.getByRole("button", { name: "Save test report" }).click(); await wait(2200);
    await page.locator("#tins").fill("28"); for (const c of checks) await page.getByLabel(c).check();
    await page.getByRole("button", { name: "Save test report" }).click(); await wait(1200);
    await page.getByRole("button", { name: "Back at the warehouse" }).click(); await wait(1200);
  });

  await scene(9, async () => {
    await as("E01", "/pm/projects/A00137"); await scrollTo("#pd-admin"); await wait(800);
    for (const step of ["STEG reception requested", "STEG reception passed", "Bidirectional meter installed"]) {
      await page.getByRole("button", { name: `Record: ${step}` }).click(); await wait(900);
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" })); await wait(800);
    await page.getByRole("button", { name: "Final check and payment" }).click(); await wait(1500);
    await page.getByRole("button", { name: "Close project" }).click(); await wait(2000);
  });

  await scene(10, async () => {
    await go("/pm"); await wait(2500);
    await page.getByRole("button", { name: "FR", exact: true }).click(); await wait(3000);
    await page.getByRole("button", { name: "EN", exact: true }).click(); await wait(1000);
  });

  fs.writeFileSync(path.join(DIR, "offsets.json"), JSON.stringify(offsets, null, 1));
  await ctx.close();
  const vid = await page.video().path();
  await browser.close();
  fs.renameSync(vid, path.join(DIR, "raw.webm"));
  console.log("done", ((Date.now() - T0) / 1000).toFixed(1), "s");
})().catch((e) => { console.error("FAILED:", e.message.split("\n")[0]); process.exit(1); });
