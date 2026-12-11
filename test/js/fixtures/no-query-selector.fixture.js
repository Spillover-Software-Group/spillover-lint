// The cases for biome/no-query-selector.grit. Each line under a suppression naming
// `lint/plugin/no-query-selector` is one the rule must flag, and every other line must stay
// unflagged: test/js/rules.test.js runs the rule alone over this file and asserts exactly that.
import { render, screen } from "@testing-library/react";

it("queries by selector", () => {
  const { container, baseElement } = render(<form />);
  const view = render(<form />);
  // biome-ignore lint/plugin/no-query-selector: fixture, on the container
  container.querySelector(".error");
  // biome-ignore lint/plugin/no-query-selector: fixture, every match
  container.querySelectorAll("li");
  // biome-ignore lint/plugin/no-query-selector: fixture, on the base element
  baseElement.querySelector("[role=dialog]");
  // biome-ignore lint/plugin/no-query-selector: fixture, read off the render's result
  view.container.querySelector("input[type=file]");
  // biome-ignore lint/plugin/no-query-selector: fixture, on the document
  document.querySelector("#portal");
  // biome-ignore lint/plugin/no-query-selector: fixture, on the body
  document.body.querySelectorAll("button");
});

it("queries by role, label and text", () => {
  render(<form />);
  screen.getByRole("button", { name: "Save" });
  screen.getByLabelText("Email");
  // An element the test built itself, not the rendered page.
  const list = document.createElement("ul");
  list.querySelector("li");
});
