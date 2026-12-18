import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
test("manual area, attribution, both selection directions, explicit route link", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.locator("input[name=email]").fill(process.env.QA_USER!);
  await p.locator("input[name=password]").fill(process.env.QA_PASSWORD!);
  await p.getByText("Đăng nhập", { exact: true }).click();
  await expect(p.locator("header h1")).toBeVisible();
  await p.goto("/ban-do");
  await p.getByPlaceholder("Ví dụ phở bò").fill("phở bò");
  await p.getByPlaceholder("Hải Châu, Đà Nẵng").fill("Hải Châu, Đà Nẵng");
  const response = p.waitForResponse("**/api/v1/locations/search");
  await p.getByText("Tìm quán", { exact: true }).click();
  expect((await response).status()).toBe(200);
  const cards = p.locator(".placeList article");
  const pins = p.locator(".map .pin");
  await expect(cards.first()).toBeVisible();
  expect(await pins.count()).toBe(await cards.count());
  await expect(p.locator(".leaflet-control-attribution")).toContainText(
    "OpenStreetMap",
  );
  await cards.first().locator("button").click();
  await expect(pins.first()).toHaveClass(/\bon\b/);
  await pins.nth(1).focus();
  await pins.nth(1).press("Enter");
  await expect(cards.nth(1)).toHaveClass(/active/);
  await pins.first().press("Space");
  await expect(cards.first()).toHaveClass(/active/);
  await pins.nth(1).press("Enter");
  await expect(cards.nth(1)).toHaveClass(/active/);
  await expect(cards.nth(1).locator("a")).toHaveAttribute(
    "href",
    /^https:\/\/www.google.com\/maps\/dir\//,
  );
  await expect(p.locator(".leaflet-tile-loaded").first()).toBeVisible({
    timeout: 15000,
  });
  console.log(
    "Places",
    await cards.count(),
    "pins",
    await pins.count(),
    "tiles",
    await p.locator(".leaflet-tile-loaded").count(),
  );
  if (process.env.EVIDENCE)
    await p.screenshot({ path: resolve(process.env.EVIDENCE, "location.jpg") });
});
