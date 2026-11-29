import { fireEvent, render } from "@testing-library/react";
import SplashScreenComponent from "./SplashScreen";
import { HeadersObject, SettingStore } from "@sleek-types";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const headersWithoutTodos = {
  availableObjects: 0,
  visibleObjects: 0,
  completedObjects: 0,
} as unknown as HeadersObject;

const settings = {
  files: [{ name: "todo.txt" }],
} as unknown as SettingStore;

describe("SplashScreen", () => {
  it("should dispatch open without a todoObject when the create todo button is clicked", () => {
    const onTodoDialog = vi.fn();
    const { getByTestId } = render(
      <SplashScreenComponent
        onTodoDialog={onTodoDialog}
        headers={headersWithoutTodos}
        settings={settings}
      />,
    );

    fireEvent.click(getByTestId("splashscreen-button-create-todo"));

    expect(onTodoDialog).toHaveBeenCalledTimes(1);
    expect(onTodoDialog.mock.calls[0][0]).toEqual({ type: "open" });
    expect(onTodoDialog.mock.calls[0][0]).not.toHaveProperty("todoObject");
  });
});
