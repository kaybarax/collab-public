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

export interface ViewConfig {
  src: string;
  preload: string;
}

/** All known view panels the shell window can host. */
export interface AllViewConfigs {
  nav: ViewConfig;
  viewer: ViewConfig;
  terminal: ViewConfig;
  terminalTile: ViewConfig;
  graphTile: ViewConfig;
  settings: ViewConfig;
  tileList: ViewConfig;
  agentChat: ViewConfig;
}

/**
 * Return the set of known view keys.
 * Useful for validation — every key a caller expects must be in this set.
 */
export function getViewConfigKeys(): (keyof AllViewConfigs)[] {
  return [
    "nav",
    "viewer",
    "terminal",
    "terminalTile",
    "graphTile",
    "settings",
    "tileList",
    "agentChat",
  ];
}

/**
 * Validate that an unknown value is a complete AllViewConfigs object.
 * Returns the validated value or throws a descriptive error.
 */
export function validateAllViewConfigs(
  value: unknown,
): asserts value is AllViewConfigs {
  if (!value || typeof value !== "object") {
    throw new Error("View config must be a non-null object");
  }
  const obj = value as Record<string, unknown>;
  for (const key of getViewConfigKeys()) {
    const entry = obj[key];
    if (!entry || typeof entry !== "object") {
      throw new Error(`View config missing or invalid key: "${key}"`);
    }
    const e = entry as Record<string, unknown>;
    if (typeof e.src !== "string" || typeof e.preload !== "string") {
      throw new Error(
        `View config "${key}" must have string "src" and "preload"`,
      );
    }
  }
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
