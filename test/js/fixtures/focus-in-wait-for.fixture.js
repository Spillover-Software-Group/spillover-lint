// The cases for biome/focus-in-wait-for.grit. Each line under a suppression naming
// `lint/plugin/focus-in-wait-for` is one the rule must flag, and every other line must stay
// unflagged: test/js/rules.test.js runs the rule alone over this file and asserts exactly that.
import { waitFor } from "@testing-library/react";

const field = document.createElement("input");

it("asserts focus at once", () => {
  // biome-ignore lint/plugin/focus-in-wait-for: fixture, focus at once
  expect(field).toHaveFocus();
  // biome-ignore lint/plugin/focus-in-wait-for: fixture, focus gone at once
  expect(field).not.toHaveFocus();
});

it("waits for focus to go", async () => {
  // biome-ignore lint/plugin/focus-in-wait-for: fixture, focus gone, waited for
  await waitFor(() => expect(field).not.toHaveFocus());
  // biome-ignore lint/plugin/focus-in-wait-for: fixture, focus gone, polled for
  await vi.waitFor(() => expect(field).not.toHaveFocus());
});

it("waits for focus", async () => {
  await waitFor(() => expect(field).toHaveFocus());
  await vi.waitFor(() => expect(field).toHaveFocus());
});
