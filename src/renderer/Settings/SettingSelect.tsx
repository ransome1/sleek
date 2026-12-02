import React from "react";
import Link from "@mui/material/Link";
import Badge from "@mui/material/Badge";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import HelpIcon from "@mui/icons-material/Help";
import { useTranslation } from "react-i18next";
import { handleLinkClick } from "../Shared";

const { store } = window.api;

interface SettingSelectProps {
  settingName: string;
  value: unknown;
  values?: (string | number)[];
  help?: string;
}

const SettingSelect: React.FC<SettingSelectProps> = ({
  settingName,
  value,
  values,
  help,
}) => {
  const { t } = useTranslation();

  return (
    <FormControl>
      <InputLabel>{t(`settings.${settingName}`)}</InputLabel>
      {help && (
        <Badge
          badgeContent={
            <Link onClick={(event) => handleLinkClick(event, help)}>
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
        value={value}
        onChange={(event) => store.setConfig(settingName, event.target.value)}
      >
        {values?.map((optionValue) => (
          <MenuItem
            key={optionValue}
            value={optionValue}
            data-testid={`setting-option-${settingName}-${optionValue}`}
          >
            {t(`settings.${optionValue}`)}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
};

export default SettingSelect;
