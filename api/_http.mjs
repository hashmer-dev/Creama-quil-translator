const MAX_BODY_BYTES = 1024 * 1024; // 1MB

export async function readJsonBody(req) {
  try {
    const preParsed = req.body;
    if (preParsed && typeof preParsed === "object" && !Buffer.isBuffer(preParsed)) {
      return preParsed;
    }
    if (typeof preParsed === "string") {
      try {
        const parsed = JSON.parse(preParsed);
        return parsed && typeof parsed === "object" ? parsed : {};
      } catch {
        return {};
      }
    }
  } catch {
    // Vercel's req.body getter can throw on invalid JSON; fall back cleanly
    return {};
  }

  if (req.readableEnded) {
    return {};
  }

  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;

    req.on("data", (chunk) => {
      const buf = typeof chunk === "string" ? Buffer.from(chunk) : chunk;
      totalBytes += buf.length;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(new Error("Request payload too large."));
        req.destroy();
        return;
      }
      chunks.push(buf);
    });

    req.on("end", () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        const parsed = JSON.parse(raw);
        resolve(parsed && typeof parsed === "object" ? parsed : {});
      } catch {
        resolve({});
      }
    });

    req.on("error", (err) => reject(err));
  });
}

export function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}
