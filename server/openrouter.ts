const OPENROUTER_MODEL = "meta/muse-ember-1.1:free";
const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";

export type SupportedLangCode = "zh" | "en" | "ur" | "ga" | "de" | "ko" | "ru";
export type TranslationTone = "natural" | "formal" | "casual";
export type PolishPreset = "grammar" | "flow" | "executive";

export const LANGUAGE_NAMES: Record<SupportedLangCode, string> = {
  zh: "Mandarin Chinese (Simplified)",
  en: "English",
  ur: "Urdu",
  ga: "Irish (Gaeilge)",
  de: "German",
  ko: "Korean",
  ru: "Russian",
};

const TRANSLITERATION_LANGUAGES = new Set<SupportedLangCode>(["zh", "ur", "ko", "ru"]);

const TONE_DESCRIPTIONS: Record<TranslationTone, string> = {
  natural: "Natural and idiomatic everyday phrasing that sounds fluent to a native speaker.",
  formal: "Formal, respectful, and professional register suitable for business or official correspondence.",
  casual: "Casual, warm, and conversational phrasing as used among friends.",
};

const POLISH_INSTRUCTIONS: Record<PolishPreset, string> = {
  grammar:
    "Strictly correct spelling, grammar, verb agreement, and punctuation errors while keeping the author's original vocabulary, tone, and sentence structure intact. Do not rewrite unnecessarily.",
  flow:
    "Improve clarity, sentence rhythm, transitions, and natural readability while preserving the original meaning and voice.",
  executive:
    "Elevate the text to a polished, confident, executive-ready professional standard suitable for business emails, leadership memos, or LinkedIn posts.",
};

const MAX_CHUNK_CHARS = 1100;

export class OpenRouterError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = "OPENROUTER_ERROR") {
    super(message);
    this.name = "OpenRouterError";
    this.status = status;
    this.code = code;
  }
}

interface OpenRouterResponse {
  choices?: Array<{
    finish_reason?: string | null;
    message?: {
      content?: string | null;
    };
  }>;
  error?: {
    message?: string;
    code?: number | string;
  };
}

function getApiKey(): string {
  const key = process.env.OPENROUTER_API_KEY?.trim();
  if (!key || key === "your_openrouter_api_key_here") {
    throw new OpenRouterError(
      "OPENROUTER_API_KEY is not configured. Please add your OpenRouter API key to the environment variables or Secrets panel.",
      503,
      "MISSING_API_KEY"
    );
  }
  return key;
}

function unescapeJsonFragment(value: string): string {
  return value
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\r")
    .replace(/\\t/g, "\t")
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, "\\");
}

function sanitizeJsonStringLiterals(input: string): string {
  let out = "";
  let inString = false;
  let escaped = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\" && inString) {
      out += ch;
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      out += ch;
      continue;
    }
    if (inString) {
      if (ch === "\n") {
        out += "\\n";
        continue;
      }
      if (ch === "\r") {
        out += "\\r";
        continue;
      }
      if (ch === "\t") {
        out += "\\t";
        continue;
      }
    }
    out += ch;
  }
  return out;
}

function extractFieldFallback(candidate: string, key: string, nextKeys: string[]): string | null {
  const startRegex = new RegExp(`"${key}"\\s*:\\s*"`, "i");
  const startMatch = startRegex.exec(candidate);
  if (!startMatch) return null;

  const contentStart = startMatch.index + startMatch[0].length;
  const rest = candidate.slice(contentStart);

  if (nextKeys.length > 0) {
    const nextKeysPattern = nextKeys.map((k) => `"${k}"`).join("|");
    const endRegex = new RegExp(`"\\s*,\\s*(?:${nextKeysPattern})\\s*:`, "i");
    const endMatch = endRegex.exec(rest);
    if (endMatch) {
      return unescapeJsonFragment(rest.slice(0, endMatch.index)).trim();
    }
  }

  // Fallback to closing quote before object end
  const closeObjMatch = /"\s*\}\s*$/.exec(rest);
  if (closeObjMatch) {
    return unescapeJsonFragment(rest.slice(0, closeObjMatch.index)).trim();
  }

  // If truncated mid-string, return all recovered content rather than dropping it
  return unescapeJsonFragment(rest.replace(/"\s*$/, "")).trim();
}

function extractJsonObject<T>(raw: string): T | null {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenceMatch ? fenceMatch[1] : trimmed).trim();

  const tryParse = (str: string): T | null => {
    try {
      return JSON.parse(str) as T;
    } catch {
      try {
        return JSON.parse(sanitizeJsonStringLiterals(str)) as T;
      } catch {
        return null;
      }
    }
  };

  const direct = tryParse(candidate);
  if (direct) return direct;

  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const sliced = tryParse(candidate.slice(firstBrace, lastBrace + 1));
    if (sliced) return sliced;
  }

  return null;
}

