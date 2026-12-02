import React from "react";
import Link from "@mui/material/Link";
import FormControlLabel from "@mui/material/FormControlLabel";
import Switch from "@mui/material/Switch";
import HelpIcon from "@mui/icons-material/Help";
import { handleLinkClick } from "../Shared";

const { store } = window.api;

interface SettingToggleProps {
  settingName: string;
  checked?: boolean;
  label: string;
  help?: string;
  testId?: string;
}

const SettingToggle: React.FC<SettingToggleProps> = ({
  settingName,
  checked,
  label,
  help,
  testId,
}) => (
  <FormControlLabel
    control={
      <Switch
        data-testid={testId ?? `setting-toggle-${settingName}`}
        checked={checked}
        onChange={(event) => store.setConfig(settingName, event.target.checked)}
        name={settingName}
      />
    }
    label={
      help ? (
        <>
          {label}
          <Link onClick={(event) => handleLinkClick(event, help)}>
            <HelpIcon />
          </Link>
        </>
      ) : (
        label
      )
    }
  />
);

export default SettingToggle;
