import { useCallback, useEffect, useRef } from "react";
import type { Dispatch, SetStateAction } from "react";
import { useTranslation } from "react-i18next";
import type {
  SnackbarAction,
  TodoDataAction,
  TodoDialogAction,
} from "../../@types";
import type {
  MainProcessResponse,
  RequestedData,
  SettingStore,
  TodoObject,
} from "../../@types";

const { ipcRenderer } = window.api;

export interface UseIpcRendererProps {
  onTodoData: Dispatch<TodoDataAction>;
  onTodoDialog: Dispatch<TodoDialogAction>;
  onNotification: Dispatch<SnackbarAction>;
  setSettings: Dispatch<SetStateAction<SettingStore>>;
  setIsSettingsOpen: Dispatch<SetStateAction<boolean>>;
}

export function useIpcRenderer({
  onTodoData,
  onTodoDialog,
  onNotification,
  setSettings,
  setIsSettingsOpen,
}: UseIpcRendererProps): void {
  const { t } = useTranslation();
  const tRef = useRef(t);

  useEffect(() => {
    tRef.current = t;
  }, [t]);

  const handleRequestedData = useCallback(
    (requestedData: RequestedData | null): void => {
      onTodoData({ type: "received", requestedData });
    },
    [onTodoData],
  );

  const handleUpdateAttributeFields = useCallback(
    (todoObject: TodoObject): void => {
      if (todoObject) {
        onTodoDialog({
          type: "setAttributeFields",
          attributeFields: todoObject,
        });
      }
    },
    [onTodoDialog],
  );

  const handleResponse = useCallback(
    (response: MainProcessResponse | Error): void => {
      if (response instanceof Error) {
        onNotification({
          type: "show",
          severity: "error",
          content: response.message,
        });
        console.error(response);
        return;
      }

      switch (response.type) {
        case "rename":
          onNotification({
            type: "show",
            severity: "success",
            content: tRef.current("success.renameAttribute", {
              oldValue: response.oldValue,
              newValue: response.newValue,
              count: response.count,
            }),
          });
          break;
        case "delete":
          onNotification({
            type: "show",
            severity: "success",
            content: tRef.current("success.deleteAttribute", {
              value: response.value,
              count: response.count,
            }),
          });
          break;
        case "notFound":
          onNotification({
            type: "show",
            severity: "info",
            content: tRef.current("success.notFound", {
              value: response.value,
            }),
          });
          break;
        case "clipboard":
        case "move":
          onNotification({
            type: "show",
            severity: "success",
            content: tRef.current(
              response.translationKey,
              response.translationParams,
            ),
          });
          break;
        case "undo":
          onNotification({
            type: "show",
            severity: "success",
            content: tRef.current(response.translationKey),
          });
          break;
        case "archive":
          onNotification({
            type: "show",
            severity: "success",
            content: tRef.current(
              response.translationKey,
              response.translationParams ?? {},
            ),
          });
          break;
        case "fileTabs.removeFileSuccess":
          onNotification({
            type: "show",
            severity: "success",
            content: tRef.current("fileTabs.removeFileSuccess"),
          });
          break;
        default:
          console.warn("Unknown response type", response);
      }
    },
    [onNotification],
  );

  useEffect(() => {
    const unsubscribeRequestData = ipcRenderer.on(
      "requestData",
      handleRequestedData,
    );
    const unsubscribeUpdateAttributeFields = ipcRenderer.on(
      "updateAttributeFields",
      handleUpdateAttributeFields,
    );
    const unsubscribeUpdateTodoObject = ipcRenderer.on(
      "updateTodoObject",
      (todoObject: TodoObject) =>
        onTodoDialog({ type: "setTodoObject", todoObject }),
    );
    const unsubscribeResponse = ipcRenderer.on(
      "responseFromMainProcess",
      handleResponse,
    );
    const unsubscribeSettingsChanged = ipcRenderer.on(
      "settingsChanged",
      (settings: SettingStore) => setSettings(settings),
    );
    const unsubscribeIsSettingsOpen = ipcRenderer.on(
      "isSettingsOpen",
      (isSettingsOpen: boolean) => setIsSettingsOpen(isSettingsOpen),
    );
    return (): void => {
      unsubscribeRequestData();
      unsubscribeUpdateAttributeFields();
      unsubscribeUpdateTodoObject();
      unsubscribeResponse();
      unsubscribeSettingsChanged();
      unsubscribeIsSettingsOpen();
    };
  }, [
    handleResponse,
    handleRequestedData,
    handleUpdateAttributeFields,
    onTodoDialog,
    setSettings,
    setIsSettingsOpen,
  ]);
}
