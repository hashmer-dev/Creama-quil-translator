import { chatWithOpenRouter, OpenRouterError } from "./_openrouter.mjs";
import { readJsonBody, sendJson } from "./_http.mjs";

const VALID_LANGUAGES = new Set(["zh", "en", "ur", "ga", "de", "ko", "ru"]);
const MAX_CHAT_MESSAGES = 24;
const MAX_CHAT_MESSAGE_LENGTH = 4000;

export default async function handler(req, res) {
  try {
    if (req.method !== "POST") {
      sendJson(res, 405, { error: "Method not allowed." });
      return;
    }

    const body = await readJsonBody(req);
    const rawMessages = Array.isArray(body.messages) ? body.messages : [];
    const language = body.language || "auto";

    if (language !== "auto" && !VALID_LANGUAGES.has(language)) {
      sendJson(res, 400, { error: "Unsupported reply language.", code: "INVALID_LANGUAGE" });
      return;
    }

    const messages = rawMessages
      .slice(-MAX_CHAT_MESSAGES)
      .filter(
        (item) =>
          Boolean(item) &&
          typeof item === "object" &&
          (item.role === "user" || item.role === "assistant") &&
          typeof item.content === "string" &&
          item.content.trim().length > 0
      )
      .map((item) => ({
        role: item.role,
        content: item.content.trim().slice(0, MAX_CHAT_MESSAGE_LENGTH),
      }));

    if (messages.length === 0 || messages[messages.length - 1].role !== "user") {
      sendJson(res, 400, { error: "Please enter a message to send.", code: "EMPTY_INPUT" });
      return;
    }

    const result = await chatWithOpenRouter({ messages, language });
    sendJson(res, 200, result);
  } catch (err) {
    if (err instanceof OpenRouterError) {
      sendJson(res, err.status, { error: err.message, code: err.code });
      return;
    }
    console.error("Vercel chat route error:", err);
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : "An unexpected error occurred during chat.",
      code: "INTERNAL_ERROR",
    });
  }
}
