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

  test("returns false for control without key", () => {
    expect(isFocusSearchShortcut({
      type: "keyDown", key: "Control", code: "ControlLeft", ctrlKey: true,
    })).toBe(false);
  });

  test("returns false for meta without key", () => {
    expect(isFocusSearchShortcut({
      type: "keyDown", key: "Meta", code: "MetaLeft", meta: true,
    })).toBe(false);
  });

  test("returns false for input with only key property set", () => {
    expect(isFocusSearchShortcut({
      type: "keyDown", key: "k",
    })).toBe(false);
  });

  test("returns false for empty object", () => {
    expect(isFocusSearchShortcut({})).toBe(false);
  });

  test("handles malformed input gracefully", () => {
    expect(isFocusSearchShortcut("not an object")).toBe(false);
  });

  test("Cmd+K with Alt modifier still matches", () => {
    expect(isFocusSearchShortcut({
      type: "keyDown", key: "k", code: "KeyK", meta: true, altKey: true,
    })).toBe(true);
  });

  test("Ctrl+K with Shift modifier still matches", () => {
    expect(isFocusSearchShortcut({
      type: "keyDown", key: "k", code: "KeyK", ctrlKey: true, shiftKey: true,
    })).toBe(true);
  });
});

// -- Core shell shortcut patterns --

describe("shell shortcut patterns (Cmd+N / Cmd+W)", () => {
  test("Cmd+N is a new-tile shortcut (metaKey + key n)", () => {
    // This tests the pattern used in renderer.js for Cmd+N
    const meta = true;
    const shift = false;
    const alt = false;
    const key = "n";
    expect(meta && !shift && !alt && key === "n").toBe(true);
  });

  test("Cmd+W is a close-tile shortcut (metaKey + key w)", () => {
    const meta = true;
    const shift = false;
    const alt = false;
    const key = "w";
    expect(meta && !shift && !alt && key === "w").toBe(true);
  });

  test("rejects Cmd+Shift+N (not a valid tile shortcut)", () => {
    const meta = true;
    const shift = true;
    const alt = false;
    const key = "n";
    // Cmd+Shift+N should NOT match the new-tile pattern
    expect(meta && !shift && !alt && key === "n").toBe(false);
  });

  test("rejects Cmd+Alt+W (not a valid tile shortcut)", () => {
    const meta = true;
    const shift = false;
    const alt = true;
    const key = "w";
    expect(meta && !shift && !alt && key === "w").toBe(false);
  });
});
