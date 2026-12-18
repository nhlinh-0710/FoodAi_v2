import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
test("location opt-in, denial, unavailable tiles, erase and network failure", async ({
  page: p,
  context,
}) => {
  await context.setGeolocation({ latitude: 16.06, longitude: 108.22 });
  await context.grantPermissions([]);
  await p.goto("/");
  await p.locator("input[name=email]").fill(process.env.QA_USER!);
  await p.locator("input[name=password]").fill(process.env.QA_PASSWORD!);
  await p.getByText("Đăng nhập", { exact: true }).click();
  await expect(p.locator("header h1")).toBeVisible();
  const requests: unknown[] = [];
  p.on("request", (r) => {
    if (r.url().endsWith("/locations/search")) requests.push(r.postDataJSON());
  });
  await p.goto("/ban-do");
  await p.getByPlaceholder("Ví dụ phở bò").fill("phở bò");
  const locate = p.getByRole("button", { name: "Dùng vị trí của tôi" });
  await locate.click();
  await expect(p.getByRole("alert")).toContainText("Không lấy được vị trí");
  expect(requests).toEqual([]);
  await context.grantPermissions(["geolocation"]);
  await p.route("https://tile.openstreetmap.org/**", (r) => r.abort());
  const url = "**/api/v1/locations/search";
  const response = p.waitForResponse(url, { timeout: 43000 });
  await locate.click();
  expect((await response).status()).toBe(200);
  expect(requests).toHaveLength(1);
  expect(requests[0]).toMatchObject({
    area: null,
    latitude: 16.06,
    longitude: 108.22,
    consent: true,
  });
  const cards = p.locator(".placeList article");
  await expect(p.getByText(/Không tải được lớp bản đồ/)).toBeVisible();
  await expect(cards.first()).toBeVisible();
  expect(await cards.count()).toBe(await p.locator(".map .pin").count());
  await cards.first().getByRole("button").click();
  await expect(p.locator(".map .pin").first()).toHaveClass(/\bon\b/);
  console.log(
    "No request on denial. Explicit consent, simulated browser coordinates, real POIs:",
    await cards.count(),
  );
  if (process.env.EVIDENCE)
    await p.screenshot({
      path: resolve(process.env.EVIDENCE, "map-fallback.jpg"),
    });
  await p.getByRole("button", { name: "Xóa vị trí" }).click();
  await expect(p.locator(".map")).toHaveCount(0);
  await expect(cards).toHaveCount(0);
  await p.route(url, (r) => r.abort());
  const area = p.getByPlaceholder("Hải Châu, Đà Nẵng");
  await area.fill("Hải Châu, Đà Nẵng");
  await p.getByText("Tìm quán", { exact: true }).click();
  await expect(p.getByRole("alert")).toContainText("Không kết nối");
  await expect(area).toHaveValue("Hải Châu, Đà Nẵng");
  expect(requests[1]).toMatchObject({
    consent: false,
    area: "Hải Châu, Đà Nẵng",
  });
  expect(requests[1]).not.toHaveProperty("latitude");
  expect(requests[1]).not.toHaveProperty("longitude");
  await expect(cards).toHaveCount(0);
});
