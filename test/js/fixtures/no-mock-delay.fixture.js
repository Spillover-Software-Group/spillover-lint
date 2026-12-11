// The cases for biome/no-mock-delay.grit. Each line under a suppression naming
// `lint/plugin/no-mock-delay` is one the rule must flag, and every other line must stay
// unflagged: test/js/rules.test.js runs the rule alone over this file and asserts exactly that.
import { MockLink } from "@apollo/client/testing";

const PAUSE = 50;

export const timedMocks = [
  // biome-ignore lint/plugin/no-mock-delay: fixture, a number
  { delay: 50 },
  // biome-ignore lint/plugin/no-mock-delay: fixture, a product
  { delay: 60 * 1000 },
  // biome-ignore lint/plugin/no-mock-delay: fixture, a name
  { delay: PAUSE },
  // biome-ignore lint/plugin/no-mock-delay: fixture, no time at all outside MockLink's defaults
  { delay: 0 },
];

export function passedOn(delay) {
  // biome-ignore lint/plugin/no-mock-delay: fixture, passed on
  return { delay };
}

// user-event with no pause between keys.
export const noPause = { delay: null };

// An answer that never comes: Apollo's MockLink schedules no timer for it.
export const neverAnswers = { delay: Number.POSITIVE_INFINITY };

// MockLink's own default is a random 20 to 50 ms; 0 is what turns it off.
export const sameTurn = new MockLink([], { defaultOptions: { delay: 0 } });
