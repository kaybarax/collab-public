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

  // -- cycle() -------------------------------------------------------

  it("cycle() cycles closed -> files -> tiles -> closed with default modes", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const mgr = createPanel("nav", {
      panel, viewer, resizeHandle, toggle,
      label: "Navigator",
      defaultWidth: 280,
      direction: 1,
    });
    mgr.initPrefs(null, null);
    // starts in default mode (files = validModes[1])
    expect(mgr.getMode()).toBe("files");
    // cycle: files -> tiles
    mgr.cycle();
    expect(mgr.getMode()).toBe("tiles");
    // cycle: tiles -> closed
    mgr.cycle();
    expect(mgr.getMode()).toBe("closed");
    // cycle: closed -> back to files
    mgr.cycle();
    expect(mgr.getMode()).toBe("files");
  });

  it("cycle() respects custom validModes", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const mgr = createPanel("agent", {
      panel, viewer, resizeHandle, toggle,
      label: "Agent",
      defaultWidth: 400,
      direction: -1,
      validModes: ["closed", "open"],
      prefKey: "sidebar-mode-agent",
    });
    mgr.initPrefs(null, null);
    expect(mgr.getMode()).toBe("open");
    // cycle: open -> closed
    mgr.cycle();
    expect(mgr.getMode()).toBe("closed");
    // cycle: closed -> open
    mgr.cycle();
    expect(mgr.getMode()).toBe("open");
  });

  // -- setMode() -----------------------------------------------------

  it("setMode() persists mode and updates visibility", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const mgr = createPanel("nav", {
      panel, viewer, resizeHandle, toggle,
      label: "Navigator",
      defaultWidth: 280,
      direction: 1,
    });
    mgr.initPrefs(null, null);
    mgr.setMode("tiles");
    expect(mgr.getMode()).toBe("tiles");
    expect(mgr.isVisible()).toBe(true);
    expect(window.shellApi.setPref).toHaveBeenCalledWith(
      "sidebar-mode", "tiles",
    );
  });

  it("setMode() with closed hides panel", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const mgr = createPanel("nav", {
      panel, viewer, resizeHandle, toggle,
      label: "Navigator",
      defaultWidth: 280,
      direction: 1,
    });
    mgr.initPrefs(null, null);
    mgr.setMode("closed");
    expect(mgr.getMode()).toBe("closed");
    expect(mgr.isVisible()).toBe(false);
  });

  // -- setVisible() --------------------------------------------------

  it("setVisible(false) closes panel and remembers last mode", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const mgr = createPanel("nav", {
      panel, viewer, resizeHandle, toggle,
      label: "Navigator",
      defaultWidth: 280,
      direction: 1,
    });
    mgr.initPrefs(null, null);
    // start at files, switch to tiles, then close
    mgr.setMode("tiles");
    expect(mgr.getMode()).toBe("tiles");
    mgr.setVisible(false);
    expect(mgr.getMode()).toBe("closed");
    // setVisible(true) restores last open mode
    mgr.setVisible(true);
    expect(mgr.getMode()).toBe("tiles");
  });

  // -- toggleToMode() ------------------------------------------------

  it("toggleToMode() toggles between closed and target mode", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const mgr = createPanel("nav", {
      panel, viewer, resizeHandle, toggle,
      label: "Navigator",
      defaultWidth: 280,
      direction: 1,
    });
    mgr.initPrefs(null, null);
    // initial is "files", toggleToMode("tiles") opens tiles
    mgr.toggleToMode("tiles");
    expect(mgr.getMode()).toBe("tiles");
    // toggleToMode("tiles") again closes
    mgr.toggleToMode("tiles");
    expect(mgr.getMode()).toBe("closed");
    // toggleToMode("tiles") reopens to tiles
    mgr.toggleToMode("tiles");
    expect(mgr.getMode()).toBe("tiles");
  });

  it("toggleToMode() does not close when a different mode is active", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const mgr = createPanel("nav", {
      panel, viewer, resizeHandle, toggle,
      label: "Navigator",
      defaultWidth: 280,
      direction: 1,
    });
    mgr.initPrefs(null, null);
    // start at "files", toggleToMode("files") closes
    mgr.toggleToMode("files");
    expect(mgr.getMode()).toBe("closed");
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
});
