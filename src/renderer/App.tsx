import { useEffect, useState, useRef, JSX, useReducer } from "react";
import { ThemeProvider } from "@mui/material/styles";
import MatomoComponent from "./Matomo";
import CssBaseline from "@mui/material/CssBaseline";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import { snackbarReducer, initialSnackbarState } from "./hooks/useAppState";
import { useAppearance } from "./hooks/useAppearance";
import { useLanguage } from "./hooks/useLanguage";
import { useClearTodoWithoutFiles } from "./hooks/useClearTodoWithoutFiles";
import { useIpcRenderer } from "./hooks/useIpcRenderer";
import { useTodoData } from "./hooks/useTodoData";
import { useTodoDialog } from "./hooks/useTodoDialog";
import { useUndo } from "./hooks/useUndo";
import { parsePomodoroDuration } from "./Pomodoro/pomodoroDuration";

import NavigationComponent from "./Navigation";
import GridComponent from "./Grid/Grid";
import SplashScreen from "./SplashScreen";
import WelcomeScreen from "./WelcomeScreen";
import FileTabs from "./Header/FileTabs";
import DrawerComponent from "./Drawer/Drawer";
import SearchComponent from "./Header/Search/Search";
import DialogComponent from "./Dialog/Dialog";
import Archive from "./Archive";
import HeaderComponent from "./Header/Header";
import ContextMenu from "./ContextMenu";
import { I18nextProvider } from "react-i18next";
import { i18n } from "./Settings/LanguageSelector";
import Settings from "./Settings/Settings";
import Prompt from "./Prompt";
import PomodoroOverlay from "./Pomodoro/PomodoroOverlay";
import { PomodoroOverlayContext, usePomodoro } from "./Pomodoro/usePomodoro";
import "./App.scss";
import "./Buttons.scss";
import "./Form.scss";
import {
  ContextMenu as ContextMenuType,
  PromptItem,
  SettingStore,
} from "../@types";

const { store, ipcRenderer } = window.api;

