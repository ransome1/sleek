import { renderHook } from "@testing-library/react";
import { useClearTodoWithoutFiles } from "./useClearTodoWithoutFiles";
import type { SettingStore, TodoDataAction } from "../../@types";

describe("useClearTodoWithoutFiles", () => {
  it("should dispatch clearTodoData when files is empty", () => {
    const onTodoData = vi.fn<(action: TodoDataAction) => void>();

    renderHook(() =>
      useClearTodoWithoutFiles([] as SettingStore["files"], onTodoData),
    );

    expect(onTodoData).toHaveBeenCalledWith({ type: "clearTodoData" });
  });

  it("should not dispatch when files has entries", () => {
    const onTodoData = vi.fn<(action: TodoDataAction) => void>();

    renderHook(() =>
      useClearTodoWithoutFiles(
        [{ name: "todo.txt" }] as unknown as SettingStore["files"],
        onTodoData,
      ),
    );

    expect(onTodoData).not.toHaveBeenCalled();
  });
});
