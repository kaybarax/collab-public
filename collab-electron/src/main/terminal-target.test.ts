import { describe, test, expect } from "bun:test";
import {
  resolveTerminalTarget,
  listTerminalTargets,
  getDefaultWslDistro,
  type ResolvedTerminalTarget,
} from "./terminal-target";

describe("resolveTerminalTarget (non-Windows)", () => {
  const originalPlatform = process.platform;

  afterEach(() => {
    // Restore platform in case any test modified it
    Object.defineProperty(process, "platform", { value: originalPlatform });
  });

  test("returns shell target on darwin", () => {
    Object.defineProperty(process, "platform", { value: "darwin" });
    const result = resolveTerminalTarget("auto", "/tmp");
    expect(result.target).toBe("shell");
    expect(result.command).toBeTruthy();
    expect(result.cwd).toBe("/tmp");
    expect(result.cwdHostPath).toBe("/tmp");
  });

  test("returns shell target on linux", () => {
    Object.defineProperty(process, "platform", { value: "linux" });
    const result = resolveTerminalTarget("auto", "/home");
    expect(result.target).toBe("shell");
    expect(result.command).toBeTruthy();
    expect(result.cwd).toBe("/home");
  });

  test("uses SHELL env var when set on darwin", () => {
    Object.defineProperty(process, "platform", { value: "darwin" });
    const prevShell = process.env.SHELL;
    process.env.SHELL = "/bin/bash";
    const result = resolveTerminalTarget("auto", "/tmp");
    expect(result.command).toBe("/bin/bash");
    expect(result.displayName).toBe("bash");
    process.env.SHELL = prevShell;
  });

  test("falls back to /bin/zsh on darwin when SHELL is unset", () => {
    Object.defineProperty(process, "platform", { value: "darwin" });
    const prevShell = process.env.SHELL;
    delete process.env.SHELL;
    const result = resolveTerminalTarget("auto", "/tmp");
    expect(result.command).toBe("/bin/zsh");
    process.env.SHELL = prevShell;
  });

  test("falls back to /bin/bash on linux when SHELL is unset", () => {
    Object.defineProperty(process, "platform", { value: "linux" });
    const prevShell = process.env.SHELL;
    delete process.env.SHELL;
    const result = resolveTerminalTarget("auto", "/tmp");
    expect(result.command).toBe("/bin/bash");
    process.env.SHELL = prevShell;
  });

  test("uses homedir when no cwd provided", () => {
    Object.defineProperty(process, "platform", { value: "darwin" });
    const result = resolveTerminalTarget("auto");
    expect(result.cwd).toBeTruthy();
    expect(result.cwdHostPath).toBeTruthy();
  });

  test("returns displayName as shell basename", () => {
    Object.defineProperty(process, "platform", { value: "darwin" });
    const prevShell = process.env.SHELL;
    process.env.SHELL = "/usr/local/bin/fish";
    const result = resolveTerminalTarget("auto", "/tmp");
    expect(result.displayName).toBe("fish");
    process.env.SHELL = prevShell;
  });

  test("ignores preferred target on non-Windows", () => {
    Object.defineProperty(process, "platform", { value: "darwin" });
    // On non-Windows, the target is always "shell" regardless of preferred
    const result = resolveTerminalTarget("powershell", "/tmp");
    expect(result.target).toBe("shell");
  });
});

describe("listTerminalTargets (non-Windows)", () => {
  const originalPlatform = process.platform;

  afterEach(() => {
    Object.defineProperty(process, "platform", { value: originalPlatform });
  });

  test("returns auto and shell on darwin", () => {
    Object.defineProperty(process, "platform", { value: "darwin" });
    const targets = listTerminalTargets();
    expect(targets).toHaveLength(2);
    expect(targets[0]!.id).toBe("auto");
    expect(targets[0]!.isDefault).toBe(true);
    expect(targets[1]!.id).toBe("shell");
  });

  test("returns auto and shell on linux", () => {
    Object.defineProperty(process, "platform", { value: "linux" });
    const targets = listTerminalTargets();
    expect(targets).toHaveLength(2);
    expect(targets[0]!.id).toBe("auto");
    expect(targets[1]!.id).toBe("shell");
  });
});

describe("getDefaultWslDistro (non-Windows)", () => {
  const originalPlatform = process.platform;

  afterEach(() => {
    Object.defineProperty(process, "platform", { value: originalPlatform });
  });

  test("returns null on darwin", () => {
    Object.defineProperty(process, "platform", { value: "darwin" });
    expect(getDefaultWslDistro()).toBeNull();
  });

  test("returns null on linux", () => {
    Object.defineProperty(process, "platform", { value: "linux" });
    expect(getDefaultWslDistro()).toBeNull();
  });
});
