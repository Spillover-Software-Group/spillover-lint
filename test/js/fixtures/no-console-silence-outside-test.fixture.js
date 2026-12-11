// The cases for biome/no-console-silence-outside-test.grit. Each line under a suppression naming
// `lint/plugin/no-console-silence-outside-test` is one the rule must flag, and every other line must stay
// unflagged: test/js/rules.test.js runs the rule alone over this file and asserts exactly that.
// biome-ignore lint/plugin/no-console-silence-outside-test: fixture, at the top level
vi.spyOn(console, "warn").mockImplementation(() => {});

beforeEach(() => {
  // biome-ignore lint/plugin/no-console-silence-outside-test: fixture, in a hook
  vi.spyOn(console, "error").mockImplementation(() => {});
});

beforeAll(() => {
  // biome-ignore lint/plugin/no-console-silence-outside-test: fixture, a return value
  vi.spyOn(globalThis.console, "log").mockReturnValue(undefined);
});

describe("a group", () => {
  // biome-ignore lint/plugin/no-console-silence-outside-test: fixture, in a describe body
  vi.spyOn(console, "info").mockImplementationOnce(() => {});

  it("asserts the message it silences", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(spy).toHaveBeenCalledWith("Failed");
  });

  test.each([1, 2])("asserts the message for %i", () => {
    vi.spyOn(window.console, "warn").mockImplementation(() => {});
  });
});

// A shared policy that installs its hook from a helper: the hook still covers every test.
function installConsolePolicy() {
  afterEach(() => {
    // biome-ignore lint/plugin/no-console-silence-outside-test: fixture, in a hook inside a helper
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
}

// biome-ignore lint/plugin/no-console-silence-outside-test: fixture, kept in a variable at the top level
const silenced = vi.spyOn(console, "debug").mockImplementation(() => {});

// A spy that lets the output through.
beforeEach(() => {
  vi.spyOn(console, "error");
});

// Helpers a test calls, to silence a message it then asserts.
function silenceErrors() {
  return vi.spyOn(console, "error").mockImplementation(() => {});
}
const silenceWarnings = () =>
  vi.spyOn(console, "warn").mockImplementation(() => {});
