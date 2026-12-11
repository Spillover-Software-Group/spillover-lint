// The cases for biome/no-class-assertion.grit. Each line under a suppression naming
// `lint/plugin/no-class-assertion` is one the rule must flag, and every other line must stay
// unflagged: test/js/rules.test.js runs the rule alone over this file and asserts exactly that.
import { render, screen } from "@testing-library/react";

it("asserts class names", () => {
  render(<nav />);
  const link = screen.getByRole("link", { name: "Home" });
  // biome-ignore lint/plugin/no-class-assertion: fixture, toHaveClass
  expect(link).toHaveClass("active");
  // biome-ignore lint/plugin/no-class-assertion: fixture, negated
  expect(link).not.toHaveClass("hidden");
  // biome-ignore lint/plugin/no-class-assertion: fixture, classList
  expect(link.classList.contains("active")).toBe(true);
  // biome-ignore lint/plugin/no-class-assertion: fixture, className
  expect(link.className).toContain("active");
});

it("asserts the state a class stands for", () => {
  render(<nav />);
  const link = screen.getByRole("link", { name: "Home" });
  expect(link).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("checkbox")).toBeChecked();
  // A class read outside an assertion, to drive a widget the test does not own.
  if (link.classList.contains("collapsed")) link.click();
});
