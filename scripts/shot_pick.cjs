// node scripts/shot_pick.cjs <user> <file> <w> <h> [wrong]
const { chromium } = require("playwright");
const [, , user, file, w, h, wrong] = process.argv;
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: +w, height: +h } })).newPage();
  const t = (await (await p.request.post("http://localhost:5173/api/auth/login", { data: { employee_id: user, password: "gpc2026" } })).json()).token;
  await p.addInitScript((tok) => sessionStorage.setItem("gpc.token", tok), t);
  await p.goto("http://localhost:5173/warehouse", { waitUntil: "networkidle" });
  await p.waitForTimeout(800);
  const line = p.locator("section[aria-label^='Lines of'] li button").nth(user === "E03" ? 3 : 1);
  await line.click(); await p.waitForTimeout(700);
  if (wrong) {
    await p.getByRole("button", { name: "Simulate scan" }).click(); await p.waitForTimeout(300);
    await p.getByRole("button", { name: /SKU\|BRK-AC-32/ }).click(); await p.waitForTimeout(500);
  }
  await p.screenshot({ path: `docs/screenshots/${file}`, fullPage: true });
  await b.close(); console.log("saved", file);
})();
