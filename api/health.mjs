import { sendJson } from "./_http.mjs";

export default function handler(req, res) {
  try {
    if (req.method !== "GET") {
      sendJson(res, 405, { error: "Method not allowed." });
      return;
    }

    const key = process.env.GEMINI_API_KEY?.trim();
    const hasKey = Boolean(key && key !== "MY_GEMINI_API_KEY");
    sendJson(res, 200, { ok: true, configured: hasKey });
  } catch (err) {
    console.error("Health route error:", err);
    sendJson(res, 500, { ok: false, configured: false, error: "Health check failed." });
  }
}
