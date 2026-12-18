import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
const fixtures = resolve("../../tests/fixtures");
function watch(page: Page) {
  const errs: string[] = [];
  page.on("pageerror", (e) => errs.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400)
      errs.push(r.status() + " " + new URL(r.url()).pathname);
  });
  return errs;
}
test("register, profile, scan, corrections, manual, partial, diary, kitchen, assistant and logout", async ({
  page: p,
}) => {
  const errors = watch(p);
  const password = "Qa1" + randomUUID(),
    email = randomUUID() + "@example.test";
  await p.goto("/");
  await p.getByText("Đăng ký ngay").click();
  await p.locator("[name=name]").fill("Tài khoản QA");
  await p.locator("[name=email]").fill(email);
  await p.locator("[name=password]").fill(password);
  await p.getByText("Đăng ký", { exact: true }).click();
  await expect(p.getByText("Xin chào, QA")).toBeVisible();
  await p.getByText("Hồ sơ cá nhân").click();
  await p.locator("[name=age]").fill("28");
  await p.locator("[name=height]").fill("165");
  await p.locator("[name=weight]").fill("60");
  await p.locator("[name=sex]").selectOption("FEMALE");
  await p.locator("[name=activity]").selectOption("LIGHT");
  await p.locator("[name=none]").check();
  await p.getByText("Lưu hồ sơ").click();
  await expect(p.getByRole("status")).toContainText("Đã lưu");
  await p.getByText("Đến mục tiêu").click();
  await expect(p).toHaveURL(/muc-tieu$/);
  await p.getByRole("checkbox", { name: /Tôi thuộc nhóm áp dụng/ }).check();
  await p.getByText("Lưu mục tiêu").click();
  await expect(p.getByText("Đã cập nhật mục tiêu")).toBeVisible();
  for (const [file, n] of [
    ["pho.png", 1],
    ["mixed.png", 2],
    ["same-class.png", 2],
    ["blank.png", 0],
  ] as const) {
    await p.goto("/quet");
    await p
      .locator('input[aria-label="Tải ảnh lên"]')
      .setInputFiles(resolve(fixtures, file));
    await expect(p.locator(".photo + .between")).toBeVisible({
      timeout: 35000,
    });
    await expect(p.locator(".bbox")).toHaveCount(n);
    if (n === 0) await p.getByText("Thêm món thủ công").click();
    for (let i = 0; i < Math.max(n, 1); i++) {
      const pick = p.locator("fieldset").nth(i);
      if (!n || file === "mixed.png")
        await pick
          .locator("select")
          .first()
          .selectOption(i === 0 ? "6" : "18");
      await expect(
        pick.locator("select").nth(1).locator("option").nth(1),
      ).toBeAttached();
      await pick.locator("select").nth(1).selectOption({ index: 1 });
      await expect(pick.locator(".tint")).toContainText("kcal");
    }
    if (n === 2 && file === "mixed.png" && process.env.EVIDENCE)
      await p.screenshot({
        path: resolve(process.env.EVIDENCE, "hitl.jpg"),
        fullPage: true,
      });
    await p.getByText("Xác nhận và lưu bữa ăn").click();
    await expect(p).toHaveURL(/nhat-ky/);
    await expect(p.locator(".item").first()).toBeVisible();
  }
  await p.getByText("Thêm món", { exact: true }).click();
  await p.locator("fieldset select").first().selectOption("1");
  await p.locator("fieldset select").nth(1).selectOption({ index: 1 });
  await p.getByText("Xác nhận và lưu bữa ăn").click();
  await expect(p).toHaveURL(/nhat-ky/);
  await expect(p.locator(".item")).toHaveCount(7);
  await p.getByLabel("Sửa khối lượng").first().click();
  await p.locator("input[name=grams]").fill("123.45");
  await p.getByText("Lưu thay đổi").click();
  await expect(p.locator(".item").first()).toContainText("123,45");
  await p.getByText("Xóa bữa").first().click();
  await p.getByText("Xác nhận xóa").click();
  await expect(p.locator(".item")).toHaveCount(6);
  await p.getByLabel("Ngày trước").click();
  await expect(p.locator(".item")).toHaveCount(0);
  await p.getByRole("button", { name: "Hôm nay" }).click();
  await expect(p.locator(".item")).toHaveCount(6);
  await p.goto("/tro-ly");
  await p.getByLabel("Tin nhắn").fill("Hôm nay tôi đã ăn những gì?");
  await p.getByLabel("Gửi").click();
  await expect(p.locator(".conversation>div>div")).not.toBeEmpty();
  await p.goto("/kham-pha");
  await p.getByLabel("Tìm món ăn").fill("Phở");
  await expect(p.locator(".food").first()).toContainText(/phở/i);
  await p.goto("/gacha");
  await p.getByText("Quay chọn món").click();
  await expect(p.getByText("Xem món")).toBeVisible();
  await p.goto("/nau-an?id=1");
  await p.getByLabel("Số người ăn").selectOption("4");
  await expect(p.locator(".stock").first()).toContainText("600");
  await p.locator(".stock input").first().fill("300");
  await p.getByText("Lưu kế hoạch và danh sách mua").click();
  await expect(p.getByText("Đã lưu kế hoạch bếp")).toBeVisible();
  await p.goto("/mua-sam");
  await expect(p.locator(".panel .check").first()).toContainText("300");
  await p.getByLabel("Đăng xuất").click();
  await expect(p.locator("input[name=email]")).toBeVisible();
  expect(errors).toEqual([]);
});
