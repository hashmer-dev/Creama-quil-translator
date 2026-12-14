import { OpenRouterError, polishWithOpenRouter } from "./_openrouter.mjs";
import { readJsonBody, sendJson } from "./_http.mjs";

const VALID_LANGUAGES = new Set(["zh", "en", "ur", "ga", "de", "ko", "ru"]);
const VALID_PRESETS = new Set(["grammar", "flow", "executive"]);
const MAX_INPUT_LENGTH = 12000;

export default async function handler(req, res) {
  try {
    if (req.method !== "POST") {
      sendJson(res, 405, { error: "Method not allowed." });
      return;
    }

    const body = await readJsonBody(req);
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const language = body.language || "auto";
    const preset = body.preset || "flow";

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
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : "An unexpected error occurred while polishing text.",
      code: "INTERNAL_ERROR",
    });
  }
}
