import { test, expect, type Page } from "@playwright/test";
import { resolve } from "node:path";

async function signIn(page: Page, asAdmin = false) {
  await page.goto("/");
  await page
    .locator("input[name=email]")
    .fill(process.env[asAdmin ? "QA_ADMIN" : "QA_USER"]!);
  await page
    .locator("input[name=password]")
    .fill(process.env[asAdmin ? "QA_ADMIN_PASSWORD" : "QA_PASSWORD"]!);
  await page.getByText("Đăng nhập", { exact: true }).click();
  await expect(page.locator("header h1")).toBeVisible();
}
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";
test("User and Admin navigation: Tab, reverse Tab, focus boundaries, ESC and Enter", async ({
  browser,
}) => {
  test.setTimeout(220000);
  const dir = process.env.EVIDENCE && resolve(process.env.EVIDENCE, "keyboard");
  if (dir) mkdirSync(dir, { recursive: true });
  for (const admin of [false, true]) {
    const context = await browser.newContext({
      baseURL: "http://127.0.0.1:8092",
      locale: "vi-VN",
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    await signIn(page, admin);
    const nav = page.getByRole("navigation", { name: "Chức năng" }),
      opener = page.getByRole("button", { name: "Mở điều hướng" });
    for (const [width, height] of [
      [360, 800],
      [390, 844],
      [768, 1024],
      [1024, 768],
      [1366, 768],
      [1440, 900],
      [1920, 1080],
    ]) {
      await page.setViewportSize({ width, height });
      const mobile = width < 1101;
      if (mobile) {
        await opener.press("Enter");
        const dismiss = page.getByRole("button", { name: "Đóng", exact: true });
        await expect(dismiss).toBeFocused();
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Shift+Tab");
        await expect(
          page.getByRole("button", { name: "Đăng xuất" }),
        ).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(page.locator("aside a").first()).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(opener).toBeFocused();
        await page.keyboard.press("Space");
        await expect(dismiss).toBeFocused();
        if (width === 360) {
          const a = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
            .analyze();
          expect(a.violations.map((v) => [v.id, v.nodes[0].target])).toEqual(
            [],
          );
        }
      } else await expect(opener).toBeHidden();
      await expect(nav).toBeVisible();
      const links = nav.getByRole("link");
      const count = await links.count();
      expect(count).toBeGreaterThanOrEqual(admin ? 15 : 11);
      if (dir && mobile)
        await page.screenshot({
          path: resolve(dir, (admin ? "admin-" : "user-") + width + ".jpg"),
        });
      await page.locator("aside a").first().focus();
      if (!admin) await page.keyboard.press("Tab");
      if (mobile) await page.keyboard.press("Tab");
      for (let i = 0; i < count; i++) {
        await page.keyboard.press("Tab");
        const target = links.nth(i);
        await expect(target).toBeFocused();
        await expect(target).toHaveAccessibleName(/\S+/);
        await expect(target).toBeInViewport({ ratio: 0.5 });
        expect(
          await target.evaluate((el) => {
            const s = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            return s.outlineStyle !== "none" && r.width >= 24 && r.height >= 24;
          }),
        ).toBeTruthy();
      }
      const dest = await links.last().getAttribute("href");
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL("http://127.0.0.1:8092" + dest);
      if (mobile) await expect(opener).toBeFocused();
      await expect(page.locator("header h1")).toBeVisible();
      console.log(
        admin ? "admin" : "user",
        width,
        count,
        "navigation links reached",
      );
      await page.goto(admin ? "/admin" : "/");
      await expect(page.locator("header h1")).toBeVisible();
    }
    await context.close();
  }
});
