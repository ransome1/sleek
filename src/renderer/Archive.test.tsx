import { render } from "@testing-library/react";
import ArchiveComponent from "./Archive";
import { PromptItem } from "@sleek-types";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

describe("Archive", () => {
  it("should set an archive prompt when the triggerArchiving event is received", () => {
    let archiveListener: ((...args: unknown[]) => void) | undefined;
    vi.mocked(window.api.ipcRenderer.on).mockImplementation(
      (channel: string, listener: (...args: unknown[]) => void) => {
        if (channel === "triggerArchiving") archiveListener = listener;
        return vi.fn();
      },
    );
    const setPromptItem = vi.fn();

    render(<ArchiveComponent setPromptItem={setPromptItem} />);
    archiveListener?.(true, undefined);

    expect(setPromptItem).toHaveBeenCalledTimes(1);
    const promptItem = setPromptItem.mock.calls[0][0] as PromptItem;
    expect(promptItem.id).toBe("archive");
    expect(promptItem.button1Key).toBe("archive");
  });

  it("should set openFile and createFile keys on the change file prompt when no done file exists", () => {
    let archiveListener: ((...args: unknown[]) => void) | undefined;
    vi.mocked(window.api.ipcRenderer.on).mockImplementation(
      (channel: string, listener: (...args: unknown[]) => void) => {
        if (channel === "triggerArchiving") archiveListener = listener;
        return vi.fn();
      },
    );
    const setPromptItem = vi.fn();

    render(<ArchiveComponent setPromptItem={setPromptItem} />);
    archiveListener?.(false, undefined);

    const promptItem = setPromptItem.mock.calls[0][0] as PromptItem;
    expect(promptItem.id).toBe("changeFile");
    expect(promptItem.button1Key).toBe("openFile");
    expect(promptItem.button2Key).toBe("createFile");
  });
});
