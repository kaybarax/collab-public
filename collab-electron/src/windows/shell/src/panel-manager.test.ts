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

  it("setVisible(false) when already closed does not corrupt lastOpenMode", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const mgr = createPanel("nav", {
      panel, viewer, resizeHandle, toggle,
      label: "Navigator",
      defaultWidth: 280,
      direction: 1,
      validModes: ["closed", "files", "tiles"],
    });
    mgr.initPrefs(null, "files");
    expect(mgr.isVisible()).toBe(true);
    // Close the panel
    mgr.setVisible(false);
    expect(mgr.isVisible()).toBe(false);
    // Call setVisible(false) again — must not corrupt lastOpenMode
    mgr.setVisible(false);
    expect(mgr.isVisible()).toBe(false);
    // Re-open — should restore to "files" not "closed"
    mgr.setVisible(true);
    expect(mgr.isVisible()).toBe(true);
    expect(mgr.getMode()).toBe("files");
  });

  it("setVisible(true) restores to last open mode after toggle close", async () => {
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
    mgr.toggle();
    expect(mgr.isVisible()).toBe(false);
    mgr.setVisible(true);
    expect(mgr.isVisible()).toBe(true);
    expect(mgr.getMode()).toBe("tiles");
  });

  it("applyVisibility guards against NaN width from corrupted pref", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const mgr = createPanel("nav", {
      panel, viewer, resizeHandle, toggle,
      label: "Navigator",
      defaultWidth: 280,
      direction: 1,
    });
    // Simulate NaN width stored in prefCache
    mgr.savePref("panel-width-nav", NaN);
    mgr.initPrefs(null, null);
    mgr.applyVisibility();
    // Should fall back to defaultWidth, not produce a NaN flex value
    expect(panel.style.flex).toBe("0 0 280px");
  });

  it("agent panel toggle cycle works", async () => {
    const { createPanel } = await import("./panel-manager.js");
    const agentPanel = makePanel("panel-agent");
    const agentResize = document.createElement("div");
    const agentToggle = makeButton("agent-toggle");
    panelsEl.appendChild(agentPanel);
    panelsEl.appendChild(agentResize);
    document.body.appendChild(agentToggle);

    const mgr = createPanel("agent", {
      panel: agentPanel, viewer, resizeHandle: agentResize,
      toggle: agentToggle,
      label: "Agent",
      defaultWidth: 400,
      direction: -1,
      validModes: ["closed", "open"],
      prefKey: "sidebar-mode-agent",
    });
    mgr.initPrefs(null, null);
    expect(mgr.isVisible()).toBe(false);
    // Toggle open
    mgr.toggle();
    expect(mgr.isVisible()).toBe(true);
    expect(mgr.getMode()).toBe("open");
    // Toggle closed
    mgr.toggle();
    expect(mgr.isVisible()).toBe(false);
    // Toggle open again — should restore to "open"
    mgr.toggle();
    expect(mgr.isVisible()).toBe(true);
    expect(mgr.getMode()).toBe("open");
  });
});
