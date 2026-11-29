import React, { memo } from "react";
import Link from "@mui/material/Link";
import Badge from "@mui/material/Badge";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import DialogTitle from "@mui/material/DialogTitle";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Select from "@mui/material/Select";
import Switch from "@mui/material/Switch";
import Slider from "@mui/material/Slider";
import HelpIcon from "@mui/icons-material/Help";
import { useTranslation } from "react-i18next";
import LanguageSelector from "./LanguageSelector";
import { handleLinkClick } from "../Shared";
import "./Settings.scss";
import { SettingStore } from "../../@types";

const { store } = window.api;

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
                <FormControlLabel
                  key={settingName}
                  control={
                    <Switch
                      data-testid={`setting-toggle-${settingName}`}
                      checked={
                        (settings[
                          settingName as keyof SettingStore
                        ] as boolean) ?? false
                      }
                      onChange={(event) =>
                        store.setConfig(settingName, event.target.checked)
                      }
                      name={settingName}
                    />
                  }
                  label={
                    settingValue.help ? (
                      <>
                        {t(`settings.${settingName}`)}
                        <Link
                          onClick={(event) =>
                            handleLinkClick(event, settingValue.help!)
                          }
                        >
                          <HelpIcon />
                        </Link>
                      </>
                    ) : (
                      t(`settings.${settingName}`)
                    )
                  }
                />
              ) : settingValue.style === "select" ? (
                <FormControl key={settingName}>
                  <InputLabel>{t(`settings.${settingName}`)}</InputLabel>
                  {settingValue.help && (
                    <Badge
                      badgeContent={
                        <Link
                          onClick={(event) =>
                            handleLinkClick(event, settingValue.help!)
                          }
                        >
                          <HelpIcon />
                        </Link>
                      }
                    ></Badge>
                  )}
                  <Select
                    id={`settings-${settingName}`}
                    data-testid={`setting-select-${settingName}`}
                    className={settingName}
                    label={t(`settings.${settingName}`)}
                    value={settings[settingName as keyof SettingStore]}
                    onChange={(event) =>
                      store.setConfig(settingName, event.target.value)
                    }
                  >
                    {settingValue?.values?.map((value) => (
                      <MenuItem key={value} value={value}>
                        {t(`settings.${value}`)}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              ) : settingValue.style === "slider" ? (
                <FormControl key={settingName} sx={{ clear: "both" }}>
                  <label>
                    {t(`settings.${settingName}`)}
                    {settingValue.help ? (
                      <>
                        <Link
                          onClick={(event) =>
                            handleLinkClick(event, settingValue.help!)
                          }
                        >
                          <HelpIcon />
                        </Link>
                      </>
                    ) : null}
                  </label>
                  <Slider
                    id={settingName}
                    data-testid={`setting-slider-${settingName}`}
                    value={
                      settings[settingName as keyof SettingStore] as number
                    }
                    step={settingValue.step}
                    valueLabelDisplay="auto"
                    valueLabelFormat={(value: number): string =>
                      `${value}${settingValue.unitKey ? t(settingValue.unitKey) : (settingValue.unit ?? "")}`
                    }
                    min={settingValue.min}
                    max={settingValue.max}
                    onChange={(_, value: number | number[]) =>
                      store.setConfig(settingName, value)
                    }
                  />
                </FormControl>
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
