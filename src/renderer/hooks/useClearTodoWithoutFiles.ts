import { useEffect } from "react";
import type { Dispatch } from "react";
import { SettingStore, TodoDataAction } from "../../@types";

export function useClearTodoWithoutFiles(
  files: SettingStore["files"],
  onTodoData: Dispatch<TodoDataAction>,
): void {
  useEffect(() => {
    if (files?.length === 0) {
      onTodoData({ type: "clearTodoData" });
    }
  }, [files, onTodoData]);
}
