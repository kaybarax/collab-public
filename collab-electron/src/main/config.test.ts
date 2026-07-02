import { describe, test, expect } from "bun:test";
import {
  isTerminalTarget,
  getViewConfigKeys,
  validateAllViewConfigs,
  type AllViewConfigs,
} from "./config";

describe("isTerminalTarget", () => {
  test("accepts 'auto'", () => {
    expect(isTerminalTarget("auto")).toBe(true);
  });

  test("accepts 'powershell'", () => {
    expect(isTerminalTarget("powershell")).toBe(true);
  });

  test("accepts 'shell'", () => {
    expect(isTerminalTarget("shell")).toBe(true);
  });

  test("accepts wsl: prefix", () => {
    expect(isTerminalTarget("wsl:Ubuntu")).toBe(true);
    expect(isTerminalTarget("wsl:Debian")).toBe(true);
  });

  test("rejects unknown strings", () => {
    expect(isTerminalTarget("bash")).toBe(false);
    expect(isTerminalTarget("zsh")).toBe(false);
    expect(isTerminalTarget("")).toBe(false);
  });

  test("rejects non-string values", () => {
    expect(isTerminalTarget(null)).toBe(false);
    expect(isTerminalTarget(undefined)).toBe(false);
    expect(isTerminalTarget(42)).toBe(false);
    expect(isTerminalTarget({})).toBe(false);
  });
});

describe("getViewConfigKeys", () => {
  test("returns all eight view panel keys", () => {
    const keys = getViewConfigKeys();
    expect(keys).toHaveLength(8);
    expect(keys).toContain("nav");
    expect(keys).toContain("viewer");
    expect(keys).toContain("terminal");
    expect(keys).toContain("terminalTile");
    expect(keys).toContain("graphTile");
    expect(keys).toContain("settings");
    expect(keys).toContain("tileList");
    expect(keys).toContain("agentChat");
  });

  test("returns a fresh copy each call", () => {
    const a = getViewConfigKeys();
    const b = getViewConfigKeys();
    expect(a).toEqual(b);
    a.push("extra" as any);
    expect(getViewConfigKeys()).toHaveLength(8);
  });
});

describe("validateAllViewConfigs", () => {
  const validConfig: AllViewConfigs = {
    nav: { src: "http://localhost:5173/nav/index.html", preload: "http://localhost:5173/preload/universal.js" },
    viewer: { src: "http://localhost:5173/viewer/index.html", preload: "http://localhost:5173/preload/universal.js" },
    terminal: { src: "http://localhost:5173/terminal/index.html", preload: "http://localhost:5173/preload/universal.js" },
    terminalTile: { src: "http://localhost:5173/terminal-tile/index.html", preload: "http://localhost:5173/preload/universal.js" },
    graphTile: { src: "http://localhost:5173/graph-tile/index.html", preload: "http://localhost:5173/preload/universal.js" },
    settings: { src: "http://localhost:5173/settings/index.html", preload: "http://localhost:5173/preload/universal.js" },
    tileList: { src: "http://localhost:5173/tile-list/index.html", preload: "http://localhost:5173/preload/universal.js" },
    agentChat: { src: "http://localhost:5173/agent-chat/index.html", preload: "http://localhost:5173/preload/universal.js" },
  };

  test("accepts a valid config", () => {
    expect(() => validateAllViewConfigs(validConfig)).not.toThrow();
  });

  test("throws for null", () => {
    expect(() => validateAllViewConfigs(null)).toThrow(
      "View config must be a non-null object",
    );
  });

  test("throws for non-object values", () => {
    expect(() => validateAllViewConfigs("string")).toThrow(
      "View config must be a non-null object",
    );
    expect(() => validateAllViewConfigs(42)).toThrow(
      "View config must be a non-null object",
    );
  });

  test("throws for missing key", () => {
    const { agentChat: _, ...partial } = validConfig;
    expect(() => validateAllViewConfigs(partial)).toThrow(
      'View config missing or invalid key: "agentChat"',
    );
  });

  test("throws for entry with non-string src", () => {
    const bad = {
      ...validConfig,
      nav: { src: 123, preload: "preload.js" },
    };
    expect(() => validateAllViewConfigs(bad)).toThrow(
      'View config "nav" must have string "src" and "preload"',
    );
  });

  test("throws for entry with missing src", () => {
    const bad = {
      ...validConfig,
      viewer: { preload: "preload.js" },
    };
    expect(() => validateAllViewConfigs(bad)).toThrow(
      'View config "viewer" must have string "src" and "preload"',
    );
  });

  test("throws for entry that is not an object", () => {
    const bad = {
      ...validConfig,
      settings: "not-an-object",
    };
    expect(() => validateAllViewConfigs(bad)).toThrow(
      'View config missing or invalid key: "settings"',
    );
  });
});
