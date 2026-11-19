import React, { useEffect, useCallback, useRef } from "react";
import { SnackbarAction } from "@sleek-types";
import { useTranslation } from "react-i18next";
import {
  Attributes,
  Filters,
  HeadersObject,
  RequestedData,
  MainProcessResponse,
  SettingStore,
  TodoData,
  TodoObject,
} from "@sleek-types";
import { keepIfEqual } from "./Shared";

const { ipcRenderer } = window.api;

interface IpcComponentProps {
  setHeaders: React.Dispatch<React.SetStateAction<HeadersObject | null>>;
  setAttributes: React.Dispatch<React.SetStateAction<Attributes | null>>;
  setFilters: React.Dispatch<React.SetStateAction<Filters>>;
  setHiddenCategories: React.Dispatch<React.SetStateAction<string[]>>;
  setTodoData: React.Dispatch<React.SetStateAction<TodoData | null>>;
  setTodoObject: React.Dispatch<React.SetStateAction<TodoObject | null>>;
  setAttributeFields: React.Dispatch<React.SetStateAction<TodoObject | null>>;
  onNotification: React.Dispatch<SnackbarAction>;
  setSettings: React.Dispatch<React.SetStateAction<SettingStore>>;
  setIsSettingsOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const IpcComponent: React.FC<IpcComponentProps> = ({
  setHeaders,
  setAttributes,
  setFilters,
  setHiddenCategories,
  setTodoData,
  setTodoObject,
  setAttributeFields,
  onNotification,
  setSettings,
  setIsSettingsOpen,
}) => {
  const { t } = useTranslation();
  const tRef = useRef(t);

  useEffect(() => {
    tRef.current = t;
  }, [t]);

  const handleRequestedData = useCallback(
    (requestedData: RequestedData | null): void => {
      if (requestedData?.headers)
        setHeaders(keepIfEqual(requestedData.headers));
      if (requestedData?.attributes)
        setAttributes(keepIfEqual(requestedData.attributes));
      if (requestedData?.filters)
        setFilters(keepIfEqual(requestedData.filters));
      if (requestedData?.hiddenCategories)
        setHiddenCategories(keepIfEqual(requestedData.hiddenCategories));
      if (requestedData?.todoData)
        setTodoData(keepIfEqual(requestedData.todoData));
    },
    [setHeaders, setAttributes, setFilters, setHiddenCategories, setTodoData],
  );

  const handleUpdateAttributeFields = useCallback(
    (todoObject: TodoObject): void => {
      if (todoObject) {
        setAttributeFields(todoObject);
      }
    },
    [setAttributeFields],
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
          onNotification({
            type: "show",
            severity: "success",
            content: tRef.current(
              response.translationKey,
              response.translationParams,
            ),
          });
          break;
        case "archive":
          onNotification({
            type: "show",
            severity: "success",
            content: tRef.current(
              response.translationKey,
              response.translationParams,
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
      (todoObject: TodoObject) => setTodoObject(todoObject),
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
    setTodoObject,
    setSettings,
    setIsSettingsOpen,
  ]);

  return <></>;
};

export default IpcComponent;
