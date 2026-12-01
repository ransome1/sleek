import { render } from "@testing-library/react";
import App from "./App";
import { SettingStore } from "@sleek-types";

const { store, ipcRenderer } = window.api;

vi.mock("./Matomo", () => ({ default: () => null }));
vi.mock("./WelcomeScreen", () => ({ default: () => null }));
vi.mock("./Navigation", () => ({ default: () => null }));
vi.mock("./Grid/Grid", () => ({ default: () => null }));
vi.mock("./SplashScreen", () => ({ default: () => null }));
vi.mock("./Header/FileTabs", () => ({ default: () => null }));
vi.mock("./Drawer/Drawer", () => ({ default: () => null }));
vi.mock("./Header/Search/Search", () => ({ default: () => null }));
vi.mock("./Dialog/Dialog", () => ({ default: () => null }));
vi.mock("./Archive", () => ({ default: () => null }));
vi.mock("./Header/Header", () => ({ default: () => null }));
vi.mock("./ContextMenu", () => ({ default: () => null }));
vi.mock("./Settings/Settings", () => ({ default: () => null }));
vi.mock("./Prompt", () => ({ default: () => null }));
vi.mock("./hooks/useAppearance", async () => {
  const { createTheme } = await import("@mui/material/styles");
  return { useAppearance: () => createTheme() };
});

const settings = {
  files: [],
  language: "en",
  welcomeScreenShown: true,
  shouldUseDarkColors: false,
  zoom: 100,
  compact: false,
  disableAnimations: false,
} as unknown as SettingStore;

describe("App", () => {
  let originalOn: typeof ipcRenderer.on;
  let originalSend: typeof ipcRenderer.send;
  let originalGetConfig: typeof store.getConfig;

  beforeEach(() => {
    originalOn = ipcRenderer.on;
    originalSend = ipcRenderer.send;
    originalGetConfig = store.getConfig;
    store.getConfig = vi.fn(() => settings);
  });

  afterEach(() => {
    ipcRenderer.on = originalOn;
    ipcRenderer.send = originalSend;
    store.getConfig = originalGetConfig;
    vi.clearAllMocks();
  });

  it("should register ipc listeners before sending requestData", () => {
    const callOrder: string[] = [];
    ipcRenderer.on = vi.fn((channel: string) => {
      callOrder.push(`on:${channel}`);
      return vi.fn();
    });
    ipcRenderer.send = vi.fn((channel: string) => {
      callOrder.push(`send:${channel}`);
    });

    render(<App />);

    const requestDataSendIndex = callOrder.indexOf("send:requestData");
    const firstListenerIndex = callOrder.findIndex((entry) =>
      entry.startsWith("on:"),
    );
    expect(requestDataSendIndex).toBeGreaterThan(-1);
    expect(firstListenerIndex).toBeGreaterThan(-1);
    expect(firstListenerIndex).toBeLessThan(requestDataSendIndex);
    expect(
      callOrder.filter((entry) => entry === "send:requestData"),
    ).toHaveLength(1);
  });
});
