// Shortcut resolution for shell keyboard shortcuts.
// Extracted from index.ts so it can be unit-tested in isolation.

import type { WebContents } from "electron";

// ── Modifier helpers ────────────────────────────────────────────────

export const cmdOrCtrl = (input: { meta: boolean; control: boolean }): boolean =>
  input.meta || input.control;

export const shiftCmdOrCtrl = (input: { meta: boolean; control: boolean; shift: boolean }): boolean =>
  input.shift && (input.meta || input.control);

export const altCmdOrCtrl = (input: { meta: boolean; control: boolean; alt: boolean }): boolean =>
  input.alt && (input.meta || input.control);

export const ctrlOnly = (input: { meta: boolean; control: boolean }): boolean =>
  input.control && !input.meta;

export const altOnly = (input: { meta: boolean; control: boolean; alt: boolean; shift: boolean }): boolean =>
  input.alt && !input.meta && !input.control && !input.shift;

// ── Shortcut definition types ──────────────────────────────────────

export interface ShortcutEntry {
  modifier: (input: { meta: boolean; control: boolean; alt: boolean; shift: boolean }) => boolean;
  action: string;
}

// ── Registered toggle shortcuts (keyed by KeyboardEvent.code) ──────

export const TOGGLE_SHORTCUTS: Record<string, ShortcutEntry[]> = {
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

// ── Fallback lookup by key string (for platforms where code differs) ──

export const TOGGLE_SHORTCUT_KEYS: Record<string, ShortcutEntry[]> = {
  ",": TOGGLE_SHORTCUTS.Comma!,
  o: TOGGLE_SHORTCUTS.KeyO!,
  k: TOGGLE_SHORTCUTS.KeyK!,
  b: TOGGLE_SHORTCUTS.KeyB!,
  n: TOGGLE_SHORTCUTS.KeyN!,
  w: TOGGLE_SHORTCUTS.KeyW!,
};

export function normalizeShortcutKey(key: string | undefined): string | null {
  if (!key) return null;
  return key.length === 1 ? key.toLowerCase() : key;
}

export function resolveToggleShortcut(
  input: { code: string; key?: string },
): ShortcutEntry | undefined {
  const candidates = TOGGLE_SHORTCUTS[input.code]
    ?? (normalizeShortcutKey(input.key)
      ? TOGGLE_SHORTCUT_KEYS[normalizeShortcutKey(input.key)!]
      : undefined);
  return candidates?.find((s) => s.modifier(input as Parameters<typeof s.modifier>[0]));
}

export const SUPPORTED_SHORTCUT_ACTIONS: readonly string[] = [
  "toggle-agent",
  "sidebar-files",
  "toggle-settings",
  "add-workspace",
  "focus-file-search",
  "new-tile",
  "close-tile",
  "focus-tile-right",
  "focus-tile-left",
  "focus-tile-up",
  "focus-tile-down",
] as const;

export function isValidShortcutAction(action: string): boolean {
  return (SUPPORTED_SHORTCUT_ACTIONS as readonly string[]).includes(action);
}
