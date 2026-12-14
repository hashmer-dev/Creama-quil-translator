import "dotenv/config";
import express, { type Request, type Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  chatWithOpenRouter,
  OpenRouterError,
  polishWithOpenRouter,
  translateWithOpenRouter,
} from "./api/_openrouter.mjs";
import type {
  PolishPreset,
  SupportedLangCode,
  TranslationTone,
} from "./src/types/studio.ts";

interface ChatMessageInput {
  role: "user" | "assistant";
  content: string;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VALID_LANGUAGES = new Set<SupportedLangCode>(["zh", "en", "ur", "ga", "de", "ko", "ru"]);
const VALID_TONES = new Set<TranslationTone>(["natural", "formal", "casual"]);
const VALID_PRESETS = new Set<PolishPreset>(["grammar", "flow", "executive"]);
const MAX_INPUT_LENGTH = 12000;
const MAX_CHAT_MESSAGES = 24;
const MAX_CHAT_MESSAGE_LENGTH = 4000;

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === "production";

  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    const hasKey = Boolean(
      process.env.OPENROUTER_API_KEY?.trim() &&
        process.env.OPENROUTER_API_KEY.trim() !== "your_openrouter_api_key_here"
    );
    res.json({ ok: true, configured: hasKey });
  });

  app.post("/api/translate", async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      const text = typeof body?.text === "string" ? body.text.trim() : "";
      const sourceLang = body?.sourceLang as SupportedLangCode;
      const targetLang = body?.targetLang as SupportedLangCode;
      const tone = (body?.tone as TranslationTone) || "natural";

      if (!text) {
        res.status(400).json({ error: "Please enter some text to translate.", code: "EMPTY_INPUT" });
        return;
      }
      if (text.length > MAX_INPUT_LENGTH) {
        res.status(400).json({
          error: `Text exceeds the ${MAX_INPUT_LENGTH.toLocaleString()} character limit.`,
          code: "INPUT_TOO_LONG",
        });
        return;
      }
      if (!VALID_LANGUAGES.has(sourceLang) || !VALID_LANGUAGES.has(targetLang)) {
        res.status(400).json({ error: "Unsupported source or target language.", code: "INVALID_LANGUAGE" });
        return;
      }
      if (!VALID_TONES.has(tone)) {
        res.status(400).json({ error: "Unsupported translation tone.", code: "INVALID_TONE" });
        return;
      }

      const result = await translateWithOpenRouter({ text, sourceLang, targetLang, tone });
      res.json(result);
    } catch (err) {
      if (err instanceof OpenRouterError) {
        res.status(err.status).json({ error: err.message, code: err.code });
        return;
      }
      console.error("Translate route error:", err);
      res.status(500).json({ error: "An unexpected error occurred during translation.", code: "INTERNAL_ERROR" });
    }
  });

  app.post("/api/polish", async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      const text = typeof body?.text === "string" ? body.text.trim() : "";
      const language = (body?.language as SupportedLangCode | "auto") || "auto";
      const preset = (body?.preset as PolishPreset) || "flow";

      if (!text) {
        res.status(400).json({ error: "Please paste some text to polish.", code: "EMPTY_INPUT" });
        return;
      }
      if (text.length > MAX_INPUT_LENGTH) {
        res.status(400).json({
          error: `Text exceeds the ${MAX_INPUT_LENGTH.toLocaleString()} character limit.`,
          code: "INPUT_TOO_LONG",
        });
        return;
      }
      if (language !== "auto" && !VALID_LANGUAGES.has(language)) {
        res.status(400).json({ error: "Unsupported language selected for polishing.", code: "INVALID_LANGUAGE" });
        return;
      }
      if (!VALID_PRESETS.has(preset)) {
        res.status(400).json({ error: "Unsupported polish preset.", code: "INVALID_PRESET" });
        return;
      }

      const result = await polishWithOpenRouter({ text, language, preset });
      res.json(result);
    } catch (err) {
      if (err instanceof OpenRouterError) {
        res.status(err.status).json({ error: err.message, code: err.code });
        return;
      }
      console.error("Polish route error:", err);
      res.status(500).json({ error: "An unexpected error occurred while polishing text.", code: "INTERNAL_ERROR" });
    }
  });

  app.post("/api/chat", async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
      const language = (body?.language as SupportedLangCode | "auto") || "auto";

      if (language !== "auto" && !VALID_LANGUAGES.has(language)) {
        res.status(400).json({ error: "Unsupported reply language.", code: "INVALID_LANGUAGE" });
        return;
      }

      const messages: ChatMessageInput[] = rawMessages
        .slice(-MAX_CHAT_MESSAGES)
        .filter(
          (item): item is { role: "user" | "assistant"; content: string } =>
            Boolean(item) &&
            typeof item === "object" &&
            ((item as { role?: unknown }).role === "user" ||
              (item as { role?: unknown }).role === "assistant") &&
            typeof (item as { content?: unknown }).content === "string" &&
            (item as { content: string }).content.trim().length > 0
        )
        .map((item) => ({
          role: item.role,
          content: item.content.trim().slice(0, MAX_CHAT_MESSAGE_LENGTH),
        }));

      if (messages.length === 0 || messages[messages.length - 1].role !== "user") {
        res.status(400).json({ error: "Please enter a message to send.", code: "EMPTY_INPUT" });
        return;
      }

      const result = await chatWithOpenRouter({ messages, language });
      res.json(result);
    } catch (err) {
      if (err instanceof OpenRouterError) {
        res.status(err.status).json({ error: err.message, code: err.code });
        return;
      }
      console.error("Chat route error:", err);
      res.status(500).json({ error: "An unexpected error occurred during chat.", code: "INTERNAL_ERROR" });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Application build not found. Run npm run build first.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Crema & Quill server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
