// The cases for biome/no-sleep.grit. Each line under a suppression naming
// `lint/plugin/no-sleep` is one the rule must flag, and every other line must stay
// unflagged: test/js/rules.test.js runs the rule alone over this file and asserts exactly that.
import { setTimeout as pause } from "node:timers/promises";
import { act } from "@testing-library/react";

const NO_TIME = 0;

it("sleeps", async () => {
  // biome-ignore lint/plugin/no-sleep: fixture, a promise around a timer
  await new Promise((resolve) => setTimeout(resolve, 50));
  // biome-ignore lint/plugin/no-sleep: fixture, a flush through act
  await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
  // biome-ignore lint/plugin/no-sleep: fixture, a timer that passes the value it resolves with
  await new Promise((resolve) => setTimeout(resolve, 50, "done"));
  // biome-ignore lint/plugin/no-sleep: fixture, a delay by name, even one that holds 0
  await new Promise((resolve) => setTimeout(resolve, NO_TIME));
  // biome-ignore lint/plugin/no-sleep: fixture, a block body
  await new Promise((resolve) => {
    setTimeout(resolve, 10);
  });
  // biome-ignore lint/plugin/no-sleep: fixture, the Node promise timer
  await setTimeout(10);
  // biome-ignore lint/plugin/no-sleep: fixture, a sleep helper
  await sleep(100);
  // biome-ignore lint/plugin/no-sleep: fixture, a wait helper
  await wait(0);
  // biome-ignore lint/plugin/no-sleep: fixture, a delay helper
  await delay(10);
  // A renamed import is not followed: the rule knows the three names only.
  await pause(10);
});

// biome-ignore lint/plugin/no-sleep: fixture, a helper that sleeps
const nap = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

it("waits for what happens", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout"] });
  // A timer the test hands to the code, and one it advances.
  scheduleRetry(setTimeout);
  setTimeout(onDone, 100);
  vi.advanceTimersByTime(100);
  // A wait's result is used, so it is not a sleep of its own.
  const answer = await wait(request);
  expect(answer).toBe(1);
  // A deadline on an event: the timer is cleared when the event comes.
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("never listened")), 5000);
    server.once("listening", () => {
      clearTimeout(timer);
      resolve();
    });
  });
  // A flush that schedules no timer.
  await new Promise((resolve) => setImmediate(resolve));
  // A turn of the event loop, which waits for no time: the literal 0, or no delay at all.
  await new Promise((resolve) => setTimeout(resolve, 0));
  await new Promise((resolve) => setTimeout(resolve));
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
});
