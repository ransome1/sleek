import React, { useState, memo, useMemo, useEffect } from "react";
import Accordion from "@mui/material/Accordion";
import AccordionSummary from "@mui/material/AccordionSummary";
import AccordionDetails from "@mui/material/AccordionDetails";
import Link from "@mui/material/Link";
import HelpIcon from "@mui/icons-material/Help";
import Badge from "@mui/material/Badge";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { SnackbarAction } from "../../@types";
import PomodoroIcon from "../../../resources/pomodoro.svg?asset";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import VisibilityIcon from "@mui/icons-material/Visibility";
import AirIcon from "@mui/icons-material/Air";
import {
  HandleFilterSelect,
  attributeDisplayValue,
  friendlyDate,
  translatedAttributes,
  IsSelected,
  IsExcluded,
  handleLinkClick,
} from "../Shared";
import { useTranslation } from "react-i18next";
import { useAttributeContextMenu } from "../Shared/useAttributeContextMenu";
import "./Attributes.scss";
import {
  AttributeGroup,
  Attributes,
  Filters,
  AttributeKey,
  SettingStore,
  ContextMenu,
} from "@sleek-types";
import { i18n } from "../Settings/LanguageSelector";

const { store } = window.api;

const DATE_ATTRIBUTE_KEYS = ["due", "t", "completed", "created"];

interface DrawerAttributesComponentProps {
  settings: SettingStore;
  attributes: Attributes | null;
  filters: Filters | null;
  hiddenCategories: string[];
  setContextMenu: React.Dispatch<React.SetStateAction<ContextMenu | null>>;
  onNotification: React.Dispatch<SnackbarAction>;
}

// Merges raw attribute entries into display-ready buckets.
//
// For date attributes with useHumanFriendlyDates enabled, multiple ISO date
// values can collapse into one human label (e.g. "Today", "This Week").
// When that happens, counts are summed, notify uses OR, and hide uses AND
// (false wins — one visible todo makes the whole bucket visible).
//
// For non-date attributes, each raw value becomes its own bucket unchanged.
//
// Date buckets are sorted by recency (overdue → next month). All other
// attribute values were already sorted alphabetically by the main process.
function buildDisplayBuckets(
  attributeKey: AttributeKey,
  rawGroup: AttributeGroup,
  settings: SettingStore,
  t: typeof i18n.t,
): AttributeGroup {
  const isDate = DATE_ATTRIBUTE_KEYS.includes(attributeKey);
  const buckets: AttributeGroup = {};

  for (const [rawKey, entry] of Object.entries(rawGroup)) {
    const bucketNames =
      settings.useHumanFriendlyDates && isDate
        ? friendlyDate(rawKey, attributeKey, settings, t)
        : [rawKey];

    for (const bucketName of bucketNames) {
      if (!buckets[bucketName]) {
        buckets[bucketName] = {
          count: entry.count,
          notify: entry.notify,
          hide: entry.hide,
          value: [rawKey],
        };
      } else {
        buckets[bucketName].count += entry.count;
        buckets[bucketName].notify = buckets[bucketName].notify || entry.notify;
        // false wins: one visible todo in the bucket makes the whole bucket visible
        buckets[bucketName].hide = buckets[bucketName].hide && entry.hide;
        buckets[bucketName].value.push(rawKey);
      }
    }
  }

  // Sort date buckets by recency. Non-date buckets are already alphabetically
  // sorted by the main process and their order is preserved here.
  if (isDate) {
    const dateSortOrder: string[] = [
      t("drawer.attributes.overdue"),
      t("drawer.attributes.elapsed"),
      t("drawer.attributes.lastWeek"),
      t("drawer.attributes.yesterday"),
      t("drawer.attributes.today"),
      t("drawer.attributes.tomorrow"),
      t("drawer.attributes.thisWeek"),
      t("drawer.attributes.nextWeek"),
      t("drawer.attributes.thisMonth"),
      t("drawer.attributes.nextMonth"),
    ];
    return Object.fromEntries(
      Object.entries(buckets).sort(([a], [b]) => {
        const indexA = dateSortOrder.indexOf(a);
        const indexB = dateSortOrder.indexOf(b);
        return (
          (indexA !== -1 ? indexA : Number.MAX_SAFE_INTEGER) -
          (indexB !== -1 ? indexB : Number.MAX_SAFE_INTEGER)
        );
      }),
    );
  }

  return buckets;
}

