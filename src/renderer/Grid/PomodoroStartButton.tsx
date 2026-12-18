import React from "react";
import { useTranslation } from "react-i18next";
import Tooltip from "@mui/material/Tooltip";
import AddAlarmIcon from "@mui/icons-material/AddAlarm";

const PomodoroStartButton: React.FC = () => {
  const { t } = useTranslation();

  return (
    <Tooltip title={t("pomodoro.startTimer")} arrow>
      <button
        className="pomodoro-start"
        type="button"
        aria-label={t("pomodoro.startTimer")}
        data-testid="datagrid-button-pm-start"
      >
        <AddAlarmIcon />
      </button>
    </Tooltip>
  );
};

export default PomodoroStartButton;