function stripJsonWrapperIfBroken(raw: string): string {
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  if (cleaned.startsWith("{")) {
    const recovered =
      extractFieldFallback(cleaned, "translatedText", ["transliteration", "linguisticNote"]) ||
      extractFieldFallback(cleaned, "polishedText", ["detectedLanguage", "changes"]);
    if (recovered) return recovered;
  }

  return cleaned;
}

interface TextChunk {
  text: string;
  separatorAfter: string;
}

function splitIntoChunks(input: string, maxChars = MAX_CHUNK_CHARS): TextChunk[] {
  if (input.length <= maxChars) {
    return [{ text: input, separatorAfter: "" }];
  }

  // Split by paragraph breaks while capturing exact separators
  const parts = input.split(/(\r?\n\s*\r?\n|\r?\n)/);
  const units: Array<{ text: string; sep: string }> = [];

  for (let i = 0; i < parts.length; i += 2) {
    const para = parts[i] ?? "";
    const sep = parts[i + 1] ?? "";
    if (!para && !sep) continue;

    if (para.length <= maxChars) {
      units.push({ text: para, sep });
    } else {
      // Split an extra-long single paragraph at sentence boundaries
      const sentences = para.split(/(?<=[.!?。！？۔؟;；])\s+/);
      let buffer = "";
      for (let j = 0; j < sentences.length; j++) {
        const sentence = sentences[j];
        if (!buffer) {
          if (sentence.length <= maxChars) {
            buffer = sentence;
          } else {
            // Hard split extremely long unpunctuated run at whitespace or maxChars
            let offset = 0;
            while (offset < sentence.length) {
              let end = Math.min(offset + maxChars, sentence.length);
              if (end < sentence.length) {
                const lastSpace = sentence.lastIndexOf(" ", end);
                if (lastSpace > offset + maxChars * 0.5) {
                  end = lastSpace + 1;
                }
              }
              const slice = sentence.slice(offset, end).trim();
              const isLastSlice = end >= sentence.length;
              if (slice) {
                units.push({ text: slice, sep: isLastSlice ? sep : " " });
              }
              offset = end;
            }
          }
        } else if (buffer.length + 1 + sentence.length <= maxChars) {
          buffer += " " + sentence;
        } else {
          units.push({ text: buffer, sep: " " });
          buffer = sentence;
        }
      }
      if (buffer) {
        units.push({ text: buffer, sep });
      }
    }
  }

  // Merge small adjacent units up to maxChars so short paragraphs stay batched
  const chunks: TextChunk[] = [];
  let currentText = "";
  let pendingSep = "";

  for (const unit of units) {
    if (!unit.text.trim()) {
      pendingSep += unit.sep;
      continue;
    }

    if (!currentText) {
      currentText = unit.text;
      pendingSep = unit.sep;
    } else if (currentText.length + pendingSep.length + unit.text.length <= maxChars) {
      currentText += pendingSep + unit.text;
      pendingSep = unit.sep;
    } else {
      chunks.push({ text: currentText, separatorAfter: pendingSep });
      currentText = unit.text;
      pendingSep = unit.sep;
    }
  }

  if (currentText) {
    chunks.push({ text: currentText, separatorAfter: pendingSep });
  }

  return chunks.length > 0 ? chunks : [{ text: input, separatorAfter: "" }];
}

export interface ChatMessageInput {
  role: "user" | "assistant";
  content: string;
}

type OpenRouterMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

