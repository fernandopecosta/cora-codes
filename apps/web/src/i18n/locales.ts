import { resolveLocale } from "@t3tools/client-runtime/locales";

import gtConfig from "../../gt.config.json";

export const DEFAULT_LOCALE = gtConfig.defaultLocale;
export const CORA_DEFAULT_LOCALE = "pt-BR";
export const SUPPORTED_LOCALES: ReadonlyArray<string> = [DEFAULT_LOCALE, ...gtConfig.locales];

export function resolveWebLocaleSelection(
  language: string,
  browserLocales: ReadonlyArray<string>,
  // Packaged desktop pins `navigator.languages` to en-US; the OS list matches the native menus.
  systemLocales: ReadonlyArray<string> = [],
) {
  const trimmed = language.trim();
  if (trimmed.length === 0 || trimmed === "auto") {
    return { catalogLocale: CORA_DEFAULT_LOCALE, formattingLocale: CORA_DEFAULT_LOCALE };
  }
  const catalogLocale = resolveLocale(
    trimmed,
    systemLocales.length > 0 ? systemLocales : browserLocales,
    SUPPORTED_LOCALES,
    CORA_DEFAULT_LOCALE,
  );
  // Undefined formats with the host locale: "system", and English over a regional English browser.
  const keepEnglishRegion =
    trimmed === DEFAULT_LOCALE && /^en(?:-|$)/i.test(browserLocales[0] ?? "");
  const formattingLocale = trimmed === catalogLocale && !keepEnglishRegion ? trimmed : undefined;
  return { catalogLocale, formattingLocale };
}
