import { GoogleGenAI } from "@google/genai";

export const GEMINI_MODEL = "gemini-3.5-flash-lite";

export const LANGUAGE_NAMES = {
  zh: "Mandarin Chinese (Simplified)",
  en: "English",
  ur: "Urdu",
  ga: "Irish (Gaeilge)",
  de: "German",
  ko: "Korean",
  ru: "Russian",
};

const TRANSLITERATION_LANGUAGES = new Set(["zh", "ur", "ko", "ru"]);
const VALID_LANG_CODES = new Set(["zh", "en", "ur", "ga", "de", "ko", "ru"]);

const TONE_DESCRIPTIONS = {
  natural: "Natural and idiomatic everyday phrasing that sounds fluent to a native speaker.",
  formal:
    "Formal, respectful, and professional register suitable for business or official correspondence.",
  casual: "Casual, warm, and conversational phrasing as used among friends.",
};

const POLISH_INSTRUCTIONS = {
  grammar:
    "Strictly correct spelling, grammar, verb agreement, and punctuation errors while keeping the author's original vocabulary, tone, and sentence structure intact. Do not rewrite unnecessarily.",
  flow:
    "Improve clarity, sentence rhythm, transitions, and natural readability while preserving the original meaning and voice.",
  executive:
    "Elevate the text to a polished, confident, executive-ready professional standard suitable for business emails, leadership memos, or LinkedIn posts.",
};

const MAX_CHUNK_CHARS = 1800;

export class GeminiApiError extends Error {
  constructor(message, status = 500, code = "GEMINI_ERROR") {
    super(message);
    this.name = "GeminiApiError";
    this.status = status;
    this.code = code;
  }
}

let cachedClient = null;
let cachedKey = null;

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new GeminiApiError(
      "The Gemini API key is not configured. Please check Settings > Secrets.",
      503,
      "MISSING_API_KEY"
    );
  }
  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
    cachedKey = apiKey;
  }
  return cachedClient;
}

function unescapeJsonFragment(value) {
  return value
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\r")
    .replace(/\\t/g, "\t")
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, "\\");
}

