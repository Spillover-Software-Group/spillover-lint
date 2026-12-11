// The cases for biome/no-raised-timeout.grit. Each line under a suppression naming
// `lint/plugin/no-raised-timeout` is one the rule must flag, and every other line must stay
// unflagged: test/js/rules.test.js runs the rule alone over this file and asserts exactly that.
import {
  configure,
  findByText,
  screen,
  waitFor,
  waitForElementToBeRemoved,
  within,
} from "@testing-library/react";

const LONG = 3000;

// The tests below are registered only if a function runs, and nothing runs them.
const checks = () => {};

export function raisedLimits() {
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a test's limit
  it("a test's limit", checks, 15000);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a test's limit by name
  test("a test's limit by name", checks, LONG);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a modified test's limit
  it.concurrent("a modified test's limit", checks, 15000);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a table test's limit
  it.each([[1]])("a table test's limit %i", checks, 15000);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a chained test's limit
  it.concurrent.fails("a chained test's limit", checks, 15000);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a chained table test's limit
  it.concurrent.each([[1]])("a chained table test's limit %i", checks, 15000);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a group's limit
  describe("a group's limit", () => {}, 15000);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a test's options
  it("a test's options", { timeout: 15000 }, checks);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a test's options after its function
  test("a test's options after its function", checks, { timeout: LONG });
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a group's options
  describe("a group's options", { timeout: 15000 }, () => {});
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a hook's limit
  beforeEach(checks, 15000);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a hook's limit by name
  afterAll(checks, LONG);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a poll's limit
  vi.waitFor(checks, 15000);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a poll's limit by name
  vi.waitUntil(() => true, LONG);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a poll's options
  vi.waitFor(checks, { timeout: 15000, interval: 250 });
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a poll's options by name
  vi.waitUntil(checks, { timeout: LONG });
  // biome-ignore lint/plugin/no-raised-timeout: fixture, Testing Library's wait
  waitFor(checks, { timeout: 3000 });
  // biome-ignore lint/plugin/no-raised-timeout: fixture, Testing Library's wait for a removal
  waitForElementToBeRemoved(checks, { timeout: LONG });
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a query's wait
  screen.findByText("text", {}, { timeout: 3000 });
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a query's wait inside an element
  within(document.body).findAllByRole("button", {}, { timeout: 3000 });
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a query's wait, the query taken from render()
  findByText("text", {}, { timeout: 3000 });
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a query's wait on a container
  findByText(document.body, "text", {}, { timeout: 3000 });
  // biome-ignore lint/plugin/no-raised-timeout: fixture, every test's limit
  vi.setConfig({ testTimeout: 15000 });
  // biome-ignore lint/plugin/no-raised-timeout: fixture, every hook's limit
  vi.setConfig({ hookTimeout: 15000 });
  // biome-ignore lint/plugin/no-raised-timeout: fixture, every Testing Library wait's limit
  configure({ asyncUtilTimeout: 3000 });
}

// The code under test takes a `timeout` of its own (a fetch, an idle callback), and a test passes
// it and checks where it goes.
const schedule = (run, options) => run(options);

export const productLimits = [{ timeout: 300 }, { timeout: LONG }];

export function productOptions(timeout) {
  schedule(checks, { timeout: LONG });
  return { timeout };
}

export function defaultLimits() {
  it("a test on the default limit", checks);
  it("a test with options", { retry: 1 }, checks);
  describe("a group on the default limit", () => {});
  beforeEach(checks);
  vi.waitFor(checks, { interval: 5 });
  waitFor(checks);
  screen.findByText("text");
  schedule(checks, { timeout: 1234 });
  it("a test that passes a timeout on", () => {
    const passed = vi.fn();
    schedule(passed, { timeout: 1234 });
    expect(passed).toHaveBeenCalledWith({ timeout: 1234 });
  });
}

// A timer the code under test sets is not a wait in the test.
export const later = (run) => setTimeout(run, 0);
