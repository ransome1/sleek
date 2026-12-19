import React, { useContext } from "react";
import { useTranslation } from "react-i18next";
import Tooltip from "@mui/material/Tooltip";
import AlarmOnIcon from "@mui/icons-material/AlarmOn";
import { TodoObject } from "@sleek-types";
import { PomodoroOverlayContext } from "../Pomodoro/usePomodoro";

interface PomodoroStartButtonProps {
  todoObject: TodoObject;
}

const PomodoroStartButton: React.FC<PomodoroStartButtonProps> = ({
  todoObject,
}) => {
  const { t } = useTranslation();
  const { openOverlay } = useContext(PomodoroOverlayContext);

  return (
    <Tooltip title={t("pomodoro.startTimer")} arrow>
      <button
        className="pomodoro-start"
        type="button"
        onClick={() => openOverlay(todoObject)}
        aria-label={t("pomodoro.startTimer")}
        data-testid="datagrid-button-pm-start"
      >
        <AlarmOnIcon />
      </button>
    </Tooltip>
  );
};

export default PomodoroStartButton;
