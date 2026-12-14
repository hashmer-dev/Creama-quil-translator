import {
  OpenRouterError,
  polishWithOpenRouter,
  type PolishPreset,
  type SupportedLangCode,
} from "../server/openrouter";
import { readJsonBody, sendJson, type ApiRequest, type ApiResponse } from "./_http";

const VALID_LANGUAGES = new Set<SupportedLangCode>(["zh", "en", "ur", "ga", "de", "ko", "ru"]);
const VALID_PRESETS = new Set<PolishPreset>(["grammar", "flow", "executive"]);
const MAX_INPUT_LENGTH = 12000;

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method not allowed." });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const language = (body.language as SupportedLangCode | "auto") || "auto";
    const preset = (body.preset as PolishPreset) || "flow";

    if (!text) {
      sendJson(res, 400, { error: "Please paste some text to polish.", code: "EMPTY_INPUT" });
      return;
    }
    if (text.length > MAX_INPUT_LENGTH) {
      sendJson(res, 400, {
        error: `Text exceeds the ${MAX_INPUT_LENGTH.toLocaleString()} character limit.`,
        code: "INPUT_TOO_LONG",
      });
      return;
    }
    if (language !== "auto" && !VALID_LANGUAGES.has(language)) {
      sendJson(res, 400, { error: "Unsupported language selected for polishing.", code: "INVALID_LANGUAGE" });
      return;
    }
    if (!VALID_PRESETS.has(preset)) {
      sendJson(res, 400, { error: "Unsupported polish preset.", code: "INVALID_PRESET" });
      return;
    }

    const result = await polishWithOpenRouter({ text, language, preset });
    sendJson(res, 200, result);
  } catch (err) {
    if (err instanceof OpenRouterError) {
      sendJson(res, err.status, { error: err.message, code: err.code });
      return;
    }
    console.error("Vercel polish route error:", err);
    sendJson(res, 500, { error: "An unexpected error occurred while polishing text.", code: "INTERNAL_ERROR" });
  }
}
