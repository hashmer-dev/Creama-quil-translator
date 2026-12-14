import {
  OpenRouterError,
  translateWithOpenRouter,
  type SupportedLangCode,
  type TranslationTone,
} from "../server/openrouter";
import { readJsonBody, sendJson, type ApiRequest, type ApiResponse } from "./_http";

const VALID_LANGUAGES = new Set<SupportedLangCode>(["zh", "en", "ur", "ga", "de", "ko", "ru"]);
const VALID_TONES = new Set<TranslationTone>(["natural", "formal", "casual"]);
const MAX_INPUT_LENGTH = 12000;

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method not allowed." });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const sourceLang = body.sourceLang as SupportedLangCode;
    const targetLang = body.targetLang as SupportedLangCode;
    const tone = (body.tone as TranslationTone) || "natural";

    if (!text) {
      sendJson(res, 400, { error: "Please enter some text to translate.", code: "EMPTY_INPUT" });
      return;
    }
    if (text.length > MAX_INPUT_LENGTH) {
      sendJson(res, 400, {
        error: `Text exceeds the ${MAX_INPUT_LENGTH.toLocaleString()} character limit.`,
        code: "INPUT_TOO_LONG",
      });
      return;
    }
    if (!VALID_LANGUAGES.has(sourceLang) || !VALID_LANGUAGES.has(targetLang)) {
      sendJson(res, 400, { error: "Unsupported source or target language.", code: "INVALID_LANGUAGE" });
      return;
    }
    if (!VALID_TONES.has(tone)) {
      sendJson(res, 400, { error: "Unsupported translation tone.", code: "INVALID_TONE" });
      return;
    }

    const result = await translateWithOpenRouter({ text, sourceLang, targetLang, tone });
    sendJson(res, 200, result);
  } catch (err) {
    if (err instanceof OpenRouterError) {
      sendJson(res, err.status, { error: err.message, code: err.code });
      return;
    }
    console.error("Vercel translate route error:", err);
    sendJson(res, 500, { error: "An unexpected error occurred during translation.", code: "INTERNAL_ERROR" });
  }
}
