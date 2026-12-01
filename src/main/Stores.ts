import Store from "electron-store";
import path from "path";
import crypto from "crypto";
import { nativeTheme } from "electron";
import { dataRequest, searchString } from "./DataRequest/DataRequest";
import { userDataDirectory, HandleError } from "./Shared";
import { createFileWatcher } from "./File/Watcher";
import {
  CreateTray,
  DestroyTray,
  UpdateTrayImage,
  UpdateTrayMenu,
} from "./Tray";
import { HandleTheme } from "./Theme";
import { mainWindow } from "./index";
import { Filters, SettingStore, Sorting } from "@sleek-types";
import colorsData from "../../resources/colors.json";

const distributionChannel = function (): string {
  if (process.env.APPIMAGE) {
    return "AppImage";
  } else if (process.windowsStore) {
    return "Windows Store";
  } else if (process.mas) {
    return "Mac App Store";
  } else if (process.env.SNAP) {
    return "Snap Store";
  } else if (process.env.FLATPAK_ID) {
    return "Flathub";
  } else if (process.env.AUR) {
    return "AUR";
  } else if (process.env.PORTABLE_EXECUTABLE_DIR) {
    return "Portable";
  } else {
    return "Misc";
  }
};

const defaultSorting: (Sorting & { id: string })[] = [
  { id: "1", value: "priority", invert: false },
  { id: "2", value: "projects", invert: false },
  { id: "3", value: "contexts", invert: false },
  { id: "4", value: "due", invert: false },
  { id: "5", value: "t", invert: false },
  { id: "6", value: "completed", invert: false },
  { id: "7", value: "created", invert: false },
  { id: "8", value: "rec", invert: false },
  { id: "9", value: "pm", invert: false },
];

const migrations = {
  "2.0.0": (config) => {
    console.log("Creating new default configuration for v2.0.0");
    config.set("sorting", defaultSorting);
    config.set("accordionOpenState", [
      true,
      true,
      true,
      false,
      false,
      false,
      false,
      false,
      false,
    ]);
    config.set("files", []);
    config.set("appendCreationDate", false);
    config.set("showCompleted", true);
    config.set("showHidden", false);
    config.set("windowMaximized", false);
    config.set("fileSorting", false);
    config.set("convertRelativeToAbsoluteDates", true);
    config.set("thresholdDateInTheFuture", true);
    config.set("colorTheme", "system");
    config.set("shouldUseDarkColors", nativeTheme.shouldUseDarkColors);
    config.set("notificationsAllowed", true);
    config.set("notificationThreshold", 2);
    config.set("showFileTabs", true);
    config.set("isNavigationOpen", true);
    config.set(
      "customStylesPath",
      path.join(userDataDirectory, "customStyles.css"),
    );
    config.set("tray", false);
    config.set("zoom", 100);
    config.set("multilineTextField", false);
    config.set("useMultilineForBulkTodoCreation", false);
    config.set("matomo", false);
    config.set("welcomeScreenShown", false);
  },
  "2.0.1": (config) => {
    console.log("Migrating settings store from 2.0.0 → 2.0.1");
    config.set("anonymousUserId", crypto.randomUUID());
  },
  "2.0.2": (config) => {
    console.log("Migrating settings store from 2.0.1 → 2.0.2");
    config.set("dueDateInTheFuture", true);
  },
  "2.0.4": (config) => {
    console.log("Migrating settings store from 2.0.2 → 2.0.4");
    config.delete("multilineTextField");
    config.delete("isDrawerOpen");
    config.delete("useMultilineForBulkTodoCreation");
    config.set("bulkTodoCreation", false);
    config.set("disableAnimations", false);
  },
  "2.0.10": (config) => {
    console.log("Migrating settings store from 2.0.4 → 2.0.10");
    config.set("useHumanFriendlyDates", false);
    config.set("excludeLinesWithPrefix", null);
  },
  "2.0.12": (config) => {
    console.log("Migrating settings store from 2.0.11 → 2.0.12");
    config.set("channel", distributionChannel());
    config.set("fileWatcherAtomic", 1000);
    config.set("fileWatcherPolling", false);
    config.set("fileWatcherPollingInterval", 100);
  },
  "2.0.13": (config) => {
    console.log("Migrating settings store from 2.0.12 → 2.0.13");
    config.set("weekStart", 1);
    config.delete("fileWatcherAtomic");
    config.delete("fileWatcherPolling");
    config.delete("fileWatcherPollingInterval");
    config.delete("language");
    config.set("chokidarOptions", {
      awaitWriteFinish: {
        stabilityThreshold: 100,
        pollInterval: 100,
      },
    });
  },
  "2.0.14": (config) => {
    console.log("Migrating settings store from 2.0.13 → 2.0.14");
    config.set("menuBarVisibility", true);
  },
  "2.0.17": (config) => {
    console.log("Migrating settings store from 2.0.14 → 2.0.17");
    config.set("compact", false);
    config.set("sortCompletedLast", false);
  },
  "2.0.19": (config) => {
    console.log("Migrating settings store from 2.0.17 → 2.0.19");
    config.set("invertTrayColor", false);
    config.set("startMinimized", false);
  },
  "2.0.26": (config) => {
    console.log("Migrating settings store from 2.0.19 → 2.0.26");
    config.delete("customStylesPath");
  },
  "2.0.27": (config) => {
    console.log("Migrating settings store from 2.0.26 → 2.0.27");
    config.set("enableSafeWrites", true);
  },
  "2.0.28": (config) => {
    console.log("Migrating settings store from 2.0.27 → 2.0.28");
    config.set("showAttributesFromHiddenTodosInDrawer", true);
  },
  "2.0.30": (config) => {
    console.log("Migrating settings store from 2.0.28 → 2.0.30");
    if (config.get("welcomeScreenShown") === undefined) {
      config.set("welcomeScreenShown", false);
    }
  },
  "2.1.2": (colors) => {
    console.log("Repairing priority A selected color → 2.1.2");
    const selectedBackground = colors.get(
      "colors.attributes.priority.A.selected.background",
    );
    if (selectedBackground === "##B70025") {
      colors.set("colors.attributes.priority.A.selected.background", "#B70025");
    }
  },
  "2.1.3": (config) => {
    console.log("Migrating settings store from 2.1.2 → 2.1.3");
    const sorting = config.get("sorting");
    if (sorting.some((item) => item.value === "inprogress")) return;
    config.set("sorting", [
      ...sorting,
      { id: String(sorting.length + 1), value: "inprogress", invert: false },
    ]);
    config.set("accordionOpenState", [
      ...config.get("accordionOpenState"),
      false,
    ]);
  },
};

