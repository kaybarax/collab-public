import { describe, test, expect } from "bun:test";
import {
  TOGGLE_SHORTCUTS,
  TOGGLE_SHORTCUT_KEYS,
  normalizeShortcutKey,
  resolveToggleShortcut,
  type ShortcutEntry,
} from "./shortcut-defs";

// -- Helpers to build fake Electron.Input objects --

function makeInput(overrides: Partial<Electron.Input> = {}): Electron.Input {
  return {
    type: "keyDown",
    key: "",
    code: "",
    meta: false,
    control: false,
    shift: false,
    alt: false,
    isAutoRepeat: false,
    ...overrides,
  };
}

// -- TOGGLE_SHORTCUTS structure --

describe("TOGGLE_SHORTCUTS", () => {
  test("defines all expected shortcut codes", () => {
    const codes = Object.keys(TOGGLE_SHORTCUTS).sort();
    expect(codes).toEqual([
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "Backslash",
      "Comma",
      "KeyB",
      "KeyK",
      "KeyN",
      "KeyO",
      "KeyW",
    ]);
  });

  test("KeyB has two entries (toggle-agent, sidebar-files)", () => {
    const entries = TOGGLE_SHORTCUTS.KeyB;
    expect(entries).toHaveLength(2);
    expect(entries[0]!.action).toBe("toggle-agent");
    expect(entries[1]!.action).toBe("sidebar-files");
  });

  test("every entry has a modifier function and action string", () => {
    for (const [code, entries] of Object.entries(TOGGLE_SHORTCUTS)) {
      for (const entry of entries) {
        expect(
          typeof entry.modifier,
          `"${code}" entry modifier must be a function`,
        ).toBe("function");
        expect(
          typeof entry.action,
          `"${code}" entry action must be a string`,
        ).toBe("string");
        expect(entry.action.length).toBeGreaterThan(0);
      }
    }
  });
});

// -- TOGGLE_SHORTCUT_KEYS references --

describe("TOGGLE_SHORTCUT_KEYS", () => {
  test("Comma shortcut is reachable via ',' key", () => {
    expect(TOGGLE_SHORTCUT_KEYS[","]).toBe(TOGGLE_SHORTCUTS.Comma);
  });

  test("lowercase letter keys reference the correct code entries", () => {
    expect(TOGGLE_SHORTCUT_KEYS["o"]).toBe(TOGGLE_SHORTCUTS.KeyO);
    expect(TOGGLE_SHORTCUT_KEYS["k"]).toBe(TOGGLE_SHORTCUTS.KeyK);
    expect(TOGGLE_SHORTCUT_KEYS["b"]).toBe(TOGGLE_SHORTCUTS.KeyB);
    expect(TOGGLE_SHORTCUT_KEYS["n"]).toBe(TOGGLE_SHORTCUTS.KeyN);
    expect(TOGGLE_SHORTCUT_KEYS["w"]).toBe(TOGGLE_SHORTCUTS.KeyW);
  });
});

// -- normalizeShortcutKey --

describe("normalizeShortcutKey", () => {
  test("lowercases single characters", () => {
    expect(normalizeShortcutKey("B")).toBe("b");
    expect(normalizeShortcutKey("O")).toBe("o");
    expect(normalizeShortcutKey(",")).toBe(",");
  });

  test("passes through multi-character keys unchanged", () => {
    expect(normalizeShortcutKey("ArrowUp")).toBe("ArrowUp");
    expect(normalizeShortcutKey("Escape")).toBe("Escape");
    expect(normalizeShortcutKey("F2")).toBe("F2");
  });

  test("returns null for undefined/empty", () => {
    expect(normalizeShortcutKey(undefined)).toBeNull();
    expect(normalizeShortcutKey("")).toBeNull();
  });
});

// -- resolveToggleShortcut --

