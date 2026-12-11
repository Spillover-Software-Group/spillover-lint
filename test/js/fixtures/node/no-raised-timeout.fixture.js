// The cases for biome/node/no-raised-timeout.grit. Each line under a suppression naming
// `lint/plugin/no-raised-timeout` is one the rule must flag, and every other line must stay
// unflagged: test/js/rules.test.js runs the rule alone over this file and asserts exactly that.
import {
  configure,
  findByText,
  screen,
  waitFor,
  waitForElementToBeRemoved,
} from "@testing-library/dom";
import { afterAll, beforeEach, describe, expect, it, test, vi } from "vitest";

const LONG = 30_000;

// The tests below are registered only if a function runs, and nothing runs them.
const checks = () => {};

export function raisedLimits() {
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a test's limit
  it("a test", checks, 60_000);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a test's limit by name
  test("a test", checks, LONG);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a modified test's limit
  it.concurrent("a test", checks, 60_000);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a table test's limit
  it.each([[1]])("a test %i", checks, 60_000);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a chained test's limit
  it.concurrent.fails("a test", checks, 60_000);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a chained table test's limit
  it.concurrent.each([[1]])("a test %i", checks, 60_000);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a group's limit
  describe("a group", () => {}, 60_000);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a test's options
  it("a test", { timeout: 60_000 }, checks);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a test's options after its function
  test("a test", checks, { timeout: LONG });
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a group's options
  describe("a group", { timeout: 60_000 }, () => {});
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a hook's limit
  beforeEach(checks, 60_000);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a hook's limit by name
  afterAll(checks, LONG);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a poll's limit
  vi.waitFor(checks, 15_000);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a poll's limit by name
  vi.waitUntil(() => true, LONG);
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a poll's options
  vi.waitFor(checks, { timeout: 15_000, interval: 250 });
  // biome-ignore lint/plugin/no-raised-timeout: fixture, a poll's options by name
  vi.waitUntil(checks, { timeout: LONG });
  // biome-ignore lint/plugin/no-raised-timeout: fixture, every test's limit
  vi.setConfig({ testTimeout: 60_000 });
  // biome-ignore lint/plugin/no-raised-timeout: fixture, every hook's limit
  vi.setConfig({ hookTimeout: 60_000 });
}

// The code under test takes a `timeout` of its own (an HTTP client), and a test checks the one it
// sends.
const send = (run, options) => run(options);

export function defaultLimits() {
  it("a test", checks);
  it("a test", { retry: 1 }, checks);
  describe("a group", () => {});
  beforeEach(checks);
  vi.waitFor(checks, { interval: 5 });
  vi.waitUntil(checks);
  send(checks, { timeout: 20_000 });
  // Testing Library's waits are the browser form's business.
  waitFor(checks, { timeout: 3000 });
  waitForElementToBeRemoved(checks, { timeout: LONG });
  screen.findByText("text", {}, { timeout: 3000 });
  findByText(document.body, "text", {}, { timeout: 3000 });
  configure({ asyncUtilTimeout: 3000 });
  it("a test", () => {
    send(checks, { timeout: 20_000 });
    expect(checks).toHaveBeenCalledWith(
      expect.objectContaining({ timeout: 20_000 }),
    );
  });
}

// A timer the code under test sets is not a wait in the test.
export const later = (run) => setTimeout(run, 0);
