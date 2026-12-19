import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import AxeBuilder from "@axe-core/playwright";

async function signIn(page: Page, email: string, password: string) {
  await page.goto("/");
  await page.locator("input[name=email]").fill(email);
  await page.locator("input[name=password]").fill(password);
  await page.getByText("Đăng nhập", { exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
}
async function inspect(page: Page, file: string) {
  await expect(page.locator("dialog")).toBeVisible();
  expect(
    await page.locator("dialog").evaluate((d) => d.scrollWidth - d.clientWidth),
  ).toBe(0);
  if (process.env.EVIDENCE)
    await page.screenshot({
      path: resolve(process.env.EVIDENCE, file + ".jpg"),
    });
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual(
    [],
  );
}
test("catalog review: independent decision, rejected history and mobile confirmation", async ({
  page,
  browser,
  request,
}) => {
  expect(process.env.FOODAI_QA).toBe("private-v2-test");
  const admin = {
    email: process.env.QA_ADMIN!,
    password: process.env.QA_ADMIN_PASSWORD!,
  };
  const other = {
    email: "review-" + randomUUID() + "@example.test",
    password: "A9" + randomUUID(),
  };
  const endpoint = "/api/v1/";
  const account = await request.post(endpoint + "auth/register", {
    data: { ...other, fullName: "QA Reviewer" },
  });
  expect(account.ok()).toBeTruthy();
  const path = endpoint + "admin/users/" + (await account.json()).id;
  const auth = await request.post(endpoint + "auth/login", { data: admin });
  const headers = {
    Authorization: "Bearer " + (await auth.json()).accessToken,
  };
  async function setRole(role: string) {
    const current = await request.get(path, { headers });
    expect(current.ok()).toBeTruthy();
    const result = await request.patch(path, {
      data: { role },
      headers: {
        ...headers,
        "If-Match": current.headers().etag,
        "Idempotency-Key": randomUUID(),
      },
    });
    expect(result.ok()).toBeTruthy();
  }
  await signIn(page, admin.email, admin.password);
  const reason = "Đối chiếu công thức " + randomUUID().slice(0, 8);
  await page.goto("/admin/recipes");
  await page.getByLabel("Đề xuất sửa #1", { exact: true }).click();
  const title = page.getByLabel("Tên công thức");
  const original = await title.inputValue();
  await title.fill(original + " QA");
  await page.getByLabel("Lý do và tài liệu đối chiếu").fill(reason);
  await page.getByText("Xem trước thay đổi", { exact: true }).click();
  await expect(page.locator(".newValue")).toContainText(original + " QA");
  await inspect(page, "review-preview");
  await page.getByText("Sửa lại", { exact: true }).click();
  await expect(title).toHaveValue(original + " QA");
  await page.getByText("Xem trước thay đổi", { exact: true }).click();
  await page.getByText("Gửi đề xuất", { exact: true }).click();
  await expect(page.getByText(/Đã gửi đề xuất #/)).toBeVisible();
  await page.locator('nav a[href="/admin/reviews"]').click();
  await page.locator(".reviewItem").filter({ hasText: reason }).click();
  await expect(page.getByText("Rút đề xuất", { exact: true })).toBeVisible();
  await expect(page.getByText("Phê duyệt", { exact: true })).toHaveCount(0);
  const isolated = await browser.newContext({
    viewport: { width: 360, height: 800 },
  });
  const reviewer = await isolated.newPage();
  await setRole("ADMIN");
  try {
    await signIn(reviewer, other.email, other.password);
    await reviewer.goto("/admin/reviews");
    const item = reviewer.locator(".reviewItem").filter({ hasText: reason });
    await item.click();
    await expect(
      reviewer.getByText("Phê duyệt", { exact: true }),
    ).toBeVisible();
    await reviewer.getByText("Từ chối", { exact: true }).click();
    const decide = reviewer.getByText("Xác nhận từ chối", { exact: true });
    await expect(decide).toBeDisabled();
    const note = "Cần đối chiếu thêm trước khi đổi tên.";
    await reviewer.getByLabel("Ghi chú quyết định").fill(note);
    await inspect(reviewer, "review-decision-mobile");
    await decide.click();
    await expect(reviewer.locator("dialog")).toHaveCount(0);
    await expect(item).toHaveCount(0);
    await reviewer.getByLabel("Trạng thái đề xuất").selectOption("REJECTED");
    await item.click();
    await expect(reviewer.locator("dialog")).toContainText(note);
    await inspect(reviewer, "review-history-mobile");
  } finally {
    await setRole("USER");
    await isolated.close();
  }
  await page.goto("/admin/recipes");
  await page.getByLabel("Đề xuất sửa #1", { exact: true }).click();
  await expect(title).toHaveValue(original);
});

test("price validation and withdrawing a proposed citation from the variant list", async ({
  page,
}) => {
  expect(process.env.FOODAI_QA).toBe("private-v2-test");
  await signIn(page, process.env.QA_ADMIN!, process.env.QA_ADMIN_PASSWORD!);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin/prices");
  await page.getByLabel("Đề xuất sửa #1", { exact: true }).click();
  const dialog = page.locator("dialog");
  await expect(dialog).not.toContainText("data03-");
  await page
    .getByLabel("Lý do và tài liệu đối chiếu")
    .fill("Kiểm tra giá tham khảo");
  const preview = page.getByText("Xem trước thay đổi", { exact: true });
  await preview.click();
  await expect(dialog.getByRole("alert")).toContainText("ít nhất một");
  const min = dialog.locator("input[name=lower]");
  await min.fill("99999999");
  await preview.click();
  await expect(dialog.getByRole("alert")).toContainText("thứ tự giá");
  await page.keyboard.press("Escape");
  await page.goto("/admin/variants");
  await page.getByLabel("Đề xuất nguồn #1", { exact: true }).click();
  const reason = "Đối chiếu trích dẫn " + randomUUID().slice(0, 8);
  await dialog
    .locator("textarea[name=nutritionSource]")
    .fill("Ghi chú QA cần đối chiếu");
  await page.getByLabel("Lý do và tài liệu đối chiếu").fill(reason);
  await preview.click();
  await page.getByText("Gửi đề xuất", { exact: true }).click();
  await expect(page.getByText(/Đã gửi đề xuất #/)).toBeVisible();
  await page.goto("/admin/reviews");
  const item = page.locator(".reviewItem").filter({ hasText: reason });
  await item.click();
  await page.getByText("Rút đề xuất", { exact: true }).click();
  await page.getByLabel("Ghi chú quyết định").fill("Cần bổ sung trích dẫn.");
  await page.getByText("Xác nhận rút đề xuất", { exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByLabel("Trạng thái đề xuất").selectOption("WITHDRAWN");
  await item.click();
  await expect(dialog).toContainText("Cần bổ sung trích dẫn.");
});
