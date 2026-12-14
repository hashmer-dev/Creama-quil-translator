export type SupportedLangCode = "zh" | "en" | "ur" | "ga" | "de" | "ko" | "ru";
export type TranslationTone = "natural" | "formal" | "casual";
export type PolishPreset = "grammar" | "flow" | "executive";
export type StudioMode = "translate" | "polish" | "chat";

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

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
}

export interface ChatApiResponse {
  reply: string;
}

export interface HistoryItem {
  id: string;
  mode: "translate" | "polish";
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
