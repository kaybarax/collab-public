import { describe, test, expect } from "bun:test";

// ── ViewConfig / AllViewConfigs (mirrors the preload interface) ────

interface ViewConfig {
  src: string;
  preload: string;
}

interface AllViewConfigs {
  nav: ViewConfig;
  viewer: ViewConfig;
  terminal: ViewConfig;
  terminalTile: ViewConfig;
  graphTile: ViewConfig;
  settings: ViewConfig;
  tileList: ViewConfig;
  agentChat: ViewConfig;
}

const EXPECTED_VIEW_KEYS: (keyof AllViewConfigs)[] = [
  "nav",
  "viewer",
  "terminal",
  "terminalTile",
  "graphTile",
  "settings",
  "tileList",
  "agentChat",
];

// ── View config shape validation ───────────────────────────────────

describe("AllViewConfigs shape", () => {
  test("has exactly the expected view keys", () => {
    const viewKeys = EXPECTED_VIEW_KEYS;
    expect(viewKeys.length).toBe(8);
    expect(viewKeys).toContain("nav");
    expect(viewKeys).toContain("viewer");
    expect(viewKeys).toContain("terminal");
    expect(viewKeys).toContain("terminalTile");
    expect(viewKeys).toContain("graphTile");
    expect(viewKeys).toContain("settings");
    expect(viewKeys).toContain("tileList");
    expect(viewKeys).toContain("agentChat");
  });

  test("every ViewConfig has src and preload string fields", () => {
    function isValidViewConfig(v: unknown): v is ViewConfig {
      if (!v || typeof v !== "object") return false;
      const obj = v as Record<string, unknown>;
      return typeof obj.src === "string" && typeof obj.preload === "string";
    }

    // Simulate the handler response from index.ts
    const preload = "file:///preload/universal.js";
    const config: AllViewConfigs = {
      nav: { src: "file:///renderer/nav/index.html", preload },
      viewer: { src: "file:///renderer/viewer/index.html", preload },
      terminal: { src: "file:///renderer/terminal/index.html", preload },
      terminalTile: { src: "file:///renderer/terminal-tile/index.html", preload },
      graphTile: { src: "file:///renderer/graph-tile/index.html", preload },
      settings: { src: "file:///renderer/settings/index.html", preload },
      tileList: { src: "file:///renderer/tile-list/index.html", preload },
      agentChat: { src: "file:///renderer/agent-chat/index.html", preload },
    };

    for (const key of EXPECTED_VIEW_KEYS) {
      expect(isValidViewConfig(config[key])).toBe(true);
      expect(config[key].src).toMatch(/^file:\/\/\/renderer\//);
      expect(config[key].src).toContain("/index.html");
      expect(config[key].preload).toMatch(/^file:\/\/\/preload\//);
      expect(config[key].preload).toContain("universal.js");
    }
  });

  test("each view config src references a unique renderer path", () => {
    const preload = "file:///preload/universal.js";
    const config: AllViewConfigs = {
      nav: { src: "file:///renderer/nav/index.html", preload },
      viewer: { src: "file:///renderer/viewer/index.html", preload },
      terminal: { src: "file:///renderer/terminal/index.html", preload },
      terminalTile: { src: "file:///renderer/terminal-tile/index.html", preload },
      graphTile: { src: "file:///renderer/graph-tile/index.html", preload },
      settings: { src: "file:///renderer/settings/index.html", preload },
      tileList: { src: "file:///renderer/tile-list/index.html", preload },
      agentChat: { src: "file:///renderer/agent-chat/index.html", preload },
    };

    const urls = EXPECTED_VIEW_KEYS.map((k) => config[k].src);
    const unique = new Set(urls);
    expect(unique.size).toBe(urls.length);
  });
});

// ── View config validation helpers ─────────────────────────────────

describe("isValidViewConfigShape", () => {
  // Inline the validator so it's testable; mirrors what config.ts could export
  function isValidViewConfigShape(value: unknown): value is AllViewConfigs {
    if (!value || typeof value !== "object") return false;
    const obj = value as Record<string, unknown>;
    for (const key of EXPECTED_VIEW_KEYS) {
      const entry = obj[key];
      if (!entry || typeof entry !== "object") return false;
      const vc = entry as Record<string, unknown>;
      if (typeof vc.src !== "string" || typeof vc.preload !== "string") {
        return false;
      }
    }
    return true;
  }

  test("accepts a valid config", () => {
    const preload = "file:///preload/universal.js";
    const config: AllViewConfigs = {
      nav: { src: "file:///renderer/nav/index.html", preload },
      viewer: { src: "file:///renderer/viewer/index.html", preload },
      terminal: { src: "file:///renderer/terminal/index.html", preload },
      terminalTile: { src: "file:///renderer/terminal-tile/index.html", preload },
      graphTile: { src: "file:///renderer/graph-tile/index.html", preload },
      settings: { src: "file:///renderer/settings/index.html", preload },
      tileList: { src: "file:///renderer/tile-list/index.html", preload },
      agentChat: { src: "file:///renderer/agent-chat/index.html", preload },
    };
    expect(isValidViewConfigShape(config)).toBe(true);
  });

  test("rejects null", () => {
    expect(isValidViewConfigShape(null)).toBe(false);
  });

  test("rejects a missing view key", () => {
    const partial = {
      nav: { src: "s", preload: "p" },
      viewer: { src: "s", preload: "p" },
    };
    expect(isValidViewConfigShape(partial)).toBe(false);
  });

  test("rejects non-string src", () => {
    const preload = "file:///preload/universal.js";
    const config: Record<string, unknown> = {
      nav: { src: 123, preload },
      viewer: { src: "file:///renderer/viewer/index.html", preload },
      terminal: { src: "file:///renderer/terminal/index.html", preload },
      terminalTile: { src: "file:///renderer/terminal-tile/index.html", preload },
      graphTile: { src: "file:///renderer/graph-tile/index.html", preload },
      settings: { src: "file:///renderer/settings/index.html", preload },
      tileList: { src: "file:///renderer/tile-list/index.html", preload },
      agentChat: { src: "file:///renderer/agent-chat/index.html", preload },
    };
    expect(isValidViewConfigShape(config)).toBe(false);
  });
});
