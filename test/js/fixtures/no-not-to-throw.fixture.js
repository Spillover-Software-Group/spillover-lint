// The cases for biome/no-not-to-throw.grit. Each line under a suppression naming
// `lint/plugin/no-not-to-throw` is one the rule must flag, and every other line must stay
// unflagged: test/js/rules.test.js runs the rule alone over this file and asserts exactly that.
import { parse } from "./parse.js";

it("asserts nothing throws", async () => {
  // biome-ignore lint/plugin/no-not-to-throw: fixture, a function
  expect(() => parse("{}")).not.toThrow();
  // biome-ignore lint/plugin/no-not-to-throw: fixture, the alias
  expect(() => parse("{}")).not.toThrowError();
  // biome-ignore lint/plugin/no-not-to-throw: fixture, a promise
  await expect(Promise.resolve()).resolves.not.toThrow();
});

it("asserts what the call does and what it throws", () => {
  expect(parse("{}")).toEqual({});
  expect(() => parse("{")).toThrow(SyntaxError);
  expect(() => parse("{")).toThrowError("Unexpected end");
});
