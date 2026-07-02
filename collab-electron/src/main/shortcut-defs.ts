/**
 * Shell shortcut definitions extracted from index.ts for testability.
 *
 * Each shortcut maps an Electron `before-input-event` to an action string
 * forwarded to the shell renderer via `shell:shortcut`.
 */

export interface ShortcutEntry {
  modifier: (input: Electron.Input) => boolean;
  action: string;
}

const cmdOrCtrl = (input: Electron.Input): boolean =>
  input.meta || input.control;
const shiftCmdOrCtrl = (input: Electron.Input): boolean =>
  input.shift && (input.meta || input.control);
const altCmdOrCtrl = (input: Electron.Input): boolean =>
  input.alt && (input.meta || input.control);
const altOnly = (input: Electron.Input): boolean =>
  input.alt && !input.meta && !input.control && !input.shift;

/** Shortcuts keyed by input.code. */
export const TOGGLE_SHORTCUTS: Readonly<Record<string, readonly ShortcutEntry[]>> = {
  KeyB: [
    { modifier: altCmdOrCtrl, action: "toggle-agent" },
    { modifier: cmdOrCtrl, action: "sidebar-files" },
  ],
  Backslash: [{ modifier: cmdOrCtrl, action: "sidebar-files" }],
  Comma: [{ modifier: cmdOrCtrl, action: "toggle-settings" }],
  KeyO: [{ modifier: shiftCmdOrCtrl, action: "add-workspace" }],
  KeyK: [{ modifier: cmdOrCtrl, action: "focus-file-search" }],
  KeyN: [{ modifier: cmdOrCtrl, action: "new-tile" }],
  KeyW: [{ modifier: cmdOrCtrl, action: "close-tile" }],
  ArrowRight: [{ modifier: altOnly, action: "focus-tile-right" }],
  ArrowLeft: [{ modifier: altOnly, action: "focus-tile-left" }],
  ArrowUp: [{ modifier: altOnly, action: "focus-tile-up" }],
  ArrowDown: [{ modifier: altOnly, action: "focus-tile-down" }],
};

/**
 * Additional shortcuts keyed by input.key (lowercase single-character keys).
 * These are resolved via a separate lookup so that e.g. Cmd+"," works even
 * when input.code varies by keyboard layout.
 */
export const TOGGLE_SHORTCUT_KEYS: Readonly<
  Record<string, readonly ShortcutEntry[]>
> = {
  ",": TOGGLE_SHORTCUTS.Comma!,
  o: TOGGLE_SHORTCUTS.KeyO!,
  k: TOGGLE_SHORTCUTS.KeyK!,
  b: TOGGLE_SHORTCUTS.KeyB!,
  n: TOGGLE_SHORTCUTS.KeyN!,
  w: TOGGLE_SHORTCUTS.KeyW!,
};

/**
 * Normalise a key string for lookup in TOGGLE_SHORTCUT_KEYS.
 * Single characters are lowercased; other keys (Arrow*, Escape, etc.)
 * are returned as-is.
 */
export function normalizeShortcutKey(key: string | undefined): string | null {
  if (!key) return null;
  return key.length === 1 ? key.toLowerCase() : key;
}

/**
 * Find the first matching shortcut entry for a given keyboard input.
 * Checks TOGGLE_SHORTCUTS by input.code first, then falls back to
 * TOGGLE_SHORTCUT_KEYS by input.key.
 */
export function resolveToggleShortcut(
  input: Electron.Input,
): ShortcutEntry | undefined {
  const candidates =
    TOGGLE_SHORTCUTS[input.code] ??
    (normalizeShortcutKey(input.key)
      ? TOGGLE_SHORTCUT_KEYS[normalizeShortcutKey(input.key)!]
      : undefined);
  return candidates?.find((s) => s.modifier(input));
}
