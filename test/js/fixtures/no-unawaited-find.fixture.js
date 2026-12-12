// The cases for biome/no-unawaited-find.grit. Each line under a suppression naming
// `lint/plugin/no-unawaited-find` is one the rule must flag, and every other line must stay
// unflagged: test/js/rules.test.js runs the rule alone over this file and asserts exactly that.
import { render, screen } from "@testing-library/react";

it("leaves a find unawaited", () => {
  const { findByText } = render(<main />);
  // biome-ignore lint/plugin/no-unawaited-find: fixture, a statement on screen
  screen.findByText("Saved");
  // biome-ignore lint/plugin/no-unawaited-find: fixture, destructured from render
  findByText("Saved");
  // biome-ignore lint/plugin/no-unawaited-find: fixture, every match
  screen.findAllByRole("row");
  // biome-ignore lint/plugin/no-unawaited-find: fixture, straight into expect
  expect(screen.findByText("Saved")).toBeTruthy();
  // biome-ignore lint/plugin/no-unawaited-find: fixture, through resolves, not awaited
  expect(screen.findByText("Saved")).resolves.toBeVisible();
  // biome-ignore lint/plugin/no-unawaited-find: fixture, through resolves and not, not awaited
  expect(screen.findByText("Saved")).resolves.not.toBeNull();
});

it("awaits every find", async () => {
  render(<main />);
  await screen.findByText("Saved");
  expect(await screen.findByText("Saved")).toBeVisible();
  await expect(screen.findByText("Saved")).resolves.toBeVisible();
  await expect(screen.findByText("Saved")).resolves.not.toBeNull();
  const saved = screen.findByText("Saved");
  await saved;
  const loaded = () => screen.findByText("Loaded");
  await loaded();
  // Not a Testing Library query.
  Order.findById(1);
});

function waitForSaved() {
  return screen.findByText("Saved");
}
