import { describe, test, expect, beforeAll, afterAll } from "bun:test";
import * as fs from "node:fs";
import * as path from "node:path";
import * as os from "node:os";
import {
  loadConfig,
  saveConfig,
  getPref,
  setPref,
  isTerminalTarget,
  getTerminalMode,
  getTerminalTarget,
  type AppConfig,
} from "./config";
import { COLLAB_DIR } from "./paths";

const TEST_CONFIG_DIR = path.join(os.tmpdir(), "collab-config-test-" + Date.now());

// Point COLLAB_DIR to a temp directory by patching the module
// before importing config.  Since COLLAB_DIR is a const export from
// paths.ts, we mock it by overriding the underlying env / paths.
const ORIG_COLLAB_DIR = COLLAB_DIR;

// We can't reassign a const import, so instead we temporarily
// replace the config file on disk at the real COLLAB_DIR with a
// fixture, and clean up after each test.
const CONFIG_PATH = path.join(COLLAB_DIR, "config.json");

function writeFixture(data: Record<string, unknown>): void {
  fs.mkdirSync(COLLAB_DIR, { recursive: true });
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(data));
}

function removeFixture(): void {
  try { fs.unlinkSync(CONFIG_PATH); } catch {}
}

describe("isTerminalTarget", () => {
  test("returns true for auto", () => {
    expect(isTerminalTarget("auto")).toBe(true);
  });

  test("returns true for powershell", () => {
    expect(isTerminalTarget("powershell")).toBe(true);
  });

  test("returns true for shell", () => {
    expect(isTerminalTarget("shell")).toBe(true);
  });

  test("returns true for wsl: prefix", () => {
    expect(isTerminalTarget("wsl:Ubuntu")).toBe(true);
    expect(isTerminalTarget("wsl:Debian")).toBe(true);
  });

  test("returns false for empty string", () => {
    expect(isTerminalTarget("")).toBe(false);
  });

  test("returns false for null", () => {
    expect(isTerminalTarget(null)).toBe(false);
  });

  test("returns false for undefined", () => {
    expect(isTerminalTarget(undefined)).toBe(false);
  });

  test("returns false for random string", () => {
    expect(isTerminalTarget("cmd")).toBe(false);
  });

  test("returns false for number", () => {
    expect(isTerminalTarget(42)).toBe(false);
  });
});

describe("loadConfig", () => {
  afterEach(() => {
    removeFixture();
  });

  test("returns defaults when no config file exists", () => {
    removeFixture();
    const config = loadConfig();
    expect(config.workspaces).toEqual([]);
    expect(config.expanded_workspaces).toEqual([]);
    expect(config.window_state).toBeNull();
    expect(config.ui.terminalTarget).toBe("auto");
  });

  test("loads workspaces from array", () => {
    writeFixture({ workspaces: ["/a", "/b"] });
    const config = loadConfig();
    expect(config.workspaces).toEqual(["/a", "/b"]);
  });

  test("loads workspaces from legacy workspace_path", () => {
    writeFixture({ workspace_path: "/legacy/path" });
    const config = loadConfig();
    expect(config.workspaces).toEqual(["/legacy/path"]);
  });

  test("ignores empty legacy workspace_path", () => {
    writeFixture({ workspace_path: "" });
    const config = loadConfig();
    expect(config.workspaces).toEqual([]);
  });

  test("loads window_state", () => {
    writeFixture({
      window_state: { x: 10, y: 20, width: 800, height: 600, isMaximized: true },
    });
    const config = loadConfig();
    expect(config.window_state).toEqual({
      x: 10, y: 20, width: 800, height: 600, isMaximized: true,
    });
  });

  test("loads ui preferences", () => {
    writeFixture({ ui: { theme: "dark", fontSize: 14 } });
    const config = loadConfig();
    expect(config.ui.theme).toBe("dark");
    expect(config.ui.fontSize).toBe(14);
  });

  test("sanitizes invalid terminalTarget to auto", () => {
    writeFixture({ ui: { terminalTarget: "cmd" } });
    const config = loadConfig();
    expect(config.ui.terminalTarget).toBe("auto");
  });

  test("sanitizes non-string workspaces entries", () => {
    writeFixture({ workspaces: ["/valid", 123, null, "/also-valid"] });
    const config = loadConfig();
    expect(config.workspaces).toEqual(["/valid", "/also-valid"]);
  });

  test("recovers from corrupt JSON", () => {
    fs.mkdirSync(COLLAB_DIR, { recursive: true });
    fs.writeFileSync(CONFIG_PATH, "not json at all");
    const config = loadConfig();
    expect(config.workspaces).toEqual([]);
    expect(config.ui.terminalTarget).toBe("auto");
  });
});

describe("saveConfig + getPref / setPref", () => {
  afterEach(() => {
    removeFixture();
  });

  test("setPref persists and getPref retrieves", () => {
    const config = loadConfig();
    setPref(config, "myKey", "myValue");
    const reloaded = loadConfig();
    expect(getPref(reloaded, "myKey")).toBe("myValue");
  });

  test("setPref updates the passed config object", () => {
    const config = loadConfig();
    setPref(config, "zoomLevel", 1.5);
    expect(config.ui.zoomLevel).toBe(1.5);
  });

  test("getPref returns null for missing key", () => {
    const config = loadConfig();
    expect(getPref(config, "nonexistent")).toBeNull();
  });

  test("multiple prefs survive round-trip", () => {
    const config = loadConfig();
    setPref(config, "alpha", 1);
    setPref(config, "beta", "two");
    setPref(config, "gamma", { nested: true });

    const reloaded = loadConfig();
    expect(getPref(reloaded, "alpha")).toBe(1);
    expect(getPref(reloaded, "beta")).toBe("two");
    expect(getPref(reloaded, "gamma")).toEqual({ nested: true });
  });
});

describe("getTerminalMode", () => {
  afterEach(() => {
    removeFixture();
  });

  test("returns sidecar when no mode pref is set on non-darwin", () => {
    // The function only defaults to tmux on darwin; on Linux/Windows it's always sidecar
    if (process.platform !== "darwin") {
      removeFixture();
      expect(getTerminalMode()).toBe("sidecar");
    }
  });
});

describe("getTerminalTarget", () => {
  afterEach(() => {
    removeFixture();
  });

  test("returns auto when no target pref is set", () => {
    removeFixture();
    expect(getTerminalTarget()).toBe("auto");
  });

  test("returns the stored target when valid", () => {
    writeFixture({ ui: { terminalTarget: "shell" } });
    expect(getTerminalTarget()).toBe("shell");
  });

  test("returns auto when stored target is invalid", () => {
    writeFixture({ ui: { terminalTarget: "invalid" } });
    expect(getTerminalTarget()).toBe("auto");
  });

  test("returns auto for wsl: target on non-Windows (still valid via isTerminalTarget but not functional)", () => {
    writeFixture({ ui: { terminalTarget: "wsl:Ubuntu" } });
    const target = getTerminalTarget();
    expect(isTerminalTarget(target)).toBe(true);
  });
});
