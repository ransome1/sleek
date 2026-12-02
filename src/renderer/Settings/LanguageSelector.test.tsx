import { fireEvent, render, screen, within } from "@testing-library/react";
import LanguageSelectorComponent from "./LanguageSelector";
import type { SettingStore } from "@sleek-types";

describe("LanguageSelector", () => {
  it("should give language options an ID built from the language code", () => {
    render(
      <LanguageSelectorComponent
        settings={{ language: "en" } as unknown as SettingStore}
      />,
    );
    fireEvent.mouseDown(
      within(screen.getByTestId("setting-select-language")).getByRole(
        "combobox",
      ),
    );

    for (const languageCode of ["de", "en", "pt-br"]) {
      const option = screen.getByTestId(
        `setting-option-language-${languageCode}`,
      );
      expect(option).toHaveAttribute("role", "option");
      expect(option.tagName).toBe("LI");
    }
    expect(
      screen.getByTestId("setting-option-language-pt-br"),
    ).toHaveTextContent("Português (Brasil)");
  });
});