describe("resolveToggleShortcut - code-based lookup", () => {
  test("Cmd+K => focus-file-search", () => {
    const input = makeInput({ code: "KeyK", key: "k", meta: true });
    const result = resolveToggleShortcut(input);
    expect(result?.action).toBe("focus-file-search");
  });

  test("Ctrl+N => new-tile", () => {
    const input = makeInput({ code: "KeyN", key: "n", control: true });
    const result = resolveToggleShortcut(input);
    expect(result?.action).toBe("new-tile");
  });

  test("Shift+Cmd+O => add-workspace", () => {
    const input = makeInput({
      code: "KeyO",
      key: "O",
      shift: true,
      meta: true,
    });
    const result = resolveToggleShortcut(input);
    expect(result?.action).toBe("add-workspace");
  });

  test("Alt+ArrowRight => focus-tile-right", () => {
    const input = makeInput({
      code: "ArrowRight",
      key: "ArrowRight",
      alt: true,
    });
    const result = resolveToggleShortcut(input);
    expect(result?.action).toBe("focus-tile-right");
  });
});

describe("resolveToggleShortcut - key-based fallback", () => {
  test("Cmd+',' via key-based lookup (US layout)", () => {
    // On US keyboards, ',' has code "Comma" which is also in TOGGLE_SHORTCUTS,
    // but on other layouts the code may differ — the key-based fallback catches it.
    const input = makeInput({
      code: "IntlBackslash",
      key: ",",
      meta: true,
    });
    const result = resolveToggleShortcut(input);
    expect(result?.action).toBe("toggle-settings");
  });

  test("Cmd+b via key fallback when code is not KeyB", () => {
    const input = makeInput({
      code: "SomeOtherCode",
      key: "b",
      meta: true,
    });
    const result = resolveToggleShortcut(input);
    expect(result?.action).toBe("sidebar-files");
  });
});

describe("resolveToggleShortcut - modifier filtering", () => {
  test("Cmd+B returns sidebar-files (not toggle-agent)", () => {
    const input = makeInput({ code: "KeyB", key: "b", meta: true });
    const result = resolveToggleShortcut(input);
    expect(result?.action).toBe("sidebar-files");
  });

  test("Alt+Cmd+B returns toggle-agent", () => {
    const input = makeInput({
      code: "KeyB",
      key: "b",
      alt: true,
      meta: true,
    });
    const result = resolveToggleShortcut(input);
    expect(result?.action).toBe("toggle-agent");
  });

  test("Bare B without modifiers returns nothing", () => {
    const input = makeInput({ code: "KeyB", key: "b" });
    const result = resolveToggleShortcut(input);
    expect(result).toBeUndefined();
  });

  test("Ctrl+W but not Cmd+W matches on Windows", () => {
    const input = makeInput({
      code: "KeyW",
      key: "w",
      control: true,
      meta: false,
    });
    const result = resolveToggleShortcut(input);
    expect(result?.action).toBe("close-tile");
  });
});

describe("resolveToggleShortcut - unregistered keys", () => {
  test("returns undefined for unregistered code", () => {
    const input = makeInput({
      code: "KeyZ",
      key: "z",
      meta: true,
    });
    expect(resolveToggleShortcut(input)).toBeUndefined();
  });

  test("returns undefined for unknown single-char key", () => {
    const input = makeInput({
      code: "UnknownCode",
      key: "x",
      meta: true,
    });
    expect(resolveToggleShortcut(input)).toBeUndefined();
  });
});

describe("resolveToggleShortcut - ignores auto-repeat", () => {
  // The shortcut listener checks input.type === "keyDown" before calling
  // resolveToggleShortcut, so auto-repeat isn't filtered at this level.
  // We test that resolveToggleShortcut doesn't care about isAutoRepeat
  // (the caller is responsible for that guard).
  test("auto-repeat does not affect resolution", () => {
    const input = makeInput({
      code: "KeyK",
      key: "k",
      meta: true,
      isAutoRepeat: true,
    });
    const result = resolveToggleShortcut(input);
    expect(result?.action).toBe("focus-file-search");
  });
});
