// The cases for biome/no-self-advancing-clock.grit. Each line under a suppression naming
// `lint/plugin/no-self-advancing-clock` is one the rule must flag, and every other line must stay
// unflagged: test/js/rules.test.js runs the rule alone over this file and asserts exactly that.
const shouldAdvanceTime = true;

export const clocks = [
  // biome-ignore lint/plugin/no-self-advancing-clock: fixture, written out
  { shouldAdvanceTime: true },
  // biome-ignore lint/plugin/no-self-advancing-clock: fixture, shorthand
  { shouldAdvanceTime },
  { now: 0 },
  { toFake: ["Date"] },
];
