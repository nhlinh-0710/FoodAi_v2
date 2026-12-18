import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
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

test("admin lifecycle, focus return, loading, error, empty and modal views", async ({
  page: p,
}) => {
  expect(process.env.FOODAI_QA).toBe("private-v2-test");
  test.setTimeout(180000);
  await signIn(p, true);
  const dir = process.env.EVIDENCE && resolve(process.env.EVIDENCE, "states");
  if (dir) mkdirSync(dir, { recursive: true });
  async function inspect(state: string) {
    for (const [width, height] of [
      [1920, 1080],
      [1440, 900],
      [1366, 768],
      [1024, 768],
      [768, 1024],
      [390, 844],
      [360, 800],
    ]) {
      await p.setViewportSize({ width, height });
      await p.evaluate(async () => {
        await document.fonts.ready;
      });
      await expect
        .poll(() =>
          p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
        )
        .toBe(0);
      if (dir)
        await p.screenshot({
          path: resolve(dir, state + "-" + width + ".jpg"),
          quality: 76,
          animations: "disabled",
        });
      if (width === 1440 || width === 360) {
        const a = await new AxeBuilder({ page: p })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          .analyze();
        expect(
          a.violations.map((v) => [state, width, v.id, v.nodes[0].target]),
        ).toEqual([]);
      }
    }
  }
  const api = "**/api/v1/admin/foods?**";
  let release: () => void = () => {};
  const block = new Promise<void>((done) => {
    release = done;
  });
  await p.route(
    api,
    async (route) => {
      await block;
      await route.abort("failed");
    },
    { times: 1 },
  );
  await p.goto("/admin/foods");
  try {
    await expect(p.locator(".panel .loading")).toBeVisible();
    await inspect("loading");
  } finally {
    release();
  }
  await expect(p.getByRole("alert")).toContainText("Không kết nối");
  await inspect("error");
  await p.reload();
  await expect(
    p.getByRole("button", { name: "Xem #1", exact: true }),
  ).toBeVisible();
  const name = "QA-" + randomUUID().slice(0, 10);
  await p.getByLabel("Tìm kiếm", { exact: true }).fill(name);
  const empty = p.getByText("Không có bản ghi.");
  await expect(empty).toBeVisible();
  await inspect("empty");
  const add = p.getByRole("button", { name: "Thêm món", exact: true }),
    dlg = p.getByRole("dialog");
  await add.focus();
  await p.keyboard.press("Enter");
  await expect(dlg).toBeVisible();
  await p.keyboard.press("Escape");
  await expect(add).toBeFocused();
  await add.press("Space");
  await inspect("create");
  await dlg.getByLabel("Tên món").fill(name);
  await dlg.getByText("Xem trước", { exact: true }).click();
  await expect(dlg.locator("form")).toBeHidden();
  await inspect("preview");
  await dlg.getByText("Xác nhận tạo", { exact: true }).click();
  await expect(dlg).toBeHidden();
  const open = p.locator("tr").filter({ hasText: name }).getByRole("button");
  const status = dlg.locator("select[name=catalogStatus]");
  for (const [from, to] of [
    ["DRAFT", "PUBLISHED"],
    ["PUBLISHED", "ARCHIVED"],
  ]) {
    await open.click();
    await expect(status).toHaveValue(from);
    await status.selectOption(to);
    await dlg.getByText("Xem thay đổi").click();
    await dlg.getByText("Xác nhận lưu").click();
    await expect(dlg).toBeHidden();
  }
  await open.click();
  await expect(status).toHaveValue("ARCHIVED");
  await dlg.getByText("Xóa bản ghi").click();
  await inspect("delete");
  await dlg.getByText("Xác nhận xóa").click();
  await expect(dlg).toBeHidden();
  await expect(empty).toBeVisible();
  console.log(
    "6 states x 7 widths, 12 axe scans, keyboard Escape/Enter/Space, DRAFT -> PUBLISHED -> ARCHIVED -> DELETE",
  );
});
