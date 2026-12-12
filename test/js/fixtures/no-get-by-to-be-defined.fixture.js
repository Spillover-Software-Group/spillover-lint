// The cases for biome/no-get-by-to-be-defined.grit. Each line under a suppression naming
// `lint/plugin/no-get-by-to-be-defined` is one the rule must flag, and every other line must stay
// unflagged: test/js/rules.test.js runs the rule alone over this file and asserts exactly that.
import { render, screen, within } from "@testing-library/react";

it("asserts a query is defined", () => {
  const { getByText } = render(<main />);
  // biome-ignore lint/plugin/no-get-by-to-be-defined: fixture, on screen
  expect(screen.getByRole("heading")).toBeDefined();
  // biome-ignore lint/plugin/no-get-by-to-be-defined: fixture, destructured from render
  expect(getByText("Welcome")).toBeDefined();
  // biome-ignore lint/plugin/no-get-by-to-be-defined: fixture, every match
  expect(screen.getAllByRole("row")).toBeDefined();
  // biome-ignore lint/plugin/no-get-by-to-be-defined: fixture, a query that returns null
  expect(screen.queryByText("Saved")).toBeDefined();
  // biome-ignore lint/plugin/no-get-by-to-be-defined: fixture, inside a region
  expect(within(screen.getByRole("dialog")).getByText("Delete")).toBeDefined();
});

it("asserts what the element shows", async () => {
  render(<main />);
  expect(screen.getByRole("heading")).toHaveTextContent("Welcome");
  expect(screen.queryByText("Saved")).toBeNull();
  expect(await screen.findByText("Loaded")).toBeDefined();
  // Not a Testing Library query.
  expect(store.getById(1)).toBeDefined();
});
