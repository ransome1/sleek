import { useEffect } from "react";
import { i18n } from "../Settings/LanguageSelector";

export function useLanguage(language: string): void {
  useEffect(() => {
    i18n
      .changeLanguage(language)
      .then(() => {
        console.log(`Language set to "${language}"`);
      })
      .catch((error) => {
        console.error(error);
      });
  }, [language]);
}
