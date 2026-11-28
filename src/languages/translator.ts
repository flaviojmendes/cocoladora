import { languageMap as en } from "./en";
import { languageMap as pt } from "./pt";

export function getCurrentLanguage(): "pt" | "en" {
  try {
    const raw = localStorage.getItem("userLanguage");
    if (raw) {
      const cleaned = raw.replace(/"/g, "").toLowerCase();
      return cleaned.includes("en") ? "en" : "pt";
    }
    if (typeof navigator !== "undefined" && navigator.language) {
      return navigator.language.toLowerCase().includes("pt") ? "pt" : "en";
    }
  } catch {}
  return "pt";
}

export function getLocale(): "pt-BR" | "en-US" {
  return getCurrentLanguage() === "en" ? "en-US" : "pt-BR";
}

export function translate(key: string): string {
  const language = getCurrentLanguage();
  if (language === "en") {
    return en[key] || pt[key] || key;
  }
  return pt[key] || en[key] || key;
}
