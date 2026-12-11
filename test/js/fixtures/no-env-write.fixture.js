// The cases for biome/no-env-write.grit. Each line under a suppression naming
// `lint/plugin/no-env-write` is one the rule must flag, and every other line must stay
// unflagged: test/js/rules.test.js runs the rule alone over this file and asserts exactly that.
// biome-ignore lint/plugin/no-env-write: fixture, at the top level
process.env.TZ = "UTC";

beforeEach(() => {
  // biome-ignore lint/plugin/no-env-write: fixture, a variable
  process.env.API_URL = "http://localhost";
  // biome-ignore lint/plugin/no-env-write: fixture, a computed name
  process.env["FEATURE_FLAG"] = "on";
  // biome-ignore lint/plugin/no-env-write: fixture, a default
  process.env.NODE_ENV ??= "test";
  // biome-ignore lint/plugin/no-env-write: fixture, the whole object
  process.env = { ...saved };
  // biome-ignore lint/plugin/no-env-write: fixture, a delete
  delete process.env.API_URL;
  // biome-ignore lint/plugin/no-env-write: fixture, a computed delete
  delete process.env[name];
  // biome-ignore lint/plugin/no-env-write: fixture, a merge
  Object.assign(process.env, { API_URL: "x" });
});

it("reads the environment", () => {
  vi.stubEnv("API_URL", "http://localhost");
  expect(process.env.API_URL).toBe("http://localhost");
  const env = { ...process.env, API_URL: "x" };
  env.API_URL = "y";
  delete env.API_URL;
});
