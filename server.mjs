// PasDulu server — zero dependencies, Node 20+.
// The Clothsy API key lives ONLY in the CLOTHSY_API_KEY environment variable
// on this server. It is never sent to the browser and never committed.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "public");
const API = "https://api.clothsyai.fabricvton.com/api/v1";
const KEY = process.env.CLOTHSY_API_KEY || "";
const PORT = process.env.PORT || 4173;
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml" };

function json(res, status, body) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

async function clothsy(path, options = {}) {
  try {
    const res = await fetch(API + path, {
      ...options,
      headers: { Authorization: `Bearer ${KEY}`, ...(options.headers || {}) },
      signal: AbortSignal.timeout(120000),
    });
    const body = await res.json().catch(() => ({}));
    return { status: res.status, body };
  } catch {
    return { status: 502, body: { code: "UPSTREAM_UNAVAILABLE" } };
  }
}

function friendly(code) {
  if (code === "PERSON_PHOTO_REJECTED") return "Use a clear photo of just you, facing the camera.";
  if (code === "IMAGE_TOO_LARGE" || code === "UNSUPPORTED_IMAGE") return "Use a JPEG or PNG under 4 MB.";
  if (code === "RATE_LIMITED") return "Lots of people are trying things on. Try again in a minute.";
  if (code === "INSUFFICIENT_CREDITS") return "Try-on credits are used up for this demo.";
  return "Virtual try-on is not available right now. Please try again later.";
}

async function uploadImage(dataUrl, name) {
  const match = /^data:(image\/(?:jpeg|png));base64,(.+)$/.exec(dataUrl || "");
  if (!match) throw Object.assign(new Error("bad image"), { code: "UNSUPPORTED_IMAGE" });
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length > 4 * 1024 * 1024) throw Object.assign(new Error("too large"), { code: "IMAGE_TOO_LARGE" });
  const form = new FormData();
  form.append("file", new Blob([bytes], { type: match[1] }), name);
  const { status, body } = await clothsy("/images", { method: "POST", body: form });
  if (status >= 400 || !body.id) throw Object.assign(new Error("upload failed"), { code: body.code, status });
  return body.id;
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 12 * 1024 * 1024) throw new Error("payload too large");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");

    if (url.pathname === "/api/health") {
      return json(res, 200, { ok: true, keyConfigured: Boolean(KEY) });
    }

    if (url.pathname === "/api/tryon" && req.method === "POST") {
      if (!KEY) return json(res, 503, { message: "Demo server has no Clothsy key configured yet." });
      const body = await readJson(req);
      if (body.consent !== true) return json(res, 400, { message: "Consent is required before any photo is processed." });
      if (!/^[A-Za-z0-9_-]{8,128}$/.test(body.requestId || "")) {
        return json(res, 400, { message: "Missing request id." });
      }
      const [personImageId, garmentImageId] = await Promise.all([
        uploadImage(body.personImage, "person.jpg"),
        uploadImage(body.garmentImage, "garment.jpg"),
      ]);
      const { status, body: created } = await clothsy("/tryons", {
        method: "POST",
        headers: { "content-type": "application/json", "Idempotency-Key": body.requestId },
        body: JSON.stringify({
          personImageId,
          garmentImageId,
          title: String(body.title || "Thrift garment").slice(0, 120),
          consent: true,
        }),
      });
      if (status >= 400 || !created.id) return json(res, status || 502, { message: friendly(created.code) });
      return json(res, 202, { id: created.id });
    }

    const poll = /^\/api\/tryon\/([A-Za-z0-9_-]+)$/.exec(url.pathname);
    if (poll && req.method === "GET") {
      if (!KEY) return json(res, 503, { message: "Demo server has no Clothsy key configured yet." });
      const { status, body } = await clothsy(`/tryons/${poll[1]}`);
      if (status >= 400) return json(res, status, { message: friendly(body.code) });
      return json(res, 200, { status: body.status, resultUrl: body.resultUrl || null, message: body.message || null });
    }

    const file = normalize(join(ROOT, url.pathname === "/" ? "index.html" : url.pathname));
    if (!file.startsWith(ROOT)) return json(res, 403, { message: "Forbidden" });
    const data = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
    res.end(data);
  } catch (error) {
    if (error && error.code) return json(res, error.status || 400, { message: friendly(error.code) });
    console.error(error);
    return json(res, 500, { message: "Something went wrong. Please try again." });
  }
});

server.listen(PORT, () => console.log(`PasDulu listening on http://localhost:${PORT}`));
