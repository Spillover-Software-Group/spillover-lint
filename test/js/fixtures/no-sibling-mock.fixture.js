// The cases for biome/no-sibling-mock.grit. Each line under a suppression naming
// `lint/plugin/no-sibling-mock` is one the rule must flag, and every other line must stay
// unflagged: test/js/rules.test.js runs the rule alone over this file and asserts exactly that.
// biome-ignore lint/plugin/no-sibling-mock: fixture, a sibling file
vi.mock("./api.js");
// biome-ignore lint/plugin/no-sibling-mock: fixture, up a folder, with a factory
vi.mock("../hooks/useAuth", () => ({ useAuth: vi.fn() }));
// biome-ignore lint/plugin/no-sibling-mock: fixture, the source alias
vi.mock("@/lib/session");
// biome-ignore lint/plugin/no-sibling-mock: fixture, the short test alias
vi.mock("@t/support/fakes");
// biome-ignore lint/plugin/no-sibling-mock: fixture, the test alias
vi.mock("@tests/support/fakes");
// biome-ignore lint/plugin/no-sibling-mock: fixture, a path from the root
vi.mock("src/config");
// biome-ignore lint/plugin/no-sibling-mock: fixture, a path from the server root
vi.mock("/src/config");
// biome-ignore lint/plugin/no-sibling-mock: fixture, a Node subpath import
vi.mock("#src/models/order");
// biome-ignore lint/plugin/no-sibling-mock: fixture, an import expression
vi.mock(import("./api.js"));
// biome-ignore lint/plugin/no-sibling-mock: fixture, a late mock
vi.doMock("@/config", () => ({ host: "x" }));

// A package is a boundary.
vi.mock("react-router-dom");
vi.mock("@apollo/client");
vi.mock("@stripe/stripe-js", () => ({ loadStripe: vi.fn() }));
vi.mock(import("axios"));
vi.doMock("react-device-detect", () => ({ isMobile: true }));
