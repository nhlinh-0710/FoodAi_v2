// @vitest-environment jsdom
import { afterEach, describe, it, expect, vi } from "vitest";
import { shift } from "./ui";
import {
  account,
  cache,
  number,
  quality,
  request,
  setSession,
  token,
} from "./api";
afterEach(() => {
  vi.unstubAllGlobals();
  setSession();
});
describe("time and quality", () => {
  it("crosses leap day", () =>
    expect(shift("2024-03-01", -1)).toBe("2024-02-29"));
  it("crosses year boundary", () =>
    expect(shift("2026-12-31", 1)).toBe("2027-01-01"));
  it("distinguishes missing from zero", () => {
    expect(number(null)).toBe("—");
    expect(number(0)).toBe("0");
  });
  it("never marks an estimate verified", () =>
    expect(quality("ESTIMATED")).toBe("Ước tính"));
  it("rejects a malformed account", () =>
    expect(account.safeParse({ user: { role: "admin" } }).success).toBe(false));
});
describe("authenticated queries", () => {
  it("clears private data on session change", () => {
    cache.setQueryData(["private"], 42);
    setSession("new");
    expect(cache.getQueryData(["private"])).toBeUndefined();
  });
  it("rejects a response from an earlier account", async () => {
    setSession("before");
    vi.stubGlobal("fetch", async () => new Response('{"id":14}'));
    const result = request("me");
    setSession("after");
    await expect(result).rejects.toThrow(/thay đổi/);
  });
  it("revokes the local session on a 401", async () => {
    setSession("active");
    vi.stubGlobal("fetch", async () => new Response("", { status: 401 }));
    await expect(request("me")).rejects.toThrow();
    expect(token()).toBeNull();
  });
  it("rejects non-json success", async () => {
    vi.stubGlobal("fetch", async () => new Response("html"));
    await expect(request("me")).rejects.toThrow();
  });
  it("keeps a measured zero", async () => {
    vi.stubGlobal(
      "fetch",
      async () => new Response('{"success":true,"data":0}'),
    );
    expect(await request("x")).toBe(0);
  });
});
