import React, { memo } from "react";
import DialogTitle from "@mui/material/DialogTitle";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import { useTranslation } from "react-i18next";
import LanguageSelector from "./LanguageSelector";
import SettingToggle from "./SettingToggle";
import SettingSlider from "./SettingSlider";
import SettingSelect from "./SettingSelect";
import "./Settings.scss";
import { SettingStore } from "../../@types";

export interface VisibleSettings {
  [k: string]: {
    style: "toggle" | "slider" | "select";
    help?: string;
    dependsOn?: string[];
    min?: number;
    max?: number;
    unit?: string;
    unitKey?: string;
    step?: number;
    values?: (string | number)[];
    rerender?: boolean;
  };
}

const visibleSettings: VisibleSettings = {
  appendCreationDate: {
    style: "toggle",
  },
  convertRelativeToAbsoluteDates: {
    style: "toggle",
  },
  useHumanFriendlyDates: {
    style: "toggle",
    help: "https://github.com/ransome1/sleek/wiki/Human-friendly-dates",
  },
  tray: {
    style: "toggle",
  },
  invertTrayColor: {
    style: "toggle",
    dependsOn: ["tray"],
  },
  enableSafeWrites: {
    style: "toggle",
    help: "https://github.com/ransome1/sleek/wiki/Safe-writes",
  },
  startMinimized: {
    style: "toggle",
    dependsOn: ["tray"],
  },
  menuBarVisibility: {
    style: "toggle",
  },
  bulkTodoCreation: {
    style: "toggle",
    help: "https://github.com/ransome1/sleek/wiki/Multi%E2%80%90line-text-field#bulk-todo-creation",
  },
  matomo: {
    style: "toggle",
    help: "https://github.com/ransome1/sleek/blob/main/PRIVACY.md",
  },
  disableAnimations: {
    style: "toggle",
  },
  compact: {
    style: "toggle",
  },
  notificationsAllowed: {
    style: "toggle",
  },
  notificationThreshold: {
    style: "slider",
    min: 0,
    max: 10,
    unitKey: "settings.days",
    step: 1,
    help: "https://github.com/ransome1/sleek/wiki/Notifications-and-badges#notification-threshold",
  },
  zoom: {
    style: "slider",
    min: 50,
    max: 150,
    unit: "%",
    step: 10,
  },
  colorTheme: {
    style: "select",
    values: ["system", "light", "dark"],
  },
  weekStart: {
    style: "select",
    values: [1, 6, 0],
  },
};

interface SettingsComponentProps {
  isOpen: boolean;
  onClose: () => void;
  settings: SettingStore;
}

const SettingsComponent: React.FC<SettingsComponentProps> = memo(
  ({ isOpen, onClose, settings }) => {
    const { t } = useTranslation();

    return (
      <Dialog id="DialogSettingsComponent" open={isOpen} onClose={onClose}>
        <DialogTitle>{t("settings")}</DialogTitle>
        <DialogContent>
          {Object.entries(visibleSettings).map(
            ([settingName, settingValue]) => {
              if (
                navigator.platform.startsWith("Mac") &&
                settingName === "menuBarVisibility"
              ) {
                return null;
              }

              if (settingValue.dependsOn) {
                for (let i = 0; i < settingValue.dependsOn.length; i++) {
                  if (!settings[settingValue.dependsOn[i]]) return null;
                }
              }

              return settingValue.style === "toggle" ? (
                <SettingToggle
                  key={settingName}
                  settingName={settingName}
                  checked={
                    (settings[settingName as keyof SettingStore] as boolean) ??
                    false
                  }
                  label={t(`settings.${settingName}`)}
                  help={settingValue.help}
                  testId={`setting-toggle-${settingName}`}
                />
              ) : settingValue.style === "select" ? (
                <SettingSelect
                  key={settingName}
                  settingName={settingName}
                  value={settings[settingName as keyof SettingStore]}
                  values={settingValue.values}
                  help={settingValue.help}
                />
              ) : settingValue.style === "slider" ? (
                <SettingSlider
                  key={settingName}
                  settingName={settingName}
                  value={settings[settingName as keyof SettingStore] as number}
                  min={settingValue.min}
                  max={settingValue.max}
                  step={settingValue.step}
                  unit={settingValue.unit}
                  unitKey={settingValue.unitKey}
                  help={settingValue.help}
                />
              ) : null;
            },
          )}
          <LanguageSelector settings={settings} />
        </DialogContent>
        <DialogActions>
          <button onClick={onClose} data-testid="dialog-setting-button-close">
            {t("close")}
          </button>
        </DialogActions>
      </Dialog>
    );
  },
);

SettingsComponent.displayName = "SettingsComponent";

export default SettingsComponent;
