import { ChokidarOptions } from "chokidar";
import { AttributeKey, File } from ".";

export interface Sorting {
  value: AttributeKey;
  invert: boolean;
}

export interface SettingStore {
  appendCreationDate: boolean;
  convertRelativeToAbsoluteDates: boolean;
  useHumanFriendlyDates: boolean;
  bulkTodoCreation: boolean;
  weekStart: 1 | 6 | 0;
  language: string;

  tray: boolean;
  invertTrayColor: boolean;
  startMinimized: boolean;

  notificationsAllowed: boolean;
  notificationThreshold: number;

  colorTheme: "system" | "light" | "dark";
  menuBarVisibility: boolean;
  disableAnimations: boolean;
  compact: boolean;
  zoom: number;
  matomo: boolean;
  welcomeScreenShown: boolean;

  showCompleted: boolean;
  showHidden: boolean;
  showAttributesFromHiddenTodosInDrawer: boolean;
  fileSorting: boolean;
  sortCompletedLast: boolean;
  dueDateInTheFuture: boolean;
  thresholdDateInTheFuture: boolean;
  enableSafeWrites: boolean;
  undoHistoryLimit: number;
  pomodoroDuration: string;

  files: File[];
  sorting: Sorting[];
  windowDimensions: {
    width: number;
    height: number;
  } | null;
  windowMaximized: boolean;
  windowPosition: {
    x: number;
    y: number;
  } | null;
  isDrawerOpen: boolean;
  isNavigationOpen: boolean;
  isSearchOpen: boolean;
  accordionOpenState: boolean[];
  showFileTabs: boolean;
  shouldUseDarkColors: boolean;
  customStylesPath: string;
  excludeLinesWithPrefix: string[];
  chokidarOptions: ChokidarOptions;

  channel: string;
  anonymousUserId: string;
}
