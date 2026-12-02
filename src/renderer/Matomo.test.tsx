import { cleanup, render } from "@testing-library/react";
import type { ComponentType } from "react";
import { SettingStore } from "@sleek-types";

type MatomoComponentType = ComponentType<{ settings: SettingStore }>;

const devContainerSrc =
  "https://cdn.matomo.cloud/sleek.matomo.cloud/container_6M5kvI3a_dev_4c74bcb779ad2c9f7e27f0d7.js";
const prodContainerSrc =
  "https://cdn.matomo.cloud/sleek.matomo.cloud/container_6M5kvI3a.js";

const createSettings = (overrides: Partial<SettingStore> = {}): SettingStore =>
  ({
    matomo: true,
    anonymousUserId: "user-123",
    channel: "stable",
    ...overrides,
  }) as unknown as SettingStore;

const getMatomoScripts = (src: string) =>
  Array.from(document.querySelectorAll("script")).filter(
    (script) => script.src === src,
  );

const getAllMatomoScripts = () =>
  Array.from(document.querySelectorAll("script")).filter((script) =>
    script.src.includes("sleek.matomo.cloud"),
  );

const clearMatomoGlobals = () => {
  delete (window as Partial<typeof window>)._paq;
  delete (window as Partial<typeof window>)._mtm;
};

const removeMatomoScripts = () => {
  getAllMatomoScripts().forEach((script) => script.remove());
};

// Matomo reads document.getElementsByTagName("script")[0] as an insertBefore
// anchor, so the DOM needs at least one script element before the effect runs.
const addAnchorScript = () => {
  const anchorScript = document.createElement("script");
  anchorScript.setAttribute("data-testid", "matomo-test-anchor");
  document.head.appendChild(anchorScript);
};

const removeAnchorScripts = () => {
  document
    .querySelectorAll('script[data-testid="matomo-test-anchor"]')
    .forEach((script) => script.remove());
};

describe("Matomo", () => {
  let Matomo: MatomoComponentType;

  beforeEach(async () => {
    // Matomo.tsx reads NODE_ENV once at import time, so stub it before importing.
    vi.stubEnv("NODE_ENV", "development");
    vi.resetModules();
    Matomo = (await import("./Matomo")).default;
    addAnchorScript();
    clearMatomoGlobals();
  });

  afterEach(() => {
    cleanup();
    removeMatomoScripts();
    removeAnchorScripts();
    clearMatomoGlobals();
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("should inject the dev container script when running under vitest (NODE_ENV development)", () => {
    // beforeEach stubs NODE_ENV to "development" before importing Matomo, so the dev container is used.
    render(<Matomo settings={createSettings()} />);

    expect(getMatomoScripts(devContainerSrc)).toHaveLength(1);
    expect(getMatomoScripts(devContainerSrc)[0].async).toBe(true);
  });

  it("should use the anonymous Dev id instead of settings.anonymousUserId under development", () => {
    render(
      <Matomo settings={createSettings({ anonymousUserId: "user-123" })} />,
    );

    expect(window._mtm[0]).toMatchObject({ anonymousUserId: "Dev" });
  });

  it("should inject the production container script and use settings.anonymousUserId when NODE_ENV is production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.resetModules();
    const { default: ProductionMatomo } = await import("./Matomo");

    render(<ProductionMatomo settings={createSettings()} />);

    expect(getMatomoScripts(prodContainerSrc)).toHaveLength(1);
    expect(window._mtm[0]).toMatchObject({
      event: "mtm.Start",
      anonymousUserId: "user-123",
      version: "2.1.2",
      channel: "stable",
    });
    expect(typeof window._mtm[0]["mtm.startTime"]).toBe("number");
  });

  it("should not inject a matomo script when production anonymousUserId is missing", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.resetModules();
    const { default: ProductionMatomo } = await import("./Matomo");

    render(
      <ProductionMatomo settings={createSettings({ anonymousUserId: "" })} />,
    );

    expect(getAllMatomoScripts()).toHaveLength(0);
    expect(window._mtm).toBeUndefined();
  });

  it("should create window._paq and push forgetUserOptOut into it when matomo is enabled", () => {
    render(<Matomo settings={createSettings()} />);

    expect(window._paq).toEqual([["forgetUserOptOut"]]);
  });

  it("should create window._mtm and push the start event into it when matomo is enabled", () => {
    render(<Matomo settings={createSettings()} />);

    expect(window._mtm).toHaveLength(1);
  });

  it("should push forgetUserOptOut to existing window._paq when matomo is enabled", () => {
    window._paq = [];

    render(<Matomo settings={createSettings()} />);

    expect(window._paq).toEqual([["forgetUserOptOut"]]);
  });

  it("should not inject a second script when rerendered with the same settings", () => {
    const settings = createSettings();
    const { rerender } = render(<Matomo settings={settings} />);

    rerender(<Matomo settings={settings} />);

    expect(getMatomoScripts(devContainerSrc)).toHaveLength(1);
  });

  it("should not re-run the effect or send a second start event when rerendered with a changed channel", () => {
    // channel is read from a ref, not an effect dependency. A channel change alone does
    // not send another mtm.Start event, because the start event is sent once per session.
    const { rerender } = render(
      <Matomo settings={createSettings({ channel: "stable" })} />,
    );

    rerender(<Matomo settings={createSettings({ channel: "beta" })} />);

    expect(getMatomoScripts(devContainerSrc)).toHaveLength(1);
    expect(window._mtm).toHaveLength(1);
  });

  it("should not inject a second script when remounted", () => {
    const { unmount } = render(<Matomo settings={createSettings()} />);
    unmount();

    render(<Matomo settings={createSettings()} />);

    expect(getMatomoScripts(devContainerSrc)).toHaveLength(1);
  });

  it("should not inject a second script when anonymousUserId changes", () => {
    const { rerender } = render(
      <Matomo settings={createSettings({ anonymousUserId: "user-123" })} />,
    );

    rerender(
      <Matomo settings={createSettings({ anonymousUserId: "user-456" })} />,
    );

    expect(getAllMatomoScripts()).toHaveLength(1);
  });

  it("should push optUserOut to window._paq and inject no script when matomo is false", () => {
    render(<Matomo settings={createSettings({ matomo: false })} />);

    expect(window._paq).toEqual([["optUserOut"]]);
    expect(getAllMatomoScripts()).toHaveLength(0);
    expect(window._mtm).toBeUndefined();
  });

  it("should push optUserOut to existing window._paq when matomo is false", () => {
    window._paq = [];

    render(<Matomo settings={createSettings({ matomo: false })} />);

    expect(window._paq).toEqual([["optUserOut"]]);
  });

  it("should keep the loaded script and push optUserOut when matomo is turned off", () => {
    const { rerender } = render(<Matomo settings={createSettings()} />);

    rerender(<Matomo settings={createSettings({ matomo: false })} />);

    expect(getMatomoScripts(devContainerSrc)).toHaveLength(1);
    expect(window._paq).toEqual([["forgetUserOptOut"], ["optUserOut"]]);
  });

  it("should push forgetUserOptOut and not inject a second script when matomo is turned back on", () => {
    const { rerender } = render(<Matomo settings={createSettings()} />);
    rerender(<Matomo settings={createSettings({ matomo: false })} />);

    rerender(<Matomo settings={createSettings({ matomo: true })} />);

    expect(getMatomoScripts(devContainerSrc)).toHaveLength(1);
    expect(window._paq).toEqual([
      ["forgetUserOptOut"],
      ["optUserOut"],
      ["forgetUserOptOut"],
    ]);
    expect(window._mtm).toHaveLength(1);
  });
});
