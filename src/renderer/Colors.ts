import defaultColors from "../../resources/colors.json";

const { store } = window.api;

export type ColorTheme = "light" | "dark";

export interface PriorityColor {
  background: string;
  selected: {
    background: string;
  };
}

export interface AttributeColor {
  background: string;
  text: string;
  chip?: {
    background: string;
    text: string;
  };
  badge?: {
    background: string;
    text: string;
  };
  selected?: {
    text: string;
    background: string;
  };
}

export interface ChipColor {
  background: string;
  text: string;
}

export interface SemanticColors {
  primary: string;
  error: string;
  warning: string;
  success: string;
  notification: string;
  focus: string;
}

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceVariant: string;
  outline: string;
  outlineVariant: string;
  onSurface: string;
  onBackground: string;
  opacity: Opacity;
}

export interface Opacity {
  disabled: number;
  hover: number;
  focus: number;
}

export interface PomodoroThemeColors {
  text: string;
  background: string;
  selected: {
    text: string;
    background: string;
  };
}

export interface NavigationThemeColors {
  iconColor: string;
  hoverBackground: string;
}

export interface ColorPalette {
  semantic: SemanticColors;
  attributes: {
    priority: {
      A: PriorityColor;
      B: PriorityColor;
      C: PriorityColor;
    };
    pomodoro: {
      light: PomodoroThemeColors;
      dark: PomodoroThemeColors;
    };
    projects: { light: AttributeColor; dark: AttributeColor };
    contexts: { light: AttributeColor; dark: AttributeColor };
    due: { light: AttributeColor; dark: AttributeColor };
    t: { light: AttributeColor; dark: AttributeColor };
    "custom-tag": { light: AttributeColor; dark: AttributeColor };
    generic: { light: AttributeColor; dark: AttributeColor };
  };
  navigation: {
    logo: {
      start: string;
      end: string;
    };
    light: NavigationThemeColors;
    dark: NavigationThemeColors;
  };
  theme: {
    light: ThemeColors & { opacity: Opacity };
    dark: ThemeColors & { opacity: Opacity };
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Fill any value missing from the saved colors with the bundled default.
 * Saved values always win, so user customizations are kept.
 */
function mergeWithDefaults(defaults: unknown, saved: unknown): unknown {
  if (saved === undefined || saved === null) return defaults;
  if (!isPlainObject(defaults) || !isPlainObject(saved)) return saved;

  const merged: Record<string, unknown> = { ...defaults };
  Object.entries(saved).forEach(([key, value]) => {
    merged[key] = mergeWithDefaults(defaults[key], value);
  });
  return merged;
}

const storeColors = store.getColors("colors");
if (!storeColors) {
  console.log("Colors from store are undefined");
}
const colors = mergeWithDefaults(
  defaultColors,
  storeColors,
) as unknown as ColorPalette;

/**
 * Get all colors for a specific theme (light or dark)
 */
export function getThemeColors(theme: ColorTheme): ThemeColors {
  return colors.theme[theme];
}

/**
 * Get priority color by priority letter (A, B, C)
 */
export function getPriorityColor(priority: string): PriorityColor | undefined {
  return colors.attributes.priority[
    priority as keyof typeof colors.attributes.priority
  ];
}

/**
 * Get text and background colors for an attribute in a specific theme
 */
export function getAttributeColors(
  attribute: string,
  theme: ColorTheme,
): {
  text: string;
  background: string;
  selectedText?: string;
  selectedBackground?: string;
} | null {
  const attr = colors.attributes[attribute as keyof typeof colors.attributes];
  if (!attr) return null;

  const themeAttr = attr[theme];
  if (!themeAttr) return null;

  return {
    text: themeAttr.text,
    background: themeAttr.background,
    selectedText: themeAttr.selected?.text,
    selectedBackground: themeAttr.selected?.background,
  };
}

/**
 * Generate CSS custom properties (variables) for a theme
 * Returns a Record that can be applied to document.documentElement.style
 */
export function getCssVariables(theme: ColorTheme): Record<string, string> {
  const themeColors = colors.theme[theme];
  const pomodoroColors = colors.attributes.pomodoro[theme];
  const navigationColors = colors.navigation[theme];
  const vars: Record<string, string> = {};

  // Add theme colors
  Object.entries(themeColors).forEach(([key, value]) => {
    if (typeof value === "string") {
      vars[`--color-${key}`] = value;
    }
  });

  // Add semantic colors
  Object.entries(colors.semantic).forEach(([key, value]) => {
    vars[`--semantic-${key}`] = value;
  });

  // Add priority colors and their selected states
  Object.entries(colors.attributes.priority).forEach(([key, priorityColor]) => {
    vars[`--priority-${key}`] = priorityColor.background;
    vars[`--priority-${key}-selected`] = priorityColor.selected.background;

    // Add pomodoro colors for current theme
    vars["--pomodoro-text"] = pomodoroColors.text;
    vars["--pomodoro-bg"] = pomodoroColors.background;
    vars["--pomodoro-selected-text"] = pomodoroColors.selected.text;
    vars["--pomodoro-selected-bg"] = pomodoroColors.selected.background;
    vars["--pomodoro-badge-text"] = pomodoroColors.background;
    vars["--pomodoro-badge-bg"] = pomodoroColors.text;
  });

  // Add pomodoro colors for current theme

  // Add navigation colors for current theme
  vars["--navigation-icon-color"] = navigationColors.iconColor;
  vars["--navigation-hover-bg"] = navigationColors.hoverBackground;

  // Add attribute colors and their selected states
  Object.entries(colors.attributes).forEach(([attrName, attrThemes]) => {
    const prefix = `--attribute-${attrName}`;
    const themeAttr = attrThemes[theme];
    if (
      themeAttr &&
      typeof themeAttr === "object" &&
      "text" in themeAttr &&
      "background" in themeAttr
    ) {
      vars[`${prefix}-text`] = themeAttr.text;
      vars[`${prefix}-bg`] = themeAttr.background;
      if (themeAttr.selected) {
        vars[`${prefix}-selected-text`] = themeAttr.selected.text;
        vars[`${prefix}-selected-bg`] = themeAttr.selected.background;
      }
    }
  });

  // Add chip colors
  // Add chip colors from custom-tag attribute (fallback to generic for backwards compatibility)
  const customTagThemeColors =
    colors.attributes["custom-tag"]?.[theme] ||
    colors.attributes.generic?.[theme];

  // Explicitly set custom-tag CSS variables from fallback source
  if (customTagThemeColors) {
    vars["--attribute-custom-tag-text"] = customTagThemeColors.text;
    vars["--attribute-custom-tag-bg"] = customTagThemeColors.background;
  }

  if (themeColors?.opacity) {
    vars["--opacity-disabled"] = String(themeColors.opacity.disabled);
    vars["--opacity-hover"] = String(themeColors.opacity.hover);
    vars["--opacity-focus"] = String(themeColors.opacity.focus);
  }

  // Add chip colors from generic (used by Chip component)
  const genericThemeColors = colors.attributes.generic?.[theme];
  if (genericThemeColors && genericThemeColors.chip) {
    vars["--chip-bg"] = genericThemeColors.chip.background;
    vars["--chip-text"] = genericThemeColors.chip.text;
  }

  // Add badge colors from generic
  if (
    genericThemeColors &&
    "badge" in genericThemeColors &&
    genericThemeColors.badge
  ) {
    vars["--attribute-generic-badge-text"] = genericThemeColors.badge.text;
    vars["--attribute-generic-badge-bg"] = genericThemeColors.badge.background;
  } else {
    // Fallback badge colors if not defined
    vars["--attribute-generic-badge-text"] =
      theme === "dark" ? "#ffffff" : "#ccc";
    vars["--attribute-generic-badge-bg"] = "#5a5a5a";
  }

  // Add gradients
  vars["--gradient-logo-start"] = colors.navigation.logo.start;
  vars["--gradient-logo-end"] = colors.navigation.logo.end;

  return vars;
}

export default colors;