function sanitizeJsonStringLiterals(input) {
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

function extractFieldFallback(candidate, key, nextKeys) {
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

  const closeObjMatch = /"\s*\}\s*$/.exec(rest);
  if (closeObjMatch) {
    return unescapeJsonFragment(rest.slice(0, closeObjMatch.index)).trim();
  }

  return unescapeJsonFragment(rest.replace(/"\s*$/, "")).trim();
}

function extractJsonObject(raw) {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenceMatch ? fenceMatch[1] : trimmed).trim();

  const tryParse = (str) => {
    try {
      return JSON.parse(str);
    } catch {
      try {
        return JSON.parse(sanitizeJsonStringLiterals(str));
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

function stripJsonWrapperIfBroken(raw) {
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

function splitIntoChunks(input, maxChars = MAX_CHUNK_CHARS) {
  if (input.length <= maxChars) {
    return [{ text: input, separatorAfter: "" }];
  }

  const parts = input.split(/(\r?\n\s*\r?\n|\r?\n)/);
  const units = [];

  for (let i = 0; i < parts.length; i += 2) {
    const para = parts[i] ?? "";
    const sep = parts[i + 1] ?? "";
    if (!para && !sep) continue;

    if (para.length <= maxChars) {
      units.push({ text: para, sep });
    } else {
      const sentences = para.split(/(?<=[.!?。！？۔؟;；])\s+/);
      let buffer = "";
      for (let j = 0; j < sentences.length; j++) {
        const sentence = sentences[j];
        if (!buffer) {
          if (sentence.length <= maxChars) {
            buffer = sentence;
          } else {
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

  const chunks = [];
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

function mapGeminiError(err) {
  if (err instanceof GeminiApiError) return err;

  const status = typeof err?.status === "number" ? err.status : 502;
  const rawMessage = err instanceof Error ? err.message : "Failed to reach Gemini API.";

  if (
    status === 403 ||
    /PERMISSION_DENIED|API_KEY_INVALID|invalid api key/i.test(rawMessage)
  ) {
    return new GeminiApiError(
      "The Gemini API key could not be verified. Please check your key in Settings > Secrets.",
      status === 403 ? 403 : 400,
      "INVALID_API_KEY"
    );
  }

  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(rawMessage)) {
    return new GeminiApiError(
      "Gemini rate limit or quota reached. Please wait a moment and try again, or select a billing-enabled key in Settings > Secrets.",
      429,
      "RATE_LIMITED"
    );
  }

  if (status === 404 || /NOT_FOUND/i.test(rawMessage)) {
    return new GeminiApiError(
      `The configured Gemini model (${GEMINI_MODEL}) was not found.`,
      404,
      "MODEL_NOT_FOUND"
    );
  }

  return new GeminiApiError(rawMessage, status >= 400 && status < 600 ? status : 502, "UPSTREAM_ERROR");
}

function isRetryableError(err) {
  const status = typeof err?.status === "number" ? err.status : 0;
  return status === 503 || status === 500 || status === 504;
}

async function createInteractionWithRetry({ input, systemInstruction, responseFormat }) {
  const ai = getClient();
  const params = {
    model: GEMINI_MODEL,
    input,
    system_instruction: systemInstruction,
    generation_config: {
      thinking_level: "minimal",
    },
    store: false,
  };

  if (responseFormat) {
    params.response_format = responseFormat;
  }

  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await ai.interactions.create(params);
      const text = interaction?.output_text;
      if (!text || typeof text !== "string" || !text.trim()) {
        throw new GeminiApiError(
          "The language model returned an empty response. Please try again.",
          502,
          "EMPTY_RESPONSE"
        );
      }
      return text;
    } catch (err) {
      lastErr = err;
      if (attempt === 0 && isRetryableError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        continue;
      }
      throw mapGeminiError(err);
    }
  }

  throw mapGeminiError(lastErr);
}

const TRANSLATE_SCHEMA = {
  type: "object",
  properties: {
    translatedText: {
      type: "string",
      description: "The complete translation in the target language.",
    },
    transliteration: {
      type: "string",
      description:
        "Romanization, pinyin, or Latin transliteration of the complete translation when requested; otherwise empty string.",
    },
    linguisticNote: {
      type: "string",
      description:
        "One brief 1-sentence note on nuance or register choice when helpful; otherwise empty string.",
    },
  },
  required: ["translatedText", "transliteration", "linguisticNote"],
};

const POLISH_SCHEMA = {
  type: "object",
  properties: {
    polishedText: {
      type: "string",
      description: "The complete polished text in the original language.",
    },
    detectedLanguage: {
      type: "string",
      description: "One of: zh, en, ur, ga, de, ko, ru.",
    },
    changes: {
      type: "array",
      items: { type: "string" },
      description: "2 to 5 concise bullet points in English describing what changed.",
    },
  },
  required: ["polishedText", "detectedLanguage", "changes"],
};

async function translateSingleChunk({ text, sourceLang, targetLang, tone, includeNote }) {
  const sourceName = LANGUAGE_NAMES[sourceLang];
  const targetName = LANGUAGE_NAMES[targetLang];
  const needsTransliteration = TRANSLITERATION_LANGUAGES.has(targetLang);

  const systemInstruction = [
    "You are an expert literary and technical translator fluent in Mandarin Chinese, English, Urdu, Irish (Gaeilge), German, Korean, and Russian.",
    `Translate strictly and COMPLETELY from ${sourceName} to ${targetName}.`,
    `Register & Tone requirement: ${TONE_DESCRIPTIONS[tone]}`,
    "Rules:",
    "1. Translate EVERY sentence and paragraph completely from beginning to end. Never summarize, omit, abridge, or truncate.",
    "2. Preserve meaning, formatting, paragraph breaks, and punctuation accurately.",
    needsTransliteration
      ? `3. Fill "transliteration" with accurate Latin romanization/pinyin for the complete ${targetName} output.`
      : '3. Set "transliteration" to an empty string "".',
    includeNote
      ? '4. Fill "linguisticNote" with one brief 1-sentence note on nuance or register choice if helpful, otherwise "".'
      : '4. Set "linguisticNote" to an empty string "".',
  ].join("\n");

  const input = `Source language: ${sourceName}\nTarget language: ${targetName}\nTone: ${tone}\n\nText to translate completely:\n"""\n${text}\n"""`;

  const raw = await createInteractionWithRetry({
    input,
    systemInstruction,
    responseFormat: {
      type: "text",
      mime_type: "application/json",
      schema: TRANSLATE_SCHEMA,
    },
  });

  const parsed = extractJsonObject(raw);

  if (parsed && typeof parsed.translatedText === "string" && parsed.translatedText.trim().length > 0) {
    const cleanTranslit =
      needsTransliteration &&
      typeof parsed.transliteration === "string" &&
      parsed.transliteration.trim() &&
      parsed.transliteration.trim().toLowerCase() !== "null"
        ? parsed.transliteration.trim()
        : null;

    const cleanNote =
      includeNote &&
      typeof parsed.linguisticNote === "string" &&
      parsed.linguisticNote.trim() &&
      parsed.linguisticNote.trim().toLowerCase() !== "null"
        ? parsed.linguisticNote.trim()
        : null;

    return {
      translatedText: parsed.translatedText.trim(),
      transliteration: cleanTranslit,
      linguisticNote: cleanNote,
    };
  }

  const recoveredTranslation =
    extractFieldFallback(raw, "translatedText", ["transliteration", "linguisticNote"]) ||
    stripJsonWrapperIfBroken(raw);

  const recoveredTranslit = needsTransliteration
    ? extractFieldFallback(raw, "transliteration", ["linguisticNote"])
    : null;

  const recoveredNote = includeNote ? extractFieldFallback(raw, "linguisticNote", []) : null;

  return {
    translatedText: recoveredTranslation,
    transliteration:
      recoveredTranslit && recoveredTranslit.toLowerCase() !== "null" ? recoveredTranslit : null,
    linguisticNote: recoveredNote && recoveredNote.toLowerCase() !== "null" ? recoveredNote : null,
  };
}

export async function translateWithGemini({ text, sourceLang, targetLang, tone }) {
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
  let firstNote = null;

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

async function polishSingleChunk({ text, language, preset }) {
  const languageDirective =
    language === "auto"
      ? "Detect which of the 7 supported languages (zh, en, ur, ga, de, ko, ru) the text is written in, and polish it strictly in that same language. Never translate it to another language."
      : `The input text is in ${LANGUAGE_NAMES[language]} (${language}). Polish it strictly in ${LANGUAGE_NAMES[language]} without translating it.`;

  const systemInstruction = [
    "You are a meticulous senior editorial copyeditor.",
    languageDirective,
    `Editing preset (${preset}): ${POLISH_INSTRUCTIONS[preset]}`,
    "Rules:",
    "1. Polish the ENTIRE text completely from start to finish. Never summarize, skip sentences, or truncate.",
    "2. Preserve line breaks and paragraph structure.",
    '3. Set "detectedLanguage" to one of: zh, en, ur, ga, de, ko, ru.',
    "4. Provide 2 to 5 concise, specific strings in English describing what changed.",
  ].join("\n");

  const input = `Preset: ${preset}\nLanguage hint: ${language}\n\nText to polish completely:\n"""\n${text}\n"""`;

  const raw = await createInteractionWithRetry({
    input,
    systemInstruction,
    responseFormat: {
      type: "text",
      mime_type: "application/json",
      schema: POLISH_SCHEMA,
    },
  });

  const parsed = extractJsonObject(raw);

  if (parsed && typeof parsed.polishedText === "string" && parsed.polishedText.trim().length > 0) {
    const detected =
      typeof parsed.detectedLanguage === "string" && VALID_LANG_CODES.has(parsed.detectedLanguage)
        ? parsed.detectedLanguage
        : language === "auto"
          ? null
          : language;

    const changes = Array.isArray(parsed.changes)
      ? parsed.changes
          .filter((item) => typeof item === "string" && item.trim().length > 0)
          .slice(0, 6)
      : [];

    return {
      polishedText: parsed.polishedText.trim(),
      detectedLanguage: detected,
      changes:
        changes.length > 0
          ? changes
          : ["Refined phrasing, grammar, and punctuation per selected preset."],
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

export async function polishWithGemini({ text, language, preset }) {
  const chunks = splitIntoChunks(text, MAX_CHUNK_CHARS);

  if (chunks.length === 1) {
    return polishSingleChunk({ text: chunks[0].text, language, preset });
  }

  let combinedPolish = "";
  let detectedLanguage = language === "auto" ? null : language;
  const allChanges = [];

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

export async function chatWithGemini({ messages, language = "auto" }) {
  const languageRule =
    language === "auto"
      ? "Respond naturally in the same language the user writes in."
      : `Respond naturally in ${LANGUAGE_NAMES[language]} (${language}) unless the user explicitly asks for another language.`;

  const systemInstruction = [
    "You are a warm, helpful everyday conversational partner.",
    "Help with normal day-to-day conversations, quick questions, brainstorming, travel phrases, daily planning, and friendly advice.",
    languageRule,
    "Keep replies clear, natural, concise, and easy to read. Do not wrap your reply in JSON or code fences unless specifically asked for code.",
  ].join("\n");

  const input =
    messages.length === 1
      ? messages[0].content
      : messages.map((m) => ({
          type: m.role === "user" ? "user_input" : "model_output",
          content: [{ type: "text", text: m.content }],
        }));

  const reply = await createInteractionWithRetry({
    input,
    systemInstruction,
  });

  return {
    reply: reply.trim(),
  };
}
