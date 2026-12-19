import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { mkdirSync, writeFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
const sizes = [
  [1440, 900],
  [390, 844],
  [1920, 1080],
  [1366, 768],
  [1024, 768],
  [768, 1024],
  [360, 800],
];
const groups = [
  [
    "",
    "nhat-ky",
    "quet",
    "ho-so",
    "muc-tieu",
    "goi-y",
    "an-ngoai",
    "nau-an",
    "nau-an?id=1",
    "mua-sam",
    "kham-pha",
    "gacha",
    "ban-do",
    "tro-ly",
  ],
  [
    "admin",
    ...[
      "users",
      "foods",
      "variants",
      "portions",
      "recipes",
      "prices",
      "sources",
      "reviews",
      "quality",
      "locations",
      "recognition-feedback",
      "audit-logs",
      "history",
      "system-health",
    ].map((s) => "admin/" + s),
  ],
];
test("responsive workspace audit", async ({ browser }) => {
  test.setTimeout(540000);
  const out = resolve(process.env.EVIDENCE || "test-results/screens");
  mkdirSync(out, { recursive: true });
  const log: unknown[] = [],
    errors: string[] = [],
    violations: unknown[] = [];
  for (const [i, routes] of groups.entries()) {
    const context = await browser.newContext({
      baseURL: "http://127.0.0.1:8092",
      locale: "vi-VN",
    });
    const p = await context.newPage();
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400)
        errors.push(r.status() + " " + new URL(r.url()).pathname);
    });
    await p.goto("/");
    if (!i) routes.unshift("login");
    for (const r of routes) {
      if (!r || r === "admin") {
        await p
          .locator("input[name=email]")
          .fill(process.env[i ? "QA_ADMIN" : "QA_USER"]!);
        await p
          .locator("input[name=password]")
          .fill(process.env[i ? "QA_ADMIN_PASSWORD" : "QA_PASSWORD"]!);
        await p.getByText("Đăng nhập", { exact: true }).click();
        await p.waitForSelector("header");
      }
      const before = Date.now();
      if (r !== "login") await p.goto("/" + r);
      await p.waitForSelector(r === "login" ? ".auth" : "header h1", {
        timeout: 25000,
      });
      await p.locator(".loading").first().waitFor({ state: "hidden" });
      await p.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(
          Array.from(document.images).map((i) => i.decode().catch(() => null)),
        );
      });
      const ms = Date.now() - before;
      for (const [width, height] of sizes) {
        await p.setViewportSize({ width, height });
        await p.waitForTimeout(60);
        const issues = await p.evaluate(() => ({
          over: document.documentElement.scrollWidth - innerWidth,
          broken: [...document.images].filter((i) => !i.naturalWidth).length,
          errors: document.querySelectorAll(".error").length,
          nav:
            !!document.querySelector("nav") ||
            !!document.querySelector(".auth"),
        }));
        const file =
          (r || "home").replace(/[^a-z0-9-]/g, "_") + "-" + width + ".jpg";
        log.push({ file, ...issues, ms });
        if (issues.over || issues.broken || issues.errors || !issues.nav)
          errors.push(file + JSON.stringify(issues));
        await p.screenshot({
          path: resolve(out, file),
          type: "jpeg",
          quality: 75,
          animations: "disabled",
        });
        if (width === 1440 || width === 390) {
          const results = await new AxeBuilder({ page: p })
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
            .analyze();
          for (const v of results.violations)
            violations.push([
              file,
              v.id,
              v.nodes.slice(0, 2).map((n) => n.target),
            ]);
        }
      }
      writeFileSync(
        resolve(out, "visual.json"),
        JSON.stringify({ log, errors, violations }, null, 1),
      );
    }
    await context.close();
  }
  console.log(log.length, "screens", violations.length, "axe findings");
  expect(errors).toEqual([]);
  expect(violations).toEqual([]);
});
