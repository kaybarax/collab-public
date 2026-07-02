# Shell Shortcut / View Configuration Verification

## Purpose

Ensure the shell shortcut map and view configuration are consistently
exposed across main, preload, and renderer layers so that the following
actions and views remain wired:

| Action / View | Shortcut | Layer | File |
|---|---|---|---|
| `sidebar-files` | `Cmd+B`, `Cmd+\` | main → renderer | `src/main/index.ts` → `shell:shortcut` |
| `toggle-agent` | `Cmd+Alt+B` | main → renderer | `src/main/index.ts` → `shell:shortcut` |
| `focus-file-search` | `Cmd+K` | main → renderer | `src/main/index.ts` → `shell:shortcut` |
| `tileList` view | — | main IPC | `shell:get-view-config` handler |
| `agentChat` view | — | main IPC | `shell:get-view-config` handler |

## Verification Points

1. **`TOGGLE_SHORTCUTS` in `src/main/index.ts`**
   - `KeyB` includes `{ modifier: altCmdOrCtrl, action: "toggle-agent" }`
   - `KeyB` includes `{ modifier: cmdOrCtrl, action: "sidebar-files" }`
   - `Backslash` includes `{ modifier: cmdOrCtrl, action: "sidebar-files" }`
   - `KeyK` includes `{ modifier: cmdOrCtrl, action: "focus-file-search" }`
   - All action strings match the `handleShortcut` switch in `renderer.js`.

2. **`shell:get-view-config` return shape**
   - Must include: `nav`, `viewer`, `terminal`, `terminalTile`, `graphTile`,
     `settings`, `tileList`, `agentChat`.
   - Every key maps to a renderer URL and the universal preload path.

3. **`AllViewConfigs` interface in `src/preload/shell.ts`**
   - Every field from the IPC handler's return value must be present.
   - `ALLOWED_PANELS` set must include both `"tile-list"` and `"agent-chat"`.

4. **Pane manager (`panel-manager.js`)**
   - `cycle()`, `setMode()`, `setVisible()`, `toggleToMode()` methods are
     covered by tests in `panel-manager.test.ts`.
   - Custom `validModes` and `prefKey` are exercised.

## Test Execution

```bash
cd collab-electron && bun test src/windows/shell/src/panel-manager.test.ts
```
