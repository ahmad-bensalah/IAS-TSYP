// Full narrated demo: every feature, scene by scene, each scene held for its narration length.
// Usage: node scripts/record_full_demo.cjs   (servers running, fresh DB: make reset; narration in docs/video/voice)
// Writes docs/video/raw.webm and docs/video/offsets.json (scene start times for the audio merge).
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const BASE = "http://localhost:5173";
const PW = "gpc2026";
const DIR = path.join(__dirname, "..", "docs", "video");
const scenes = JSON.parse(fs.readFileSync(path.join(DIR, "narration_timed.json"), "utf8"));

function png(rgb = [120, 160, 140]) {
  const w = 320, h = 200;
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = ~0; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (~c) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * (w * 3 + 1) + 1 + x * 3; raw[i] = rgb[0]; raw[i + 1] = rgb[1]; raw[i + 2] = rgb[2]; }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

(async () => {
  for (const f of fs.readdirSync(DIR)) if (f.endsWith(".webm") && f.startsWith("page@")) fs.unlinkSync(path.join(DIR, f));
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, recordVideo: { dir: DIR, size: { width: 1280, height: 800 } } });
  const page = await ctx.newPage();
  const T0 = Date.now();
  const wait = (ms) => page.waitForTimeout(ms);
  const api = async (method, url, token, data) => {
    const r = await page.request.fetch(`${BASE}/api${url}`, { method, data, headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!r.ok()) throw new Error(`${method} ${url} ${r.status()} ${await r.text()}`);
    return r.json();
  };
  const tokenFor = async (id) => (await api("POST", "/auth/login", null, { employee_id: id, password: PW })).token;
  let cap = "";
  const caption = async (text) => {
    cap = text;
    await page.evaluate((t) => {
      let el = document.getElementById("__cap");
      if (!el) {
        el = document.createElement("div"); el.id = "__cap";
        el.style.cssText = "position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:99999;max-width:980px;background:rgba(26,29,41,.92);" +
          "color:#fff;font:500 18px Rubik,sans-serif;padding:12px 20px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.25);pointer-events:none;text-align:center";
        document.body.appendChild(el);
      }
      el.textContent = t;
    }, text).catch(() => {});
  };
  const go = async (url) => { await page.goto(BASE + url, { waitUntil: "networkidle" }); await caption(cap); };
  const as = async (id, url) => { const t = await tokenFor(id); await page.evaluate((tok) => sessionStorage.setItem("gpc.token", tok), t); await go(url); return t; };
  const smoothScroll = async (y, ms) => page.evaluate(([y, ms]) => new Promise((res) => {
    const y0 = window.scrollY, t0 = performance.now();
    const f = (n) => { const k = Math.min(1, (n - t0) / ms); window.scrollTo(0, y0 + (y - y0) * (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2)); k < 1 ? requestAnimationFrame(f) : res(); };
    requestAnimationFrame(f);
  }), [y, ms]);

  const offsets = [];
  const state = {};
  const scene = async (i, fn) => {
    const s = scenes[i];
    const start = Date.now();
    offsets.push({ id: s.id, at: (start - T0) / 1000, dur: s.dur });
    await caption(s.caption);
    await fn();
    const left = s.dur * 1000 + 600 - (Date.now() - start);
    if (left > 0) await wait(left);
    console.log("scene", s.id, ((Date.now() - start) / 1000).toFixed(1), "s");
  };

  await go("/login");
  await scene(0, async () => { await wait(1500); });
  await scene(1, async () => {
    await page.getByRole("button", { name: /Project manager/ }).first().click();
    await wait(700);
    await page.locator("#pw").pressSequentially(PW, { delay: 90 });
    await wait(400);
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL("**/pm"); await caption(cap);
  });
  await scene(2, async () => {
    await wait(2500);
    const h = await page.evaluate(() => document.body.scrollHeight - innerHeight);
    await smoothScroll(Math.min(h, 1450), 7000); await wait(1500); await smoothScroll(0, 2500);
  });
  await scene(3, async () => {
    await page.getByRole("button", { name: "New project" }).click(); await caption(cap);
    await page.locator("#client").pressSequentially("Mounir Kammoun", { delay: 60 });
    await page.locator("#town").selectOption("Sakiet Ezzit");
    await page.locator(".leaflet-container").click({ position: { x: 300, y: 120 } });
    await page.locator("#np-mat").scrollIntoViewIfNeeded(); await page.evaluate(() => window.scrollBy(0, -60));
    await wait(1200);
    await page.getByLabel("Quantity of PV-450").fill("0");
    await page.getByRole("combobox", { name: "Add item" }).selectOption("PV-550");
    await page.getByLabel("Quantity of PV-550").fill("10");
    await wait(700);
    await page.locator("#np-mat").evaluate((el) => el.scrollIntoView({ block: "start" }));
    await page.evaluate(() => window.scrollBy(0, -76));
  });
  await scene(4, async () => {
    await page.getByLabel("Quantity of PV-550").fill("0");
    await page.getByLabel("Quantity of PV-450").fill("8");
    await wait(500);
    await page.locator("#np-mat").evaluate((el) => el.scrollIntoView({ block: "start" }));
    await page.evaluate(() => window.scrollBy(0, -76));
    await wait(2000);
    await page.getByRole("button", { name: "Create project" }).click();
    await page.waitForURL("**/pm/projects/**"); await caption(cap);
    state.pid = page.url().split("/").pop();
    await wait(1500);
    await page.getByRole("button", { name: "Accept", exact: true }).click(); await wait(1500);
    await page.getByRole("button", { name: "Send to warehouses" }).click(); await wait(1000);
  });
  await scene(5, async () => {
    await go("/pm/ranking"); await wait(2500);
    await page.getByRole("button", { name: "Why" }).first().click();
  });
  await scene(6, async () => {
    await as("E03", "/warehouse");
    await page.getByRole("button", { name: new RegExp(state.pid) }).first().click(); await wait(1200);
    await page.getByRole("button", { name: /BRK-AC-20/ }).click(); await wait(3500);
    await page.getByRole("button", { name: "Enter code" }).click();
  });
  await scene(7, async () => {
    await page.getByRole("button", { name: /SKU\|BRK-AC-32/ }).click(); await wait(3800);
    await page.getByRole("button", { name: /BRK-AC-20/ }).click(); await wait(600);
    await page.getByRole("button", { name: "Enter code" }).click(); await wait(500);
    await page.getByRole("button", { name: /SKU\|BRK-AC-20/ }).click();
  });
  await scene(8, async () => {
    const finish = async (emp) => {
      const t = await tokenFor(emp);
      const cart = (await api("GET", "/warehouse/queue", t)).open.find((c) => c.project_id === state.pid);
      for (const ln of cart.lines.filter((l) => l.qty_picked < l.qty_needed)) {
        await api("POST", `/warehouse/carts/${cart.cart_id}/light`, t, { line_id: ln.id });
        await api("POST", `/warehouse/carts/${cart.cart_id}/scan`, t, { line_id: ln.id, qr: `SKU|${ln.sku}`, qty: ln.qty_needed - ln.qty_picked, direction: "retrieve" });
      }
      return cart;
    };
    const c2 = await finish("E03");
    await go("/warehouse");
    await page.getByRole("button", { name: new RegExp(state.pid) }).first().click(); await wait(800);
    await page.getByRole("button", { name: "Approve cart" }).click(); await wait(700);
    await page.getByRole("button", { name: "Approve and update stock" }).click(); await wait(1200);
    const c1 = await finish("E02");
    await api("POST", `/warehouse/carts/${c1.cart_id}/approve`, await tokenFor("E02"));
    await go(`/warehouse/label/${c2.cart_id}`); await wait(500);
  });
  await scene(9, async () => {
    const det = await api("GET", `/projects/${state.pid}`, await tokenFor("E01"));
    await as("E01", `/pm/dispatch?day=${det.launch_date}`); await wait(800);
    await page.getByRole("button", { name: /^Plan / }).click(); await wait(2600);
    await page.getByRole("button", { name: "Why?" }).first().click(); await wait(5000);
    await page.keyboard.press("Escape"); await wait(600);
    await page.getByRole("button", { name: "Approve trip" }).first().click(); await wait(800);
  });
  await scene(10, async () => {
    const det = await api("GET", `/projects/${state.pid}`, await tokenFor("E01"));
    const trip = det.dispatches.find((d) => d.status === "approved");
    state.trip = trip;
    const driver = trip.crew.find((c) => c.is_driver).employee_id;
    await page.evaluate(() => localStorage.setItem("gpc.consent.seen", "1"));
    const t = await tokenFor(driver);
    await api("POST", "/crew/consent", t, { gps: true });
    await page.evaluate((tok) => sessionStorage.setItem("gpc.token", tok), t);
    await go("/crew");
    const tab = page.getByRole("button", { name: new RegExp(state.pid) });
    if (await tab.count()) await tab.first().click();
    await page.locator("[aria-label='Next step']").scrollIntoViewIfNeeded(); await caption(cap);
    for (const ref of [...trip.crew.map((c) => c.employee_id), trip.vehicle_id, state.pid]) {
      await page.getByRole("button", { name: new RegExp(`^${ref}$`) }).click(); await wait(550);
    }
    await wait(1200);
    await page.getByRole("button", { name: "Record departure" }).click(); await wait(1500);
    await page.getByRole("button", { name: "I have arrived" }).click(); await wait(800);
  });
  await scene(11, async () => {
    await page.locator("input[type=file]").setInputFiles({ name: "before.png", mimeType: "image/png", buffer: png([170, 150, 120]) }); await wait(1200);
    await page.getByRole("button", { name: "Start install timer" }).click(); await wait(1600);
    await page.getByRole("button", { name: /Stop timer/ }).click(); await wait(900);
    await page.locator("input[type=file]").setInputFiles({ name: "after.png", mimeType: "image/png", buffer: png([30, 90, 150]) }); await wait(1200);
    await page.getByRole("button", { name: "Back at the warehouse" }).click();
  });
  await scene(12, async () => { await as("E01", "/pm/map"); await wait(500); });
  await scene(13, async () => {
    await as("E04", "/purchasing"); await wait(3200);
    await go("/purchasing/suppliers"); await wait(2300);
    await go("/purchasing/inventory");
  });
  await scene(14, async () => {
    await as("E01", `/pm/projects/${state.pid}`); await wait(800);
    await page.getByRole("button", { name: "Final check and payment" }).click(); await wait(800);
    await page.getByLabel("Remaining payment received").check(); await wait(500);
    await page.getByRole("button", { name: "Close project" }).click(); await wait(1500);
    await page.locator("#pd-timeline").scrollIntoViewIfNeeded().catch(() => {});
  });
  await scene(15, async () => { await go("/pm"); await wait(500); });

  fs.writeFileSync(path.join(DIR, "offsets.json"), JSON.stringify(offsets, null, 1));
  await ctx.close();
  const vid = await page.video().path();
  await browser.close();
  fs.renameSync(vid, path.join(DIR, "raw.webm"));
  console.log("done", ((Date.now() - T0) / 1000).toFixed(1), "s");
})().catch((e) => { console.error("FAILED:", e.message.split("\n")[0]); process.exit(1); });
