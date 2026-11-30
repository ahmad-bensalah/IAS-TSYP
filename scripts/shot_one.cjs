// node scripts/shot_one.cjs <user> <url> <file> <w> <h> [full]
const { chromium } = require("playwright");
const [, , user, url, file, w, h, full] = process.argv;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: +w, height: +h } });
  const p = await ctx.newPage();
  if (user !== "-") {
    const t = (await (await p.request.post("http://localhost:5173/api/auth/login", { data: { employee_id: user, password: "gpc2026" } })).json()).token;
    await p.addInitScript((tok) => { sessionStorage.setItem("gpc.token", tok); localStorage.setItem("gpc.consent.seen", "1"); }, t);
  }
  await p.goto("http://localhost:5173" + url, { waitUntil: "networkidle" });
  await p.waitForTimeout(6000);
  await p.screenshot({ path: `docs/screenshots/${file}`, fullPage: full === "full" });
  await b.close(); console.log("saved", file);
})();
