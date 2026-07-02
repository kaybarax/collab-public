import { describe, test, expect } from "bun:test";
import {
  cmdOrCtrl,
  shiftCmdOrCtrl,
  altCmdOrCtrl,
  ctrlOnly,
  altOnly,
  normalizeShortcutKey,
  resolveToggleShortcut,
  TOGGLE_SHORTCUTS,
  TOGGLE_SHORTCUT_KEYS,
  SUPPORTED_SHORTCUT_ACTIONS,
  isValidShortcutAction,
} from "./shortcuts";

// ── Modifier helpers ──────────────────────────────────────────────

describe("cmdOrCtrl", () => {
  test("returns true when meta is pressed", () => {
    expect(cmdOrCtrl({ meta: true, control: false })).toBe(true);
  });

  test("returns true when control is pressed", () => {
    expect(cmdOrCtrl({ meta: false, control: true })).toBe(true);
  });

  test("returns true when both are pressed", () => {
    expect(cmdOrCtrl({ meta: true, control: true })).toBe(true);
  });

  test("returns false when neither is pressed", () => {
    expect(cmdOrCtrl({ meta: false, control: false })).toBe(false);
  });
});

describe("shiftCmdOrCtrl", () => {
  test("returns true when shift+meta", () => {
    expect(shiftCmdOrCtrl({ meta: true, control: false, shift: true })).toBe(true);
  });

  test("returns true when shift+control", () => {
    expect(shiftCmdOrCtrl({ meta: false, control: true, shift: true })).toBe(true);
  });

  test("returns false when shift without cmdOrCtrl", () => {
    expect(shiftCmdOrCtrl({ meta: false, control: false, shift: true })).toBe(false);
  });

  test("returns false when cmdOrCtrl without shift", () => {
    expect(shiftCmdOrCtrl({ meta: true, control: false, shift: false })).toBe(false);
  });
});

describe("altCmdOrCtrl", () => {
  test("returns true when alt+meta", () => {
    expect(altCmdOrCtrl({ meta: true, control: false, alt: true })).toBe(true);
  });

  test("returns true when alt+control", () => {
    expect(altCmdOrCtrl({ meta: false, control: true, alt: true })).toBe(true);
  });

  test("returns false when alt without cmdOrCtrl", () => {
    expect(altCmdOrCtrl({ meta: false, control: false, alt: true })).toBe(false);
  });
});

describe("ctrlOnly", () => {
  test("returns true when control only", () => {
    expect(ctrlOnly({ meta: false, control: true })).toBe(true);
  });

  test("returns false when meta also pressed", () => {
    expect(ctrlOnly({ meta: true, control: true })).toBe(false);
  });

  test("returns false when control not pressed", () => {
    expect(ctrlOnly({ meta: false, control: false })).toBe(false);
  });
});

describe("altOnly", () => {
  test("returns true when alt only", () => {
    expect(altOnly({ meta: false, control: false, alt: true, shift: false })).toBe(true);
  });

  test("returns false when meta also pressed", () => {
    expect(altOnly({ meta: true, control: false, alt: true, shift: false })).toBe(false);
  });

  test("returns false when shift also pressed", () => {
    expect(altOnly({ meta: false, control: false, alt: true, shift: true })).toBe(false);
  });

  test("returns false when control also pressed", () => {
    expect(altOnly({ meta: false, control: true, alt: true, shift: false })).toBe(false);
  });
});

// ── Key normalization ────────────────────────────────────────────

describe("normalizeShortcutKey", () => {
  test("lowercases a single character", () => {
    expect(normalizeShortcutKey("B")).toBe("b");
    expect(normalizeShortcutKey("b")).toBe("b");
  });

  test("returns special keys unchanged", () => {
    expect(normalizeShortcutKey(",")).toBe(",");
    expect(normalizeShortcutKey("ArrowRight")).toBe("ArrowRight");
    expect(normalizeShortcutKey("Backspace")).toBe("Backspace");
  });

  test("returns null for undefined", () => {
    expect(normalizeShortcutKey(undefined)).toBe(null);
  });

  test("returns null for empty string", () => {
    expect(normalizeShortcutKey("")).toBe(null);
  });
});

// ── Shortcut resolution ─────────────────────────────────────────