async function callOpenRouterMessages(
  messages: OpenRouterMessage[],
  temperature = 0.25
): Promise<string> {
  const apiKey = getApiKey();
  const referer = process.env.APP_URL?.trim() || "http://localhost:3000";

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 90000);

  try {
    const response = await fetch(OPENROUTER_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "HTTP-Referer": referer,
        "X-Title": "Crema & Quill - AI Language Studio",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: OPENROUTER_MODEL,
        temperature,
        max_tokens: 8192,
        messages,
      }),
      signal: controller.signal,
    });

    const data = (await response.json().catch(() => null)) as OpenRouterResponse | null;

    if (!response.ok) {
      const apiMsg = data?.error?.message || `OpenRouter API returned status ${response.status}.`;
      if (response.status === 401 || response.status === 403) {
        throw new OpenRouterError(
          "Your OpenRouter API key was rejected. Please verify OPENROUTER_API_KEY in your environment settings.",
          response.status,
          "INVALID_API_KEY"
        );
      }
      if (response.status === 429) {
        throw new OpenRouterError(
          "OpenRouter rate limit reached for this free model. Please wait a moment and try again.",
          429,
          "RATE_LIMITED"
        );
      }
      throw new OpenRouterError(apiMsg, response.status, "UPSTREAM_ERROR");
    }

    const content = data?.choices?.[0]?.message?.content;
    if (!content || typeof content !== "string") {
      throw new OpenRouterError(
        "The language model returned an empty response. Please try again.",
        502,
        "EMPTY_RESPONSE"
      );
    }

    return content;
  } catch (err) {
    if (err instanceof OpenRouterError) {
      throw err;
    }
    if (err instanceof Error && err.name === "AbortError") {
      throw new OpenRouterError(
        "The request timed out. Please try again in a moment.",
        504,
        "TIMEOUT"
      );
    }
    throw new OpenRouterError(
      err instanceof Error ? err.message : "Failed to reach OpenRouter service.",
      502,
      "NETWORK_ERROR"
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

async function callOpenRouter(systemPrompt: string, userPrompt: string): Promise<string> {
  return callOpenRouterMessages(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    0.25
  );
}

export interface TranslateResult {
  translatedText: string;
  transliteration: string | null;
  linguisticNote: string | null;
}

async function translateSingleChunk(params: {
  text: string;
  sourceLang: SupportedLangCode;
  targetLang: SupportedLangCode;
  tone: TranslationTone;
  includeNote: boolean;
}): Promise<TranslateResult> {
  const { text, sourceLang, targetLang, tone, includeNote } = params;
  const sourceName = LANGUAGE_NAMES[sourceLang];
  const targetName = LANGUAGE_NAMES[targetLang];
  const needsTransliteration = TRANSLITERATION_LANGUAGES.has(targetLang);

  const systemPrompt = [
    "You are an expert literary and technical translator fluent in Mandarin Chinese, English, Urdu, Irish (Gaeilge), German, Korean, and Russian.",
    `Translate strictly and COMPLETELY from ${sourceName} to ${targetName}.`,
    `Register & Tone requirement: ${TONE_DESCRIPTIONS[tone]}`,
    "Critical Rules:",
    "1. Translate EVERY sentence and paragraph completely from beginning to end. NEVER summarize, omit, abridge, or truncate any part of the text.",
    "2. Preserve all meaning, formatting, paragraph breaks, and punctuation accurately.",
    "3. Properly escape newlines as \\n and double quotes inside JSON strings.",
    "4. Output ONLY a single valid JSON object matching this exact schema with zero conversational filler:",
    `{`,
    `  "translatedText": "string (the COMPLETE translation in ${targetName})",`,
    needsTransliteration
      ? `  "transliteration": "string (accurate romanization/pinyin/transliteration of the complete ${targetName} output using standard Latin letters)",`
      : `  "transliteration": null,`,
    includeNote
      ? `  "linguisticNote": "string or null (one brief 1-sentence note on nuance or register choice if helpful, otherwise null)"`
      : `  "linguisticNote": null`,
    `}`,
  ].join("\n");

  const userPrompt = `Source language: ${sourceName}\nTarget language: ${targetName}\nTone: ${tone}\n\nText to translate completely:\n"""\n${text}\n"""`;

  const raw = await callOpenRouter(systemPrompt, userPrompt);
  const parsed = extractJsonObject<{
    translatedText?: unknown;
    transliteration?: unknown;
    linguisticNote?: unknown;
  }>(raw);

  if (parsed && typeof parsed.translatedText === "string" && parsed.translatedText.trim().length > 0) {
    return {
      translatedText: parsed.translatedText.trim(),
      transliteration:
        needsTransliteration && typeof parsed.transliteration === "string" && parsed.transliteration.trim()
          ? parsed.transliteration.trim()
          : null,
      linguisticNote:
        includeNote && typeof parsed.linguisticNote === "string" && parsed.linguisticNote.trim()
          ? parsed.linguisticNote.trim()
          : null,
    };
  }

  // Resilient field-level extraction if JSON had unescaped newlines/quotes or truncation
  const recoveredTranslation =
    extractFieldFallback(raw, "translatedText", ["transliteration", "linguisticNote"]) ||
    stripJsonWrapperIfBroken(raw);

  const recoveredTranslit = needsTransliteration
    ? extractFieldFallback(raw, "transliteration", ["linguisticNote"])
    : null;

  const recoveredNote = includeNote ? extractFieldFallback(raw, "linguisticNote", []) : null;

  return {
    translatedText: recoveredTranslation,
    transliteration: recoveredTranslit && recoveredTranslit !== "null" ? recoveredTranslit : null,
    linguisticNote: recoveredNote && recoveredNote !== "null" ? recoveredNote : null,
  };
}

export async function translateWithOpenRouter(params: {
  text: string;
  sourceLang: SupportedLangCode;
  targetLang: SupportedLangCode;
  tone: TranslationTone;
}): Promise<TranslateResult> {
  const { text, sourceLang, targetLang, tone } = params;

  if (sourceLang === targetLang) {
    return {
      translatedText: text,
      transliteration: null,
      linguisticNote: "Source and target languages are identical; original text preserved.",
    };
  }

  const chunks = splitIntoChunks(text, MAX_CHUNK_CHARS);
  if (chunks.length === 1) {
    return translateSingleChunk({
      text: chunks[0].text,
      sourceLang,
      targetLang,
      tone,
      includeNote: true,
    });
  }

  let combinedTranslation = "";
  let combinedTransliteration = "";
  let firstNote: string | null = null;

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const chunkResult = await translateSingleChunk({
      text: chunk.text,
      sourceLang,
      targetLang,
      tone,
      includeNote: i === 0,
    });

    combinedTranslation += chunkResult.translatedText + chunk.separatorAfter;
    if (chunkResult.transliteration) {
      combinedTransliteration += chunkResult.transliteration + chunk.separatorAfter;
    }
    if (i === 0 && chunkResult.linguisticNote) {
      firstNote = chunkResult.linguisticNote;
    }
  }

  return {
    translatedText: combinedTranslation.trim(),
    transliteration: combinedTransliteration.trim() || null,
    linguisticNote: firstNote,
  };
}

export interface PolishResult {
  polishedText: string;
  detectedLanguage: SupportedLangCode | null;
  changes: string[];
}

async function polishSingleChunk(params: {
  text: string;
  language: SupportedLangCode | "auto";
  preset: PolishPreset;
}): Promise<PolishResult> {
  const { text, language, preset } = params;
  const languageDirective =
    language === "auto"
      ? "Detect which of the 7 supported languages (zh, en, ur, ga, de, ko, ru) the text is written in, and polish it strictly in that same language. Never translate it to another language."
      : `The input text is in ${LANGUAGE_NAMES[language]} (${language}). Polish it strictly in ${LANGUAGE_NAMES[language]} without translating it.`;

  const systemPrompt = [
    "You are a meticulous senior editorial copyeditor.",
    languageDirective,
    `Editing preset (${preset}): ${POLISH_INSTRUCTIONS[preset]}`,
    "Critical Rules:",
    "1. Polish the ENTIRE text completely from start to finish. NEVER summarize, skip sentences, or truncate.",
    "2. Preserve line breaks and paragraph structure, and properly escape newlines as \\n in JSON.",
    "3. Provide 2 to 5 concise, specific bullet points in English describing what changed (grammar, spelling, punctuation, clarity, or tone adjustments).",
    "4. Output ONLY a single valid JSON object matching this exact schema without any conversational filler:",
    `{`,
    `  "polishedText": "string (the COMPLETE polished text in the original language)",`,
    `  "detectedLanguage": "one of: zh | en | ur | ga | de | ko | ru",`,
    `  "changes": ["string", "string"]`,
    `}`,
  ].join("\n");

  const userPrompt = `Preset: ${preset}\nLanguage hint: ${language}\n\nText to polish completely:\n"""\n${text}\n"""`;

  const raw = await callOpenRouter(systemPrompt, userPrompt);
  const parsed = extractJsonObject<{
    polishedText?: unknown;
    detectedLanguage?: unknown;
    changes?: unknown;
  }>(raw);

  const validLangs = new Set<string>(["zh", "en", "ur", "ga", "de", "ko", "ru"]);

  if (parsed && typeof parsed.polishedText === "string" && parsed.polishedText.trim().length > 0) {
    const detected =
      typeof parsed.detectedLanguage === "string" && validLangs.has(parsed.detectedLanguage)
        ? (parsed.detectedLanguage as SupportedLangCode)
        : language === "auto"
          ? null
          : language;

    const changes = Array.isArray(parsed.changes)
      ? parsed.changes.filter((item): item is string => typeof item === "string" && item.trim().length > 0).slice(0, 6)
      : [];

    return {
      polishedText: parsed.polishedText.trim(),
      detectedLanguage: detected,
      changes: changes.length > 0 ? changes : ["Refined phrasing, grammar, and punctuation per selected preset."],
    };
  }

  const recoveredPolish =
    extractFieldFallback(raw, "polishedText", ["detectedLanguage", "changes"]) ||
    stripJsonWrapperIfBroken(raw);

  return {
    polishedText: recoveredPolish,
    detectedLanguage: language === "auto" ? null : language,
    changes: ["Polished text according to your selected editorial preset."],
  };
}

export async function polishWithOpenRouter(params: {
  text: string;
  language: SupportedLangCode | "auto";
  preset: PolishPreset;
}): Promise<PolishResult> {
  const { text, language, preset } = params;
  const chunks = splitIntoChunks(text, MAX_CHUNK_CHARS);

  if (chunks.length === 1) {
    return polishSingleChunk({ text: chunks[0].text, language, preset });
  }

  let combinedPolish = "";
  let detectedLanguage: SupportedLangCode | null = language === "auto" ? null : language;
  const allChanges: string[] = [];

  for (const chunk of chunks) {
    const chunkResult = await polishSingleChunk({
      text: chunk.text,
      language: detectedLanguage ?? language,
      preset,
    });
    combinedPolish += chunkResult.polishedText + chunk.separatorAfter;
    if (!detectedLanguage && chunkResult.detectedLanguage) {
      detectedLanguage = chunkResult.detectedLanguage;
    }
    for (const change of chunkResult.changes) {
      if (!allChanges.includes(change)) {
        allChanges.push(change);
      }
    }
  }

  return {
    polishedText: combinedPolish.trim(),
    detectedLanguage,
    changes: allChanges.slice(0, 6),
  };
}

export interface ChatResult {
  reply: string;
}

export async function chatWithOpenRouter(params: {
  messages: ChatMessageInput[];
  language?: SupportedLangCode | "auto";
}): Promise<ChatResult> {
  const { messages, language = "auto" } = params;

  const languageRule =
    language === "auto"
      ? "Respond naturally in the same language the user writes in."
      : `Respond naturally in ${LANGUAGE_NAMES[language]} (${language}) unless the user explicitly asks for another language.`;

  const systemPrompt = [
    "You are a warm, helpful everyday conversational partner.",
    "Help with normal day-to-day conversations, quick questions, brainstorming, travel phrases, daily planning, and friendly advice.",
    languageRule,
    "Keep replies clear, natural, concise, and easy to read. Do not wrap your reply in JSON or code fences unless specifically asked for code.",
  ].join("\n");

  const payload: OpenRouterMessage[] = [
    { role: "system", content: systemPrompt },
    ...messages.map((m) => ({
      role: m.role,
      content: m.content,
    })),
  ];

  const reply = await callOpenRouterMessages(payload, 0.55);
  return {
    reply: reply.trim(),
  };
}

