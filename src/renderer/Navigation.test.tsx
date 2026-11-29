import { fireEvent, render } from "@testing-library/react";
import NavigationComponent from "./Navigation";
import { SettingStore } from "@sleek-types";

const { ipcRenderer } = window.api;

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const createSettings = (overrides: Partial<SettingStore> = {}): SettingStore =>
  ({
    files: [{ name: "todo.txt" }],
    isDrawerOpen: false,
    isNavigationOpen: true,
    ...overrides,
  }) as unknown as SettingStore;

const renderNavigation = (
  settings: SettingStore = createSettings(),
  onTodoDialog = vi.fn(),
) =>
  render(
    <NavigationComponent
      setIsSettingsOpen={vi.fn()}
      onTodoDialog={onTodoDialog}
      settings={settings}
      headers={null}
    />,
  );

describe("Navigation", () => {
  let originalOn: typeof ipcRenderer.on;

  beforeEach(() => {
    originalOn = ipcRenderer.on;
    ipcRenderer.on = vi.fn(() => vi.fn());
  });

  afterEach(() => {
    ipcRenderer.on = originalOn;
    vi.clearAllMocks();
  });

  it("should dispatch open with a null todoObject when the add button is clicked", () => {
    const onTodoDialog = vi.fn();
    const { getByTestId } = renderNavigation(createSettings(), onTodoDialog);

    fireEvent.click(getByTestId("navigation-button-add-todo"));

    expect(onTodoDialog).toHaveBeenCalledTimes(1);
    expect(onTodoDialog).toHaveBeenCalledWith({
      type: "open",
      todoObject: null,
    });
  });

  it("should not dispatch open when the add button is clicked and no file is loaded", () => {
    const onTodoDialog = vi.fn();
    const { queryByTestId } = renderNavigation(
      createSettings({ files: [] }),
      onTodoDialog,
    );

    expect(queryByTestId("navigation-button-add-todo")).toBeNull();
    expect(onTodoDialog).not.toHaveBeenCalled();
  });

  it("should dispatch open with a null todoObject when Ctrl+т is pressed", () => {
    const onTodoDialog = vi.fn();
    renderNavigation(createSettings(), onTodoDialog);

    fireEvent.keyDown(document, { key: "т", ctrlKey: true });

    expect(onTodoDialog).toHaveBeenCalledTimes(1);
    expect(onTodoDialog).toHaveBeenCalledWith({
      type: "open",
      todoObject: null,
    });
  });

  it("should dispatch open with a null todoObject when the isDialogOpen message arrives", () => {
    const onTodoDialog = vi.fn();
    renderNavigation(createSettings(), onTodoDialog);

    const isDialogOpenCall = vi
      .mocked(ipcRenderer.on)
      .mock.calls.find(([channel]) => channel === "isDialogOpen");
    expect(isDialogOpenCall).toBeDefined();

    const handleIsDialogOpen = isDialogOpenCall![1] as () => void;
    handleIsDialogOpen();

    expect(onTodoDialog).toHaveBeenCalledWith({
      type: "open",
      todoObject: null,
    });
  });
});
