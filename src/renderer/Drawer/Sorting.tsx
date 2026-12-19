import React, { useState, useEffect } from "react";
import FormGroup from "@mui/material/FormGroup";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemText from "@mui/material/ListItemText";
import IconButton from "@mui/material/IconButton";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import SortIcon from "@mui/icons-material/Sort";
import { translatedAttributes } from "../Shared";
import "./Sorting.scss";
import { SettingStore, Sorting } from "@sleek-types";
import { VisibleSettings } from "../Settings/Settings";
import SettingToggle from "../Settings/SettingToggle";
import { useTranslation } from "react-i18next";

const { store } = window.api;

interface DrawerSortingComponentProps {
  settings: SettingStore;
}

const visibleSettings: VisibleSettings = {
  fileSorting: {
    style: "toggle",
    rerender: true,
  },
  sortCompletedLast: {
    style: "toggle",
    rerender: true,
    dependsOn: ["fileSorting"],
  },
};

const DrawerSortingComponent: React.FC<DrawerSortingComponentProps> = ({
  settings,
}) => {
  const { t } = useTranslation();

  const translatedValues = translatedAttributes(t);

  // Drop entries without a known attribute as they would render with a blank
  // label. The effect below persists the cleaned list back to the config.
  const [accordionOrder, setAccordionOrder] = useState<Sorting[]>(
    settings.sorting.filter((item) => item.value in translatedValues),
  );

  const moveItem = (index: number, direction: "up" | "down"): void => {
    const newAccordionOrder = [...accordionOrder];
    const swapIndex = direction === "up" ? index - 1 : index + 1;
    if (swapIndex >= 0 && swapIndex < newAccordionOrder.length) {
      [newAccordionOrder[index], newAccordionOrder[swapIndex]] = [
        newAccordionOrder[swapIndex],
        newAccordionOrder[index],
      ];

      setAccordionOrder(newAccordionOrder);
    }
  };
  const toggleInvert = (index: number): void => {
    const newAccordionOrder = [...accordionOrder];
    newAccordionOrder[index].invert = !newAccordionOrder[index].invert;
    setAccordionOrder(newAccordionOrder);
  };

  useEffect(() => {
    store.setConfig("sorting", accordionOrder);
  }, [accordionOrder]);

  return (
    <div id="Sorting">
      <FormGroup>
        {Object.entries(visibleSettings).map(([settingName, settingValue]) => {
          // todo: this is a duplicate, must be improved
          if (settingValue.dependsOn) {
            for (let i = 0; i < settingValue.dependsOn.length; i++) {
              if (settings[settingValue.dependsOn[i]]) return null;
            }
          }
          return settingValue.style === "toggle" ? (
            <SettingToggle
              key={settingName}
              settingName={settingName}
              checked={settings[settingName]}
              label={t(`drawer.sorting.${settingName}`)}
            />
          ) : null;
        })}
      </FormGroup>
      {!settings.fileSorting && (
        <List>
          {accordionOrder.map((item: Sorting, index: number) => (
            <ListItem key={index}>
              <IconButton
                edge="end"
                aria-label="up"
                onClick={() => moveItem(index, "up")}
                disabled={index === 0}
              >
                <ArrowUpwardIcon />
              </IconButton>
              <IconButton
                edge="end"
                aria-label="down"
                onClick={() => moveItem(index, "down")}
                disabled={index === accordionOrder.length - 1}
              >
                <ArrowDownwardIcon />
              </IconButton>

              <ListItemText primary={translatedValues[item.value]} />

              <button
                onClick={() => toggleInvert(index)}
                data-testid={`drawer-sorting-draggable-list-item-${item.value}-invert`}
                aria-label={
                  item.invert ? t("sorting.descending") : t("sorting.ascending")
                }
              >
                {!item.invert ? <SortIcon className="invert" /> : <SortIcon />}
              </button>
            </ListItem>
          ))}
        </List>
      )}
    </div>
  );
};

export default DrawerSortingComponent;
