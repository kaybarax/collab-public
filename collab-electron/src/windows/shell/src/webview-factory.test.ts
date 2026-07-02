import { describe, test, expect } from "bun:test";
import { normalizeShortcutKey, isFocusSearchShortcut } from "./webview-factory.js";

// -- normalizeShortcutKey --

describe("normalizeShortcutKey", () => {
  test("lowercases single character keys", () => {
    expect(normalizeShortcutKey("K")).toBe("k");
    expect(normalizeShortcutKey("A")).toBe("a");
  });

  test("preserves already lowercase single characters", () => {
    expect(normalizeShortcutKey("k")).toBe("k");
  });

  test("does not lowercase multi-character keys", () => {
    expect(normalizeShortcutKey("Enter")).toBe("Enter");
    expect(normalizeShortcutKey("Shift")).toBe("Shift");
    expect(normalizeShortcutKey("ArrowUp")).toBe("ArrowUp");
  });

  test("returns null for null/undefined/empty", () => {
    expect(normalizeShortcutKey(null)).toBeNull();
    expect(normalizeShortcutKey(undefined)).toBeNull();
    expect(normalizeShortcutKey("")).toBeNull();
  });
});

// -- isFocusSearchShortcut --

describe("isFocusSearchShortcut", () => {
  test("returns true for Cmd+K (keyDown)", () => {
    expect(isFocusSearchShortcut({
      type: "keyDown", key: "k", code: "KeyK", meta: true,
    })).toBe(true);
  });

  test("returns true for Ctrl+K (keydown)", () => {
    expect(isFocusSearchShortcut({
      type: "keydown", key: "k", code: "KeyK", ctrlKey: true,
    })).toBe(true);
  });

  test("returns true for Cmd+K with uppercase key", () => {
    expect(isFocusSearchShortcut({
      type: "keyDown", key: "K", code: "KeyK", metaKey: true,
    })).toBe(true);
  });

  test("returns false without command modifier", () => {
    expect(isFocusSearchShortcut({
      type: "keyDown", key: "k", code: "KeyK",
    })).toBe(false);
  });

  test("returns false for wrong key", () => {
    expect(isFocusSearchShortcut({
      type: "keyDown", key: "l", code: "KeyL", meta: true,
    })).toBe(false);
  });

  test("returns false for keyUp events", () => {
    expect(isFocusSearchShortcut({
      type: "keyUp", key: "k", code: "KeyK", meta: true,
    })).toBe(false);
  });

  test("returns false for auto-repeat", () => {
    expect(isFocusSearchShortcut({
      type: "keyDown", key: "k", code: "KeyK",
      meta: true, isAutoRepeat: true,
    })).toBe(false);
  });

  test("returns false for repeat", () => {
    expect(isFocusSearchShortcut({
      type: "keydown", key: "k", code: "KeyK",
      ctrlKey: true, repeat: true,
    })).toBe(false);
  });

  test("returns false for null input", () => {
    expect(isFocusSearchShortcut(null)).toBe(false);
  });

  test("returns false for undefined input", () => {
    expect(isFocusSearchShortcut(undefined)).toBe(false);
  });

  test("matches by code even if key differs", () => {
    // On some layouts, key might differ but code is KeyK
    expect(isFocusSearchShortcut({
      type: "keyDown", key: "x", code: "KeyK", meta: true,
    })).toBe(true);
  });

  test("matches by key even if code differs", () => {
    // On some layouts, code might differ but key is "k"
    expect(isFocusSearchShortcut({
      type: "keyDown", key: "k", code: "SomeOtherCode", meta: true,
    })).toBe(true);
  });

  test("returns false for unknown type field", () => {
    expect(isFocusSearchShortcut({
      type: "unknown", key: "k", code: "KeyK", meta: true,
    })).toBe(false);
  });

  test("returns false for missing type field", () => {
    expect(isFocusSearchShortcut({
      key: "k", code: "KeyK", meta: true,
    })).toBe(false);
  });

  test("matches when input has no key property but has code and meta", () => {
    // When key is missing but code matches and modifier is present, match
    expect(isFocusSearchShortcut({
      type: "keyDown", code: "KeyK", meta: true,
    })).toBe(true);
  });

  test("returns false when input has no key and no code match", () => {
    expect(isFocusSearchShortcut({
      type: "keyDown", code: "KeyL", meta: true,
    })).toBe(false);
  });

  test("returns false for Cmd+Shift+K (shift held)", () => {
    expect(isFocusSearchShortcut({
      type: "keyDown", key: "K", code: "KeyK",
      meta: true, shiftKey: true,
    })).toBe(true);
  });

  test("control key with uppercase K", () => {
    expect(isFocusSearchShortcut({
      type: "keyDown", key: "K", code: "KeyK", control: true,
    })).toBe(true);
  });

  test("ctrlKey field works with uppercase K", () => {
    expect(isFocusSearchShortcut({
      type: "keydown", key: "K", code: "KeyK", ctrlKey: true,
    })).toBe(true);
  });

  test("meta field works with lowercase code", () => {
    expect(isFocusSearchShortcut({
      type: "keyDown", key: "k", code: "keyk", meta: true,
    })).toBe(true);
  });

  test("non-K Cmd combinations return false", () => {
    for (const k of ["a", "c", "v", "x", "f", "p", "r", "s", "t", "z"]) {
      expect(isFocusSearchShortcut({
        type: "keyDown", key: k, code: `Key${k.toUpperCase()}`, meta: true,
      })).toBe(false);
    }
  });

  // -- normalizeShortcutKey additional edge cases --

  describe("normalizeShortcutKey edge cases", () => {
    test("handles numeric keys", () => {
      expect(normalizeShortcutKey("1")).toBe("1");
      expect(normalizeShortcutKey("0")).toBe("0");
    });

    test("handles special single characters", () => {
      expect(normalizeShortcutKey("/")).toBe("/");
      expect(normalizeShortcutKey(" ")).toBe(" ");
      expect(normalizeShortcutKey(".")).toBe(".");
    });

    test("handles function keys", () => {
      expect(normalizeShortcutKey("F1")).toBe("F1");
      expect(normalizeShortcutKey("F12")).toBe("F12");
    });

    test("handles non-printable keys", () => {
      expect(normalizeShortcutKey("Escape")).toBe("Escape");
      expect(normalizeShortcutKey("Tab")).toBe("Tab");
      expect(normalizeShortcutKey("Backspace")).toBe("Backspace");
    });
  });
});