const rerenderDefinition = {
  sorting: true,
  files: true,
  showCompleted: true,
  showHidden: true,
  fileSorting: true,
  thresholdDateInTheFuture: true,
  dueDateInTheFuture: true,
  sortCompletedLast: true,
  notificationThreshold: true,
  showAttributesFromHiddenTodosInDrawer: true,
};

const silentSettingKeys = {
  windowDimensions: true,
  windowPosition: true,
  windowMaximized: true,
  drawerWidth: true,
};

function isOnlySilentSettingChange(oldValue, newValue) {
  const keys = new Set([...Object.keys(oldValue), ...Object.keys(newValue)]);
  let hasChanges = false;

  for (const key of keys) {
    if (JSON.stringify(newValue[key]) !== JSON.stringify(oldValue[key])) {
      if (!silentSettingKeys[key]) return false;
      hasChanges = true;
    }
  }
  return hasChanges;
}

function findChanges(oldValue, newValue) {
  const differences = {};

  for (const key in newValue) {
    if (JSON.stringify(newValue[key]) !== JSON.stringify(oldValue[key])) {
      differences[key] = {
        oldValue: oldValue[key],
        newValue: newValue[key],
      };
      if (rerenderDefinition[key]) {
        try {
          const requestedData = dataRequest(searchString);
          mainWindow!.webContents.send("requestData", requestedData);
        } catch (error) {
          if (error instanceof Error) HandleError(error);
        }
        return false;
      }
    }
  }
  return differences;
}

export const SettingsStore = new Store<SettingStore>({
  cwd: userDataDirectory,
  name: "config",
  defaults: {
    sorting: [
      ...defaultSorting,
      { id: "10", value: "inprogress", invert: false },
    ],
    accordionOpenState: [
      true,
      true,
      true,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
    ],
    files: [],
    appendCreationDate: false,
    showCompleted: true,
    showHidden: false,
    windowMaximized: false,
    fileSorting: false,
    convertRelativeToAbsoluteDates: true,
    thresholdDateInTheFuture: true,
    colorTheme: "system",
    shouldUseDarkColors: nativeTheme.shouldUseDarkColors,
    notificationsAllowed: true,
    notificationThreshold: 2,
    showFileTabs: true,
    isNavigationOpen: true,
    tray: false,
    zoom: 100,
    matomo: false,
    welcomeScreenShown: false,
    anonymousUserId: crypto.randomUUID(),
    dueDateInTheFuture: true,
    bulkTodoCreation: false,
    disableAnimations: false,
    useHumanFriendlyDates: false,
    // Same null the 2.0.10 migration writes; the type says string[] but null means "no prefixes".
    excludeLinesWithPrefix: null as unknown as string[],
    channel: distributionChannel(),
    weekStart: 1,
    chokidarOptions: {
      awaitWriteFinish: {
        stabilityThreshold: 100,
        pollInterval: 100,
      },
    },
    menuBarVisibility: true,
    compact: false,
    sortCompletedLast: false,
    invertTrayColor: false,
    startMinimized: false,
    enableSafeWrites: true,
    showAttributesFromHiddenTodosInDrawer: true,
  },
  migrations,
});

