// Screenshots of the client portal and the request flow screens (run with the app on :5173).
const { chromium } = require("playwright");
const BASE = process.env.BASE || "http://localhost:5173";
const OUT = "docs/screenshots/portal/";
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const shot = async (name, full = false) => { await page.waitForTimeout(1200); await page.screenshot({ path: OUT + name + ".png", fullPage: full }); console.log("•", name); };
  const as = async (id, url) => {
    const r = await page.request.post(`${BASE}/api/auth/login`, { data: { employee_id: id, password: "gpc2026" } });
    const t = (await r.json()).token;
    await page.goto(BASE + "/login");
    await page.evaluate((tk) => sessionStorage.setItem("gpc.token", tk), t);
    await page.goto(BASE + url, { waitUntil: "networkidle" });
  };
  await page.goto(BASE + "/login", { waitUntil: "networkidle" }); await shot("01-login", true);
  await page.goto(BASE + "/request", { waitUntil: "networkidle" }); await shot("02-request-form", true);
  for (const [code, n] of [["SFX7Q2M9KA", "03-track-review"], ["THY9C3L5WD", "04-track-engineers"], ["MDN2H7P4QE", "05-track-chatbot"], ["SKE5V1R8MF", "06-track-design"], ["AGR3K6W2ZT", "07-track-project"]]) {
    await page.goto(`${BASE}/track/${code}`, { waitUntil: "networkidle" }); await shot(n, true);
  }
  await as("E01", "/pm/requests"); await shot("08-pm-requests");
  await page.getByText("R0001").first().click(); await shot("09-pm-accept-visit");
  await page.keyboard.press("Escape");
  await as("E16", "/visits"); await shot("10-eng-visits");
  await page.getByText(/R0003 ·/).click(); await shot("11-eng-survey-form");
  await as("E18", "/reviews"); await shot("12-mgr-reviews");
  await page.getByText("R0005").first().click(); await shot("13-mgr-review-kit");
  await as("E03", "/warehouse"); await shot("14-warehouse-neutral-shelf");
  console.log(errors.length ? "console errors:\n" + [...new Set(errors)].join("\n") : "no console errors");
  await b.close();
})();
