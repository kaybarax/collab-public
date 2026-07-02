import { readFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { COLLAB_DIR } from "./paths";
import { atomicWriteFileSync } from "./files";

export interface WindowState {
  x: number;
  y: number;
  width: number;
  height: number;
  isMaximized?: boolean;
}

export interface AppConfig {
  workspaces: string[];
  expanded_workspaces: string[];
  window_state: WindowState | null;
  ui: Record<string, unknown>;
}

export type TerminalTarget =
  | "auto"
  | "powershell"
  | "shell"
  | `wsl:${string}`;

const DEFAULT_CONFIG: AppConfig = {
  workspaces: [],
  expanded_workspaces: [],
  window_state: null,
  ui: {},
};

function configPath(): string {
  return join(COLLAB_DIR, "config.json");
}

export function loadConfig(): AppConfig {
  try {
    const raw = readFileSync(configPath(), "utf-8");
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const ui =
      parsed.ui && typeof parsed.ui === "object"
        ? { ...(parsed.ui as Record<string, unknown>) }
        : {};

    if (!isTerminalTarget(ui.terminalTarget)) {
      ui.terminalTarget = "auto";
    }

    let workspaces: string[];

    if (Array.isArray(parsed.workspaces)) {
      workspaces = (parsed.workspaces as unknown[]).filter(
        (p): p is string => typeof p === "string",
      );
    } else if (
      typeof parsed.workspace_path === "string" &&
      parsed.workspace_path !== ""
    ) {
      workspaces = [parsed.workspace_path];
    } else {
      workspaces = [];
    }

    const expandedWorkspaces = Array.isArray(parsed.expanded_workspaces)
      ? (parsed.expanded_workspaces as unknown[]).filter(
          (p): p is string => typeof p === "string",
        )
      : [];

    return {
      workspaces,
      expanded_workspaces: expandedWorkspaces,
      window_state: (parsed.window_state as WindowState) ?? null,
      ui,
    };
  } catch {
    return {
      ...DEFAULT_CONFIG,
      ui: { terminalTarget: "auto" },
    };
  }
}

export function saveConfig(config: AppConfig): void {
  const filePath = configPath();
  mkdirSync(dirname(filePath), { recursive: true });
  atomicWriteFileSync(filePath, JSON.stringify(config, null, 2));
}

export function getPref(
  config: AppConfig,
  key: string,
): unknown {
  return config.ui[key] ?? null;
}

export function setPref(
  config: AppConfig,
  key: string,
  value: unknown,
): void {
  config.ui[key] = value;
  saveConfig(config);
}

export type TerminalMode = "tmux" | "sidecar";

export function getTerminalMode(): TerminalMode {
  if (process.platform !== "darwin") return "sidecar";
  const config = loadConfig();
  const mode = getPref(config, "terminalMode");
  if (mode === "sidecar" || mode === "tmux") return mode;
  return "sidecar";
}

export function isTerminalTarget(value: unknown): value is TerminalTarget {
  return value === "auto"
    || value === "powershell"
    || value === "shell"
    || (typeof value === "string" && value.startsWith("wsl:"));
}

export function getTerminalTarget(): TerminalTarget {
  const config = loadConfig();
  const target = getPref(config, "terminalTarget");
  return isTerminalTarget(target) ? target : "auto";
}

export function sanitizeTerminalTarget(value: unknown): TerminalTarget {
  return isTerminalTarget(value) ? value : "auto";
}

export function isValidTerminalMode(value: unknown): value is TerminalMode {
  return value === "tmux" || value === "sidecar";
}

export function sanitizeTerminalMode(value: unknown): TerminalMode {
  if (value === "tmux" || value === "sidecar") return value;
  return "sidecar";
}

// ── View config validation ────────────────────────────────────────

export interface ViewConfigEntry {
  src: string;
  preload: string;
}

/** Expected view keys in the shell view config. */
export const ALL_VIEW_KEYS = [
  "nav",
  "viewer",
  "terminal",
  "terminalTile",
  "graphTile",
  "settings",
  "tileList",
  "agentChat",
] as const;

export type AllViewConfigs = Record<string, ViewConfigEntry>;

/**
 * Validate that a value is an AllViewConfigs shape with every expected
 * view key present and each entry having non-empty src and preload strings.
 */
export function isValidViewConfigShape(
  value: unknown,
): value is AllViewConfigs {
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;
  for (const key of ALL_VIEW_KEYS) {
    const entry = obj[key];
    if (!entry || typeof entry !== "object") return false;
    const vc = entry as Record<string, unknown>;
    if (typeof vc.src !== "string" || vc.src.length === 0) return false;
    if (typeof vc.preload !== "string" || vc.preload.length === 0) return false;
  }
  return true;
}

/**
 * Ensure a value adheres to the ViewConfigEntry shape.
 */
export function isValidViewConfigEntry(value: unknown): value is ViewConfigEntry {
  if (!value || typeof value !== "object") return false;
  const vc = value as Record<string, unknown>;
  return typeof vc.src === "string" && typeof vc.preload === "string";
}
