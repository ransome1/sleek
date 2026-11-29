import React from "react";
import FormGroup from "@mui/material/FormGroup";
import { useTranslation } from "react-i18next";
import "./Filters.scss";
import SettingToggle from "../Settings/SettingToggle";
import { VisibleSettings } from "../Settings/Settings";
import { SettingStore } from "@sleek-types";

const visibleSettings: VisibleSettings = {
  showCompleted: {
    style: "toggle",
    rerender: true,
  },
  showHidden: {
    style: "toggle",
    rerender: true,
    help: "https://github.com/ransome1/sleek/wiki/Hidden-todos-(h:)",
  },
  showAttributesFromHiddenTodosInDrawer: {
    style: "toggle",
    rerender: true,
  },
  thresholdDateInTheFuture: {
    style: "toggle",
    rerender: true,
  },
  dueDateInTheFuture: {
    style: "toggle",
    rerender: true,
  },
};

interface DrawerFiltersComponentProps {
  settings: SettingStore;
}

const DrawerFiltersComponent: React.FC<DrawerFiltersComponentProps> = ({
  settings,
}) => {
  const { t } = useTranslation();
  return (
    <div id="Filters">
      <FormGroup>
        {Object.entries(visibleSettings).map(([settingName, settingValue]) =>
          settingValue.style === "toggle" ? (
            <SettingToggle
              key={settingName}
              settingName={settingName}
              checked={!!settings[settingName as keyof SettingStore]}
              label={t(`drawer.filters.${settingName}`)}
              help={settingValue.help}
              testId={`setting-toggle-${settingName}`}
            />
          ) : null,
        )}
      </FormGroup>
    </div>
  );
};

export default DrawerFiltersComponent;