const App = (): JSX.Element => {
  const [settings, setSettings] = useState<SettingStore>(() =>
    store.getConfig(),
  );
  const [snackbar, dispatchSnackbar] = useReducer(
    snackbarReducer,
    initialSnackbarState,
  );
  const [searchString, setSearchString] = useState<string>("");
  const [todoDialogState, dispatchTodoDialog] = useTodoDialog();
  const { dialogOpen, todoObject, attributeFields } = todoDialogState;
  const [todoState, dispatchTodoData] = useTodoData();
  const { headers, attributes, filters, hiddenCategories, todoData } =
    todoState;
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuType | null>(null);
  const [promptItem, setPromptItem] = useState<PromptItem | null>(null);
  const [welcomeScreenShown, setWelcomeScreenShown] = useState<boolean>(
    settings.welcomeScreenShown ?? false,
  );
  const {
    pomodoroTodo,
    pomodoroOverlayValue,
    isPomodoroPromptOpen,
    handlePomodoroEscape,
  } = usePomodoro({ promptItem, setPromptItem });
  const theme = useAppearance(settings);
  const searchFieldRef = useRef<HTMLInputElement>(null);

  useIpcRenderer({
    onTodoData: dispatchTodoData,
    onTodoDialog: dispatchTodoDialog,
    onNotification: dispatchSnackbar,
    setSettings,
    setIsSettingsOpen,
  });
  useUndo();
  useLanguage(settings.language);
  useClearTodoWithoutFiles(settings.files, dispatchTodoData);

  useEffect(() => {
    ipcRenderer.send("requestData");
  }, []);

  useEffect(() => {
    setWelcomeScreenShown(settings.welcomeScreenShown ?? false);
  }, [settings.welcomeScreenShown]);

  return (
    <>
      <MatomoComponent settings={settings} />
      {!welcomeScreenShown && (
        <WelcomeScreen
          onComplete={(allowAnalytics: boolean) => {
            store.setConfig("welcomeScreenShown", true);
            store.setConfig("matomo", allowAnalytics);
            setWelcomeScreenShown(true);
          }}
        />
      )}
      <I18nextProvider i18n={i18n}>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <div
            className={`flexContainer ${settings?.isNavigationOpen ? "" : "hideNavigation"}`}
          >
            <NavigationComponent
              onTodoDialog={dispatchTodoDialog}
              settings={settings}
              setIsSettingsOpen={setIsSettingsOpen}
              headers={headers}
            />
            {settings?.files?.length > 0 && (
              <DrawerComponent
                settings={settings}
                attributes={attributes}
                filters={filters}
                hiddenCategories={hiddenCategories}
                searchFieldRef={searchFieldRef}
                setContextMenu={setContextMenu}
                onNotification={dispatchSnackbar}
              />
            )}
            <div className="flexItems">
              {settings.files?.length > 0 && (
                <>
                  {settings.showFileTabs ? (
                    <FileTabs
                      settings={settings}
                      setContextMenu={setContextMenu}
                    />
                  ) : null}
                  {headers && headers.availableObjects > 0 && (
                    <>
                      <SearchComponent
                        headers={headers}
                        searchString={searchString}
                        setSearchString={setSearchString}
                        settings={settings}
                        searchFieldRef={searchFieldRef}
                        setPromptItem={setPromptItem}
                      />
                      <HeaderComponent
                        settings={settings}
                        searchFieldRef={searchFieldRef}
                      />
                    </>
                  )}
                </>
              )}
              {todoData && headers && headers.availableObjects > 0 && (
                <PomodoroOverlayContext.Provider value={pomodoroOverlayValue}>
                  <GridComponent
                    todoData={todoData}
                    filters={filters}
                    onTodoDialog={dispatchTodoDialog}
                    setContextMenu={setContextMenu}
                    setPromptItem={setPromptItem}
                    onNotification={dispatchSnackbar}
                    settings={settings}
                    headers={headers}
                    searchString={searchString}
                  />
                </PomodoroOverlayContext.Provider>
              )}
              {headers && (
                <SplashScreen
                  onTodoDialog={dispatchTodoDialog}
                  headers={headers}
                  settings={settings}
                />
              )}
            </div>
          </div>
          {pomodoroTodo !== null && (
            <PomodoroOverlay
              key={pomodoroTodo.lineNumber}
              todoObject={pomodoroTodo}
              durationSeconds={parsePomodoroDuration(settings.pomodoroDuration)}
              isPromptOpen={isPomodoroPromptOpen}
              onEscape={handlePomodoroEscape}
            />
          )}
          {dialogOpen ? (
            <DialogComponent
              todoObject={todoObject}
              onTodoDialog={dispatchTodoDialog}
              dialogOpen={dialogOpen}
              attributes={attributes}
              attributeFields={attributeFields}
              onNotification={dispatchSnackbar}
              settings={settings}
            />
          ) : null}
          <Settings
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
            settings={settings}
          />
          {contextMenu && (
            <ContextMenu
              contextMenu={contextMenu}
              setContextMenu={setContextMenu}
              setPromptItem={setPromptItem}
            />
          )}
          <Snackbar
            open={snackbar.open}
            onClose={() => dispatchSnackbar({ type: "close" })}
            autoHideDuration={3000}
          >
            <Alert
              severity={snackbar.severity}
              data-testid={`snackbar-${snackbar.severity}`}
            >
              {snackbar.content}
            </Alert>
          </Snackbar>
          {settings?.files?.length > 0 && (
            <Archive setPromptItem={setPromptItem} />
          )}
          {promptItem && (
            <Prompt
              open={true}
              onClose={() => setPromptItem(null)}
              promptItem={promptItem}
              setPromptItem={setPromptItem}
              setContextMenu={setContextMenu}
            />
          )}
        </ThemeProvider>
      </I18nextProvider>
    </>
  );
};

export default App;