const DrawerAttributesComponent: React.FC<DrawerAttributesComponentProps> =
  memo(
    ({
      settings,
      attributes,
      filters,
      hiddenCategories: hiddenCategoriesProp,
      setContextMenu,
      onNotification,
    }) => {
      const [hiddenCategories, setHiddenCategories] =
        useState<string[]>(hiddenCategoriesProp);

      const { t } = useTranslation();

      useEffect(() => {
        setHiddenCategories(hiddenCategoriesProp);
      }, [hiddenCategoriesProp]);

      const isAttributesEmpty = useMemo(() => {
        if (!attributes) return true;

        // Check if all attribute groups are completely empty
        const allGroupsEmpty = Object.values(attributes).every(
          (group) => Object.keys(group).length === 0,
        );
        if (allGroupsEmpty) return true;

        // Check if all attributes are hidden by the render guard
        // An attribute is visible if: hide=false OR the setting allows showing h:1 attributes
        const anyVisibleAttribute = Object.values(attributes).some((group) =>
          Object.values(group).some(
            (attribute) =>
              !attribute.hide || settings.showAttributesFromHiddenTodosInDrawer,
          ),
        );
        return !anyVisibleAttribute;
      }, [attributes, settings.showAttributesFromHiddenTodosInDrawer]);

      const handleAccordionToggle = (
        index: number,
        event: React.SyntheticEvent,
      ): void => {
        // Clicks on the eye icon bubble up so analytics can see them, but must not toggle the accordion
        if (
          event.target instanceof Element &&
          event.target.closest(".visibility-toggle")
        ) {
          return;
        }
        // Spread to avoid mutating the settings object in place
        const updated = [...settings.accordionOpenState];
        updated[index] = !updated[index];
        store.setConfig("accordionOpenState", updated);
      };

      const handleCategoryVisibilityToggle = (
        categoryKey: AttributeKey,
      ): void => {
        const isHidden = hiddenCategories.includes(categoryKey);

        if (!isHidden) {
          // Hiding: clear active filters for this category
          const currentAttributes =
            (store.getFilters("attributes") as Filters) ?? {};
          delete currentAttributes[categoryKey];
          store.setFilters("attributes", currentAttributes);
          // Add to hidden list
          const updated = [...hiddenCategories, categoryKey];
          store.setFilters("hiddenCategories", updated);
          setHiddenCategories(updated);
        } else {
          // Showing: remove from hidden list
          const updated = hiddenCategories.filter((k) => k !== categoryKey);
          store.setFilters("hiddenCategories", updated);
          setHiddenCategories(updated);
        }
      };

      const { handleContextMenu } = useAttributeContextMenu({
        type: "drawer-attribute",
        setContextMenu,
        settings,
        onNotification,
      });

      const renderFilterChips = (
        categoryKey: AttributeKey,
        buckets: AttributeGroup,
      ) => {
        return Object.entries(buckets).map(
          ([bucketName, attribute], childIndex) => {
            if (
              attribute.hide &&
              !settings.showAttributesFromHiddenTodosInDrawer
            )
              return null;

            const excluded = IsExcluded(attribute, filters);
            const selected = IsSelected(categoryKey, filters, attribute.value);
            const isCategoryHidden = hiddenCategories.includes(categoryKey);
            const disabled = attribute.count === 0 || isCategoryHidden;
            // groupedName is only set when multiple raw dates collapsed into one bucket label
            const groupedName = attribute.value.length > 1 ? bucketName : null;

            return (
              <div
                key={`${categoryKey}-${bucketName}-${childIndex}`}
                data-todotxt-attribute={categoryKey}
                data-todotxt-value={bucketName}
                onContextMenu={(event) =>
                  handleContextMenu(event, bucketName, categoryKey)
                }
                className={`filter ${selected ? "selected" : ""} ${excluded ? "excluded" : ""}`}
              >
                <Badge
                  badgeContent={
                    attribute.count > 0 ? (
                      <span
                        data-testid={`drawer-button-exclude-${categoryKey}`}
                        onClick={() => {
                          HandleFilterSelect(
                            categoryKey,
                            attribute.value,
                            filters,
                            true,
                            groupedName,
                          );
                        }}
                      >
                        <span className="badge-count">{attribute.count}</span>
                        <VisibilityOffIcon className="badge-hide-icon" />
                      </span>
                    ) : null
                  }
                  className={attribute.notify ? "notify" : undefined}
                >
                  <button
                    data-testid={`drawer-button-${categoryKey}`}
                    onClick={
                      disabled
                        ? undefined
                        : () =>
                            HandleFilterSelect(
                              categoryKey,
                              attribute.value,
                              filters,
                              false,
                              groupedName,
                            )
                    }
                    disabled={disabled}
                    className={categoryKey === "pm" ? "pomodoro" : undefined}
                  >
                    {categoryKey === "pm" && (
                      <img src={PomodoroIcon} alt="Pomodoro" />
                    )}
                    {attributeDisplayValue(bucketName, categoryKey)}
                  </button>
                </Badge>
                {excluded && (
                  <div
                    data-todotxt-attribute={categoryKey}
                    data-todotxt-value={bucketName}
                    data-testid={`drawer-button-unexclude-${categoryKey}`}
                    className="overlay"
                    onClick={() =>
                      HandleFilterSelect(
                        categoryKey,
                        attribute.value,
                        filters,
                        true,
                        groupedName,
                      )
                    }
                  >
                    <VisibilityOffIcon />
                  </div>
                )}
              </div>
            );
          },
        );
      };

      return (
        <div id="Attributes">
          {!isAttributesEmpty && attributes ? (
            Object.keys(attributes).map((catKey, index) => {
              const categoryKey = catKey as AttributeKey;
              const buckets = buildDisplayBuckets(
                categoryKey,
                attributes[categoryKey],
                settings,
                t,
              );
              // Don't render the accordion if there are no entries at all,
              // or if every entry is hidden (respects showAttributesFromHiddenTodosInDrawer setting).
              const hasEntries = Object.keys(buckets).length > 0;
              const hasVisibleEntries = Object.values(buckets).some(
                (attribute) =>
                  !attribute.hide ||
                  settings.showAttributesFromHiddenTodosInDrawer,
              );
              if (!hasEntries || !hasVisibleEntries) return null;

              const hasNotification =
                categoryKey === "due" &&
                Object.values(buckets).some((attribute) => attribute.notify);

              return (
                <Accordion
                  key={index}
                  expanded={settings.accordionOpenState[index]}
                  onChange={(event) => handleAccordionToggle(index, event)}
                >
                  <AccordionSummary
                    expandIcon={<ExpandMoreIcon />}
                    data-testid={`drawer-attributes-summary-${categoryKey}`}
                  >
                    <div
                      onClick={() =>
                        handleCategoryVisibilityToggle(categoryKey)
                      }
                      data-testid={`drawer-attributes-visibility-toggle-${categoryKey}`}
                      className={`visibility-toggle ${
                        hiddenCategories.includes(categoryKey) ? "hidden" : ""
                      }`}
                    >
                      {hiddenCategories.includes(categoryKey) ? (
                        <VisibilityOffIcon />
                      ) : (
                        <VisibilityIcon />
                      )}
                    </div>
                    <Badge
                      variant="dot"
                      invisible={!hasNotification}
                      data-testid={`drawer-attributes-accordion-${categoryKey}`}
                      className={
                        hiddenCategories.includes(categoryKey) ? "hidden" : ""
                      }
                    >
                      {translatedAttributes(t)[categoryKey]}
                    </Badge>
                  </AccordionSummary>
                  <AccordionDetails>
                    {renderFilterChips(categoryKey, buckets)}
                  </AccordionDetails>
                </Accordion>
              );
            })
          ) : (
            <div className="placeholder">
              <AirIcon />
              <br />
              {t("drawer.attributes.noAttributesAvailable")}
              <Link
                onClick={(event) =>
                  handleLinkClick(
                    event,
                    "https://github.com/ransome1/sleek/wiki/Available-todo.txt-attributes-and-extensions",
                  )
                }
              >
                <HelpIcon />
              </Link>
            </div>
          )}
        </div>
      );
    },
  );

DrawerAttributesComponent.displayName = "DrawerAttributesComponent";

export default DrawerAttributesComponent;
