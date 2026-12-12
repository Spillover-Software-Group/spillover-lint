// The cases for biome/no-bare-fake-timers.grit. Each line under a suppression naming
// `lint/plugin/no-bare-fake-timers` is one the rule must flag, and every other line must stay
// unflagged: test/js/rules.test.js runs the rule alone over this file and asserts exactly that.
beforeEach(() => {
  // biome-ignore lint/plugin/no-bare-fake-timers: fixture, no options
  vi.useFakeTimers();
});

it("names what it fakes", () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-01-01T00:00:00Z") });
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  vi.useRealTimers();
});
