// Design QA: screenshot every interface at 1440 (desktop), 1024 (tablet) and 390 (phone).
// Usage: node scripts/screenshots.cjs [filter]   (servers must be running: make demo)
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

const BASE = process.env.BASE || "http://localhost:5173";
const OUT = path.join(__dirname, "..", "docs", "screenshots");
const filter = process.argv[2] || "";

const SHOTS = [
  { name: "login", user: null, url: "/login", widths: [1440, 390] },
  { name: "pm-today", user: "E01", url: "/pm", widths: [1440, 1024, 390] },
  { name: "pm-project", user: "E01", url: "/pm/projects/A00136", widths: [1440, 390] },
  { name: "pm-new", user: "E01", url: "/pm/new", widths: [1440] },
  { name: "pm-ranking", user: "E01", url: "/pm/ranking", widths: [1440] },
  { name: "pm-dispatch", user: "E01", url: "/pm/dispatch?day=2026-11-30", widths: [1440] },
  { name: "pm-map", user: "E01", url: "/pm/map", widths: [1440] },
  { name: "pm-archive", user: "E01", url: "/pm/archive", widths: [1440] },
  { name: "pm-admin", user: "E01", url: "/pm/admin", widths: [1440] },
  { name: "wh1-pick", user: "E02", url: "/warehouse", widths: [1440, 1024], click: "lines" },
  { name: "wh2-pick", user: "E03", url: "/warehouse", widths: [1024], click: "lines" },
  { name: "wh-count", user: "E02", url: "/warehouse/count", widths: [1024] },
  { name: "buy-runway", user: "E04", url: "/purchasing", widths: [1440, 1024] },
  { name: "buy-suppliers", user: "E04", url: "/purchasing/suppliers", widths: [1440] },
  { name: "buy-inventory", user: "E04", url: "/purchasing/inventory", widths: [1440] },
  { name: "crew-mission", user: "E08", url: "/crew", widths: [390], consent: true },
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  for (const s of SHOTS.filter((x) => x.name.includes(filter))) {
    for (const w of s.widths) {
      const ctx = await browser.newContext({ viewport: { width: w, height: w === 390 ? 844 : w === 1024 ? 768 : 900 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      if (s.user) {
        const r = await page.request.post(`${BASE}/api/auth/login`, { data: { employee_id: s.user, password: "gpc2026" } });
        const { token } = await r.json();
        await page.addInitScript(([t, c]) => { sessionStorage.setItem("gpc.token", t); if (c) localStorage.setItem("gpc.consent.seen", "1"); }, [token, !!s.consent]);
      }
      await page.goto(BASE + s.url, { waitUntil: "networkidle" });
      await page.waitForTimeout(600);
      if (s.click === "lines") {
        const btn = page.locator("section[aria-label^='Lines of'] li button").nth(1);
        if (await btn.count()) { await btn.click(); await page.waitForTimeout(500); }
      }
      const file = path.join(OUT, `${s.name}-${w}.png`);
      await page.screenshot({ path: file, fullPage: w !== 390 || s.name !== "crew-mission" ? true : true });
      console.log("saved", path.relative(process.cwd(), file));
      await ctx.close();
    }
  }
  await browser.close();
})();