type FiltersStoreData = {
  attributes: Filters;
  hiddenCategories: string[];
};

let _filtersStore: Store<FiltersStoreData> | null = null;

function getFiltersStore(): Store<FiltersStoreData> {
  if (!_filtersStore) {
    _filtersStore = new Store<FiltersStoreData>({
      cwd: userDataDirectory,
      name: "filters",
      defaults: { attributes: {}, hiddenCategories: [] },
      migrations: {
        "2.0.19": (filters) => {
          console.log("Migrating filter store → 2.0.19");
          filters.set("attributes", {});
        },
        "2.0.28": (filters) => {
          console.log("Migrating filter store → 2.0.28: hiddenCategories");
          filters.set("hiddenCategories", []);
        },
      },
    });
  }
  return _filtersStore;
}

export const FiltersStore = {
  get: (key: string) => getFiltersStore().get(key),
  set: (key: string, value: unknown) => getFiltersStore().set(key, value),
};

type ColorsStoreData = { colors: typeof colorsData };

let _colorsStore: Store<ColorsStoreData> | null = null;

function getColorsStore(): Store<ColorsStoreData> {
  if (!_colorsStore) {
    _colorsStore = new Store<ColorsStoreData>({
      cwd: userDataDirectory,
      name: "colors",
      defaults: { colors: colorsData },
      migrations: {
        "2.0.26-rc.1": (colors) => {
          console.log("Creating colors store → 2.0.26");
          colors.set("colors", colorsData);
        },
        "2.0.26": (colors) => {
          console.log(
            "Updating colors store with new selected color structures → 2.0.26",
          );
          colors.set("colors", colorsData);
        },
        "2.1.2-rc.1": (colors) => {
          console.log(
            "Updating colors store with generic color defaults → 2.1.2-rc.1",
          );
          colors.set("colors", colorsData);
        },
      },
    });
  }
  return _colorsStore;
}

export const ColorsStore = {
  get: (key: string) => getColorsStore().get(key),
  set: (key: string, value: unknown) => getColorsStore().set(key, value),
};

let _notificationsStore: Store | null = null;

function getNotificationsStore(): Store {
  if (!_notificationsStore) {
    _notificationsStore = new Store({
      cwd: userDataDirectory,
      name: "notificationHashes",
    });
  }
  return _notificationsStore;
}

export const NotificationsStore = {
  get: (key: string) => getNotificationsStore().get(key),
  set: (key: string, value: unknown) => getNotificationsStore().set(key, value),
};

SettingsStore.onDidAnyChange((newValue, oldValue) => {
  try {
    if (mainWindow && mainWindow.webContents) {
      findChanges(oldValue, newValue);
      if (!isOnlySilentSettingChange(oldValue, newValue)) {
        mainWindow.webContents.send("settingsChanged", newValue);
      }
    } else {
      console.warn("The window is not available, skipping setting change.");
    }
  } catch (error) {
    if (error instanceof Error) HandleError(error);
  }
});

SettingsStore.onDidChange("files", (newValue) => {
  try {
    if (!newValue) return;

    createFileWatcher(newValue);
    UpdateTrayMenu();
  } catch (error) {
    if (error instanceof Error) HandleError(error);
  }
});

SettingsStore.onDidChange("colorTheme", (colorTheme) => {
  try {
    HandleTheme(colorTheme);
  } catch (error) {
    if (error instanceof Error) HandleError(error);
  }
});

SettingsStore.onDidChange("menuBarVisibility", (menuBarVisibility) => {
  try {
    mainWindow!.setMenuBarVisibility(menuBarVisibility!);
    mainWindow!.setAutoHideMenuBar(!menuBarVisibility);
  } catch (error) {
    if (error instanceof Error) HandleError(error);
  }
});

SettingsStore.onDidChange("tray", (v) => {
  try {
    if (v) CreateTray();
    else DestroyTray();
  } catch (error) {
    if (error instanceof Error) HandleError(error);
  }
});

SettingsStore.onDidChange("invertTrayColor", () => {
  try {
    UpdateTrayImage();
  } catch (error) {
    if (error instanceof Error) HandleError(error);
  }
});
