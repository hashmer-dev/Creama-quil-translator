import { sendJson, type ApiRequest, type ApiResponse } from "./_http";

export default function handler(req: ApiRequest, res: ApiResponse): void {
  if (req.method !== "GET") {
    sendJson(res, 405, { error: "Method not allowed." });
    return;
  }

  const key = process.env.OPENROUTER_API_KEY?.trim();
  const hasKey = Boolean(key && key !== "your_openrouter_api_key_here");
  sendJson(res, 200, { ok: true, configured: hasKey });
}
