import { describe, it, expect, vi, beforeEach } from "vitest";

// Minimal DOM stub
function makePanel(id) {
  const el = document.createElement("div");
  el.id = id;
  el.getBoundingClientRect = () => ({
    width: 280, height: 600, top: 0, left: 0, right: 280, bottom: 600,
  });
  return el;
}

function makeButton(id) {
  const btn = document.createElement("button");
  btn.id = id;
  return btn;
}

describe("createPanel", () => {
  let panel, resizeHandle, toggle, viewer, panelsEl;

  beforeEach(() => {
    document.body.innerHTML = "";
    panelsEl = document.createElement("div");
    panelsEl.id = "panels";
    panelsEl.getBoundingClientRect = () => ({
      width: 1200, height: 600, top: 0, left: 0, right: 1200, bottom: 600,
    });
    document.body.appendChild(panelsEl);

    panel = makePanel("panel-nav");
    resizeHandle = document.createElement("div");
    resizeHandle.id = "nav-resize";
    toggle = makeButton("nav-toggle");
    viewer = makePanel("panel-viewer");

    panelsEl.appendChild(panel);
    panelsEl.appendChild(resizeHandle);
    panelsEl.appendChild(viewer);
    document.body.appendChild(toggle);

    // Stub CSS custom properties
    document.documentElement.style.setProperty("--panel-nav-min", "100");
    document.documentElement.style.setProperty("--panel-nav-max", "1000");
    document.documentElement.style.setProperty("--panel-terminal-min", "100");
    document.documentElement.style.setProperty("--panel-terminal-max", "1000");

    // Stub shellApi
    window.shellApi = {
      setPref: vi.fn(),
      getPref: vi.fn().mockResolvedValue(null),
    };
  });

  it("starts visible by default", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const mgr = createPanel("nav", {
      panel, viewer, resizeHandle, toggle,
      label: "Navigator",
      defaultWidth: 280,
      direction: 1,
    });
    mgr.initPrefs(null, null);
    expect(mgr.isVisible()).toBe(true);
  });

  it("toggles visibility", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const mgr = createPanel("nav", {
      panel, viewer, resizeHandle, toggle,
      label: "Navigator",
      defaultWidth: 280,
      direction: 1,
    });
    mgr.initPrefs(null, null);
    mgr.toggle();
    expect(mgr.isVisible()).toBe(false);
    expect(window.shellApi.setPref).toHaveBeenCalledWith(
      "panel-visible-nav", false,
    );
  });

  it("persists width on pref key panel-width-{side}", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const mgr = createPanel("nav", {
      panel, viewer, resizeHandle, toggle,
      label: "Navigator",
      defaultWidth: 280,
      direction: 1,
    });
    mgr.initPrefs(350, true);
    mgr.applyVisibility();
    expect(panel.style.flex).toBe("0 0 350px");
  });

  it("uses direction=-1 for right panels", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const termPanel = makePanel("panel-terminal");
    const termResize = document.createElement("div");
    const termToggle = makeButton("terminal-toggle");
    panelsEl.appendChild(termResize);
    panelsEl.appendChild(termPanel);
    document.body.appendChild(termToggle);

    const mgr = createPanel("terminal", {
      panel: termPanel, viewer, resizeHandle: termResize,
      toggle: termToggle,
      label: "Terminals",
      defaultWidth: 240,
      direction: -1,
    });
    mgr.initPrefs(null, null);
    expect(mgr.isVisible()).toBe(true);
  });

  // -- Mode cycling (used by shortcut handlers) --

  it("cycle() moves through validModes and back to closed", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const mgr = createPanel("nav", {
      panel, viewer, resizeHandle, toggle,
      label: "Navigator",
      defaultWidth: 280,
      direction: 1,
      validModes: ["closed", "files", "tiles"],
    });
    mgr.initPrefs(null, null);
    // default mode is validModes[1] = "files"
    expect(mgr.getMode()).toBe("files");

    mgr.cycle();
    expect(mgr.getMode()).toBe("tiles");

    mgr.cycle();
    expect(mgr.getMode()).toBe("closed");

    mgr.cycle();
    expect(mgr.getMode()).toBe("files");
  });

  it("cycle() wraps from last open mode to closed", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const mgr = createPanel("nav", {
      panel, viewer, resizeHandle, toggle,
      label: "Navigator",
      defaultWidth: 280,
      direction: 1,
      validModes: ["closed", "files", "tiles"],
    });
    mgr.initPrefs(null, "tiles");
    expect(mgr.getMode()).toBe("tiles");

    mgr.cycle();
    expect(mgr.getMode()).toBe("closed");
  });

  it("toggleToMode(target) opens target mode when closed", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const mgr = createPanel("nav", {
      panel, viewer, resizeHandle, toggle,
      label: "Navigator",
      defaultWidth: 280,
      direction: 1,
      validModes: ["closed", "files", "tiles"],
    });
    mgr.initPrefs(null, "closed");
    expect(mgr.isVisible()).toBe(false);

    mgr.toggleToMode("tiles");
    expect(mgr.getMode()).toBe("tiles");
    expect(mgr.isVisible()).toBe(true);
  });

  it("toggleToMode(target) closes when already in that mode", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const mgr = createPanel("nav", {
      panel, viewer, resizeHandle, toggle,
      label: "Navigator",
      defaultWidth: 280,
      direction: 1,
      validModes: ["closed", "files", "tiles"],
    });
    mgr.initPrefs(null, "files");
    expect(mgr.getMode()).toBe("files");

    mgr.toggleToMode("files");
    expect(mgr.getMode()).toBe("closed");
    expect(mgr.isVisible()).toBe(false);
  });

  it("setMode() forces a specific mode", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const mgr = createPanel("nav", {
      panel, viewer, resizeHandle, toggle,
      label: "Navigator",
      defaultWidth: 280,
      direction: 1,
      validModes: ["closed", "files", "tiles"],
    });
    mgr.initPrefs(null, "files");
    mgr.setMode("tiles");
    expect(mgr.getMode()).toBe("tiles");
    expect(mgr.isVisible()).toBe(true);
  });

  it("setMode() to closed hides the panel", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const mgr = createPanel("nav", {
      panel, viewer, resizeHandle, toggle,
      label: "Navigator",
      defaultWidth: 280,
      direction: 1,
      validModes: ["closed", "files", "tiles"],
    });
    mgr.initPrefs(null, "files");
    mgr.setMode("closed");
    expect(mgr.getMode()).toBe("closed");
    expect(mgr.isVisible()).toBe(false);
  });

  it("setVisible(true) opens in last open mode", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const mgr = createPanel("nav", {
      panel, viewer, resizeHandle, toggle,
      label: "Navigator",
      defaultWidth: 280,
      direction: 1,
      validModes: ["closed", "files", "tiles"],
    });
    mgr.initPrefs(null, "files");
    // Toggle to tiles, then close
    mgr.setMode("tiles");
    mgr.setVisible(false);
    expect(mgr.isVisible()).toBe(false);
    // Re-open — should restore "tiles" (last open mode)
    mgr.setVisible(true);
    expect(mgr.getMode()).toBe("tiles");
    expect(mgr.isVisible()).toBe(true);
  });

  it("setVisible(false) closes and remembers mode", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const mgr = createPanel("nav", {
      panel, viewer, resizeHandle, toggle,
      label: "Navigator",
      defaultWidth: 280,
      direction: 1,
      validModes: ["closed", "files", "tiles"],
    });
    mgr.initPrefs(null, "tiles");
    mgr.setVisible(false);
    expect(mgr.getMode()).toBe("closed");
    expect(mgr.isVisible()).toBe(false);
    // Last open mode remembered
    mgr.setVisible(true);
    expect(mgr.getMode()).toBe("tiles");
  });

  it("calls onModeChanged when mode changes", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const onModeChanged = vi.fn();
    const mgr = createPanel("nav", {
      panel, viewer, resizeHandle, toggle,
      label: "Navigator",
      defaultWidth: 280,
      direction: 1,
      validModes: ["closed", "files", "tiles"],
      onModeChanged,
    });
    mgr.initPrefs(null, "closed");

    mgr.toggle();
    expect(onModeChanged).toHaveBeenCalledWith("files");

    mgr.cycle();
    expect(onModeChanged).toHaveBeenCalledWith("tiles");

    mgr.toggleToMode("closed");
    expect(onModeChanged).toHaveBeenCalledWith("closed");
  });

  it("saves prefKey on mode change", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const mgr = createPanel("nav", {
      panel, viewer, resizeHandle, toggle,
      label: "Navigator",
      defaultWidth: 280,
      direction: 1,
      validModes: ["closed", "files", "tiles"],
      prefKey: "sidebar-mode",
    });
    mgr.initPrefs(null, "closed");

    mgr.setMode("tiles");
    expect(window.shellApi.setPref).toHaveBeenCalledWith(
      "sidebar-mode", "tiles",
    );
  });
});
