const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const t = (await (await p.request.post("http://localhost:5173/api/auth/login", { data: { employee_id: "E01", password: "gpc2026" } })).json()).token;
  await p.addInitScript((tok) => sessionStorage.setItem("gpc.token", tok), t);
  await p.goto("http://localhost:5173/pm/dispatch?day=2026-12-02", { waitUntil: "networkidle" });
  await p.getByRole("button", { name: /^Plan / }).click(); await p.waitForTimeout(2500);
  await p.screenshot({ path: "docs/screenshots/r3-dispatch-1440.png", fullPage: true });
  await p.getByRole("button", { name: "Why?" }).first().click(); await p.waitForTimeout(600);
  await p.screenshot({ path: "docs/screenshots/r3-dispatch-drawer-1440.png" });
  await b.close(); console.log("ok");
})();
