import { stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { getConfig } from "app-builder-lib/out/util/config/config.js";
import { describe, expect, it } from "vitest";

describe("AppImage packaging", () => {
  it("should package AppImages with the static runtime", async () => {
    const projectDir = resolve(import.meta.dirname, "../..");
    const configPath = join(projectDir, "electron-builder.yml");
    const file = await stat(configPath);
    expect(file.isFile()).toBe(true);
    expect(file.size).toBeLessThanOrEqual(64 * 1024);

    const config = await getConfig(projectDir, configPath, undefined);
    expect(config.toolsets?.appimage).toBe("1.0.3");
  });
});
