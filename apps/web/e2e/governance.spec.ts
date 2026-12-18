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
test("role isolation, edit, user tab synchronization and rollback", async ({
  page,
  context,
}) => {
  expect(process.env.FOODAI_QA).toBe("private-v2-test");
  const admin = await context.newPage();
  await signIn(page);
  await signIn(admin, true);
  await page.goto("/admin/users");
  await expect(page).toHaveURL("http://127.0.0.1:8092/");
  await admin.goto("/nhat-ky");
  await expect(admin).toHaveURL(/\/admin$/);
  await page.goto("/quet");
  await page.getByText("Thêm món thủ công").click();
  const first = page.locator('fieldset option[value="1"]').first();
  await expect(first).toHaveText("Bánh bao");
  await admin.goto("/admin/foods");
  const edit = async (value: string) => {
    await admin.getByLabel("Xem #1", { exact: true }).click();
    await admin.locator("dialog input[name=nameVi]").fill(value);
    await admin.getByText("Xem thay đổi", { exact: true }).click();
    if (process.env.EVIDENCE)
      await admin.screenshot({
        path: resolve(process.env.EVIDENCE, "edit.jpg"),
      });
    await admin.getByText("Xác nhận lưu", { exact: true }).click();
    await expect(admin.locator("dialog")).not.toBeVisible();
  };
  const name = "Bánh bao QA " + randomUUID().slice(0, 6);
  try {
    await edit(name);
    await expect(first).toHaveText(name);
    await edit("Bánh bao");
    await expect(first).toHaveText("Bánh bao");
  } finally {
    const url = "/api/v1/admin/foods/1";
    const auth = {
      Authorization:
        "Bearer " +
        (await admin.evaluate(() =>
          sessionStorage.getItem("foodai.session.v2"),
        )),
    };
    const check = await admin.request.get(url, { headers: auth });
    if ((await check.json()).data.nameVi === name) {
      const r = await admin.request.patch(url, {
        headers: {
          ...auth,
          "If-Match": check.headers().etag,
          "Idempotency-Key": randomUUID(),
        },
        data: { nameVi: "Bánh bao" },
      });
      expect(r.ok()).toBeTruthy();
    }
  }
  await admin.getByLabel("Đăng xuất").click();
  await signIn(admin);
  await expect(admin).toHaveURL("http://127.0.0.1:8092/");
  await expect(admin.locator('nav a[href="/admin/users"]')).toHaveCount(0);
});
test("real mixed table produces multiple editable regions and no automatic meal", async ({
  page,
}) => {
  await signIn(page);
  const count = async () =>
    page.evaluate(async () => {
      const res = await fetch("/api/v1/diary/daily-summary", {
        headers: {
          Authorization:
            "Bearer " + sessionStorage.getItem("foodai.session.v2"),
        },
      });
      const body = await res.json();
      return (body.data ?? body).recordedItemCount;
    });
  const n = await count();
  expect(typeof n).toBe("number");
  await page.goto("/quet");
  await page
    .getByLabel("Tải ảnh lên")
    .setInputFiles(resolve("public/food/8.jpg"));
  await expect(page.locator(".bbox")).toHaveCount(2, { timeout: 35000 });
  await expect(page.locator("fieldset")).toHaveCount(2);
  if (process.env.EVIDENCE)
    await page.screenshot({
      path: resolve(process.env.EVIDENCE, "table.jpg"),
      fullPage: true,
    });
  await page.getByLabel("Bỏ món 1", { exact: true }).click();
  await expect(page.locator("fieldset")).toHaveCount(1);
  expect(await count()).toBe(n);
});
