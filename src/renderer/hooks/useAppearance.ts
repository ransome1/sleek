import { useEffect, useMemo } from "react";
import { createTheme, Theme } from "@mui/material/styles";
import { dark, light, BORDER_RADIUS } from "../Themes";
import { getCssVariables } from "../Colors";
import { SettingStore } from "../../@types";

export function createAppTheme(
  shouldUseDarkColors: boolean,
  zoom: number,
): Theme {
  return createTheme({
    ...(shouldUseDarkColors ? dark : light),
    typography: {
      fontFamily: "Helvetica, Arial, sans-serif",
      fontSize: Math.round(14 * (zoom / 100)),
    },
  });
}

export function useAppearance(settings: SettingStore): Theme {
  const { shouldUseDarkColors, zoom, compact, disableAnimations } = settings;

  const theme = useMemo(
    () => createAppTheme(shouldUseDarkColors, zoom),
    [shouldUseDarkColors, zoom],
  );

  useEffect(() => {
    const themeMode = shouldUseDarkColors ? "dark" : "light";
    const vars = getCssVariables(themeMode);
    Object.entries(vars).forEach(([key, value]) => {
      document.documentElement.style.setProperty(key, value);
    });
    document.documentElement.style.setProperty("--radius", BORDER_RADIUS);
  }, [shouldUseDarkColors]);

  useEffect(() => {
    document.body.classList.toggle("disableAnimations", disableAnimations);
    document.body.classList.toggle("compact", compact);
    document.body.classList.toggle("dark", shouldUseDarkColors);
    document.body.classList.toggle("light", !shouldUseDarkColors);

    return () => {
      document.body.classList.remove(
        "dark",
        "light",
        "compact",
        "disableAnimations",
      );
    };
  }, [shouldUseDarkColors, compact, disableAnimations]);

  return theme;
}
