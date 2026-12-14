export type SupportedLangCode = "zh" | "en" | "ur" | "ga" | "de" | "ko" | "ru";
export type TranslationTone = "natural" | "formal" | "casual";
export type PolishPreset = "grammar" | "flow" | "executive";
export type StudioMode = "translate" | "polish";

export interface TranslateApiResponse {
  translatedText: string;
  transliteration: string | null;
  linguisticNote: string | null;
}

export interface PolishApiResponse {
  polishedText: string;
  detectedLanguage: SupportedLangCode | null;
  changes: string[];
}

export interface HistoryItem {
  id: string;
  mode: StudioMode;
  createdAt: number;
  sourceText: string;
  outputText: string;
  sourceLang: SupportedLangCode | "auto";
  targetLang?: SupportedLangCode;
  tone?: TranslationTone;
  preset?: PolishPreset;
  transliteration?: string | null;
  linguisticNote?: string | null;
  changes?: string[];
  detectedLanguage?: SupportedLangCode | null;
}
