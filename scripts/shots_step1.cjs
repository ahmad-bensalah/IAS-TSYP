// Step 1 screenshots: kit diagram (good and wrong kit), pick screen part icons, crew kit.
const { chromium } = require("playwright");
const path = require("path");
const BASE = "http://localhost:5173";
const OUT = path.join(__dirname, "..", "docs", "screenshots");

(async () => {
  const b = await chromium.launch();
  const shot = async (user, url, file, w, h, fn) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h } });
    const p = await ctx.newPage();
    const t = (await (await p.request.post(`${BASE}/api/auth/login`, { data: { employee_id: user, password: "gpc2026" } })).json()).token;
    await p.addInitScript((tok) => { sessionStorage.setItem("gpc.token", tok); localStorage.setItem("gpc.consent.seen", "1"); }, t);
    await p.goto(BASE + url, { waitUntil: "networkidle" });
    await p.waitForTimeout(600);
    if (fn) await fn(p);
    await p.screenshot({ path: path.join(OUT, file), fullPage: false });
    console.log("saved", file);
    await ctx.close();
  };
  const kitPanel = async (p) => { await p.locator("#np-mat").scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, -70)); await p.waitForTimeout(400); };
  await shot("E01", "/pm/new", "s1-kit-ok-1440.png", 1440, 900, kitPanel);
  await shot("E01", "/pm/new", "s1-kit-wrong-1440.png", 1440, 900, async (p) => {
    await p.getByLabel("Quantity of PV-450").fill("0");
    await p.getByRole("combobox", { name: "Add item" }).selectOption("PV-550");
    await p.getByLabel("Quantity of PV-550").fill("10");
    await p.getByLabel("Quantity of BRK-AC-20").fill("0");
    await p.getByRole("combobox", { name: "Add item" }).selectOption("BRK-AC-32");
    await p.getByLabel("Quantity of CAB-EARTH-6").fill("0");
    await p.waitForTimeout(700);
    await kitPanel(p);
  });
  await shot("E01", "/pm/projects/A00137", "s1-project-1440.png", 1440, 900, async (p) => { await p.locator("#pd-kit").scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, -70)); });
  await shot("E03", "/warehouse", "s1-pick-1024.png", 1024, 768, async (p) => {
    await p.locator("section[aria-label^='Lines of'] li button").nth(2).click(); await p.waitForTimeout(500);
  });
  await shot("E03", "/warehouse", "s1-scan-1024.png", 1024, 768, async (p) => {
    await p.locator("section[aria-label^='Lines of'] li button").nth(2).click(); await p.waitForTimeout(300);
    await p.getByRole("button", { name: "Simulate scan" }).click(); await p.waitForTimeout(400);
  });
  await b.close();
})();
