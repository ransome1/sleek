import React from "react";
import Link from "@mui/material/Link";
import FormControl from "@mui/material/FormControl";
import Slider from "@mui/material/Slider";
import HelpIcon from "@mui/icons-material/Help";
import { useTranslation } from "react-i18next";
import { handleLinkClick } from "../Shared";

const { store } = window.api;

interface SettingSliderProps {
  settingName: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  unitKey?: string;
  help?: string;
}

const SettingSlider: React.FC<SettingSliderProps> = ({
  settingName,
  value,
  min,
  max,
  step,
  unit,
  unitKey,
  help,
}) => {
  const { t } = useTranslation();

  return (
    <FormControl sx={{ clear: "both" }}>
      <label>
        {t(`settings.${settingName}`)}
        {help ? (
          <>
            <Link onClick={(event) => handleLinkClick(event, help)}>
              <HelpIcon />
            </Link>
          </>
        ) : null}
      </label>
      <Slider
        id={settingName}
        data-testid={`setting-slider-${settingName}`}
        value={value}
        step={step}
        valueLabelDisplay="auto"
        valueLabelFormat={(value: number): string =>
          `${value}${unitKey ? t(unitKey) : (unit ?? "")}`
        }
        min={min}
        max={max}
        onChange={(_, value: number | number[]) =>
          store.setConfig(settingName, value)
        }
      />
    </FormControl>
  );
};

export default SettingSlider;
