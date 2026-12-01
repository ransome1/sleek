import { renderHook } from "@testing-library/react";
import { useLanguage } from "./useLanguage";
import { i18n } from "../Settings/LanguageSelector";

vi.mock("../Settings/LanguageSelector", () => ({
  default: () => null,
  i18n: {
    changeLanguage: vi.fn(() => Promise.resolve()),
  },
}));

describe("useLanguage", () => {
  beforeEach(() => {
    vi.mocked(i18n.changeLanguage).mockClear();
  });

  it("should call i18n.changeLanguage with the given language", () => {
    renderHook(() => useLanguage("de"));

    expect(i18n.changeLanguage).toHaveBeenCalledWith("de");
  });
});
