// @vitest-environment jsdom
import { afterEach, it, expect } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { ErrorBox, Empty, Loading } from "./ui";

afterEach(cleanup);
it("announces waiting as a status", () => {
  render(<Loading />);
  expect(screen.getByRole("status").textContent).toContain("Đang tải");
});
it("does not leave an alert after the request recovers", () => {
  const { rerender } = render(
    <ErrorBox error={new Error("Kiểm tra kết nối")} />,
  );
  expect(screen.getByRole("alert").textContent).toBe("Kiểm tra kết nối");
  rerender(<ErrorBox error={null} />);
  expect(screen.queryByRole("alert")).toBeNull();
});
it("renders untrusted content as text", () => {
  const { container } = render(<Empty>{"<script>hi</script>"}</Empty>);
  expect(container.querySelector("script")).toBeNull();
  expect(container.textContent).toBe("<script>hi</script>");
});