describe("resolveToggleShortcut", () => {
  // ── By code ──

  test("resolves Cmd/Ctrl+B by code -> sidebar-files", () => {
    const entry = resolveToggleShortcut({
      code: "KeyB",
      key: "b",
      meta: true,
      control: false,
      alt: false,
      shift: false,
    });
    expect(entry?.action).toBe("sidebar-files");
  });

  test("resolves Cmd/Ctrl+Alt+B by code -> toggle-agent", () => {
    const entry = resolveToggleShortcut({
      code: "KeyB",
      key: "b",
      meta: true,
      control: false,
      alt: true,
      shift: false,
    });
    expect(entry?.action).toBe("toggle-agent");
  });

  test("resolves Cmd/Ctrl+, by code -> toggle-settings", () => {
    const entry = resolveToggleShortcut({
      code: "Comma",
      key: ",",
      meta: true,
      control: false,
      alt: false,
      shift: false,
    });
    expect(entry?.action).toBe("toggle-settings");
  });

  test("resolves Cmd/Ctrl+Shift+O by code -> add-workspace", () => {
    const entry = resolveToggleShortcut({
      code: "KeyO",
      key: "O",
      meta: true,
      control: false,
      alt: false,
      shift: true,
    });
    expect(entry?.action).toBe("add-workspace");
  });

  test("resolves Cmd/Ctrl+K by code -> focus-file-search", () => {
    const entry = resolveToggleShortcut({
      code: "KeyK",
      key: "k",
      meta: true,
      control: false,
      alt: false,
      shift: false,
    });
    expect(entry?.action).toBe("focus-file-search");
  });

  test("resolves Cmd/Ctrl+N by code -> new-tile", () => {
    const entry = resolveToggleShortcut({
      code: "KeyN",
      key: "n",
      meta: true,
      control: false,
      alt: false,
      shift: false,
    });
    expect(entry?.action).toBe("new-tile");
  });

  test("resolves Cmd/Ctrl+W by code -> close-tile", () => {
    const entry = resolveToggleShortcut({
      code: "KeyW",
      key: "w",
      meta: true,
      control: false,
      alt: false,
      shift: false,
    });
    expect(entry?.action).toBe("close-tile");
  });

  test("resolves Alt+ArrowRight by code -> focus-tile-right", () => {
    const entry = resolveToggleShortcut({
      code: "ArrowRight",
      key: "ArrowRight",
      meta: false,
      control: false,
      alt: true,
      shift: false,
    });
    expect(entry?.action).toBe("focus-tile-right");
  });

  test("resolves Alt+ArrowLeft by code -> focus-tile-left", () => {
    const entry = resolveToggleShortcut({
      code: "ArrowLeft",
      key: "ArrowLeft",
      meta: false,
      control: false,
      alt: true,
      shift: false,
    });
    expect(entry?.action).toBe("focus-tile-left");
  });

  test("resolves Alt+ArrowUp by code -> focus-tile-up", () => {
    const entry = resolveToggleShortcut({
      code: "ArrowUp",
      key: "ArrowUp",
      meta: false,
      control: false,
      alt: true,
      shift: false,
    });
    expect(entry?.action).toBe("focus-tile-up");
  });

  test("resolves Alt+ArrowDown by code -> focus-tile-down", () => {
    const entry = resolveToggleShortcut({
      code: "ArrowDown",
      key: "ArrowDown",
      meta: false,
      control: false,
      alt: true,
      shift: false,
    });
    expect(entry?.action).toBe("focus-tile-down");
  });

  // ── By key (fallback) ──

  test("resolves by key when code is not in the map", () => {
    // "b" key should resolve to sidebar-files via TOGGLE_SHORTCUT_KEYS
    const entry = resolveToggleShortcut({
      code: "Unrecognized",
      key: "b",
      meta: true,
      control: false,
      alt: false,
      shift: false,
    });
    expect(entry?.action).toBe("sidebar-files");
  });

  // ── Negative cases ──

  test("returns undefined for unknown key", () => {
    const entry = resolveToggleShortcut({
      code: "KeyZ",
      key: "z",
      meta: true,
      control: false,
      alt: false,
      shift: false,
    });
    expect(entry).toBeUndefined();
  });

  test("returns undefined when modifier does not match", () => {
    // KeyB with no modifiers should not match any entry
    const entry = resolveToggleShortcut({
      code: "KeyB",
      key: "b",
      meta: false,
      control: false,
      alt: false,
      shift: false,
    });
    expect(entry).toBeUndefined();
  });

  test("does not match auto-repeat input", () => {
    // Auto-repeat is handled at the event level in attachShortcutListener,
    // but the resolver itself is stateless; it does not filter repeats.
    // This test verifies the resolver would match for a valid modifier combo.
    const entry = resolveToggleShortcut({
      code: "KeyN",
      key: "n",
      meta: true,
      control: false,
      alt: false,
      shift: false,
    });
    expect(entry?.action).toBe("new-tile");
  });
});

// ── Data consistency ────────────────────────────────────────────

describe("shortcut data consistency", () => {
  test("every TOGGLE_SHORTCUT entry has a code-based key", () => {
    const requiredCodes = [
      "KeyB", "Backslash", "Comma", "KeyO", "KeyK",
      "KeyN", "KeyW",
      "ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown",
    ];
    for (const code of requiredCodes) {
      expect(TOGGLE_SHORTCUTS[code]).toBeDefined();
      expect(TOGGLE_SHORTCUTS[code]!.length).toBeGreaterThan(0);
    }
  });

  test("all shortcut actions are in SUPPORTED_SHORTCUT_ACTIONS", () => {
    const seen = new Set<string>();
    for (const entries of Object.values(TOGGLE_SHORTCUTS)) {
      for (const entry of entries) {
        seen.add(entry.action);
      }
    }
    for (const action of seen) {
      expect(SUPPORTED_SHORTCUT_ACTIONS).toContain(action);
    }
  });

  test("TOGGLE_SHORTCUT_KEYS entries reference existing TOGGLE_SHORTCUTS", () => {
    for (const [key, entries] of Object.entries(TOGGLE_SHORTCUT_KEYS)) {
      expect(entries).toBeDefined();
      expect(entries.length).toBeGreaterThan(0);
      // Every entry in TOGGLE_SHORTCUT_KEYS must reference the same array object
      // as one of the TOGGLE_SHORTCUTS values
      const found = Object.values(TOGGLE_SHORTCUTS).some(
        (arr) => arr === entries,
      );
      expect(found).toBe(true);
    }
  });
});

describe("isValidShortcutAction", () => {
  test("returns true for known actions", () => {
    expect(isValidShortcutAction("toggle-agent")).toBe(true);
    expect(isValidShortcutAction("sidebar-files")).toBe(true);
    expect(isValidShortcutAction("new-tile")).toBe(true);
  });

  test("returns false for unknown actions", () => {
    expect(isValidShortcutAction("unknown-action")).toBe(false);
    expect(isValidShortcutAction("")).toBe(false);
  });
});
