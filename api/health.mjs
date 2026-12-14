import { sendJson } from "./_http.mjs";

export default function handler(req, res) {
  try {
    if (req.method !== "GET") {
      sendJson(res, 405, { error: "Method not allowed." });
      return;
    }

    const key = process.env.OPENROUTER_API_KEY?.trim();
    const hasKey = Boolean(key && key !== "your_openrouter_api_key_here");
    sendJson(res, 200, { ok: true, configured: hasKey });
  } catch (err) {
    console.error("Health route error:", err);
    sendJson(res, 500, { ok: false, configured: false, error: "Health check failed." });
  }
}
