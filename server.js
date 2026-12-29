// Production static server for the built app (dist/). No dependencies, so it
// still runs after `npm prune --omit=dev`. Listens on 127.0.0.1:$PORT behind
// nginx and falls back to index.html for client-side routes like /admin.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { cleanQuery } from "./src/deal-search.js";
import { searchDeal } from "./src/deal-ai.js";
import { answerOpen, answerProducts } from "./src/deal-google.js";
import { parseSlipPayload, verifySlipWithSlipOK } from "./src/slipok.js";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "dist");
const port = Number(process.env.PORT) || 3100;
const host = process.env.HOST || "127.0.0.1";
const MAX_JSON_BODY = 6 * 1024 * 1024;

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > MAX_JSON_BODY) {
        reject(Object.assign(new Error("Payload too large"), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      } catch {
        reject(Object.assign(new Error("Invalid JSON"), { status: 400 }));
      }
    });
    req.on("error", reject);
  });
}

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

async function resolveFile(urlPath) {
  let path;
  try {
    path = decodeURIComponent(urlPath.split("?")[0]);
  } catch {
    return null;
  }
  const file = normalize(join(root, path));
  if (file !== root && !file.startsWith(root + sep)) return null;
  try {
    const info = await stat(file);
    if (info.isFile()) return file;
    if (info.isDirectory()) {
      const index = join(file, "index.html");
      if ((await stat(index)).isFile()) return index;
    }
  } catch {}
  return null;
}

createServer(async (req, res) => {
  const urlPath = (req.url || "/").split("?")[0];
  if (urlPath === "/api/verify-slip") {
    if (req.method !== "POST") {
      res.writeHead(405, { Allow: "POST", "Content-Type": "application/json; charset=utf-8" })
        .end(JSON.stringify({ ok: false, message: "Method not allowed" }));
      return;
    }
    try {
      const body = await readJsonBody(req);
      const parsed = parseSlipPayload(body);
      if (parsed.error) {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" })
          .end(JSON.stringify({ ok: false, configured: true, verified: false, message: parsed.error }));
        return;
      }
      const result = await verifySlipWithSlipOK(parsed);
      res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      }).end(JSON.stringify(result));
    } catch (error) {
      const status = error?.status || 500;
      res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" })
        .end(JSON.stringify({ ok: false, configured: true, verified: false, message: error?.message || "Server error" }));
    }
    return;
  }
  if (urlPath === "/api/deal-search") {
    const send = (status, body, headers = {}) =>
      res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers })
        .end(JSON.stringify(body));
    if (req.method !== "POST") return send(405, { message: "Method not allowed" }, { Allow: "POST" });
    try {
      const body = await readJsonBody(req);
      const query = cleanQuery(typeof body?.query === "string" ? body.query : "");
      if (!query) return send(400, { message: "Missing query" });
      // nginx sets X-Real-IP; without it every visitor shares one limit.
      const client = String(req.headers["x-real-ip"] || req.socket.remoteAddress || "unknown");
      return send(200, await searchDeal({ query, client }));
    } catch (error) {
      return send(error?.status || 500, { message: "Bad request" });
    }
  }
  if (req.method === "GET" && (urlPath === "/api/deal-products" || urlPath === "/api/deal-open")) {
    const client = String(req.headers["x-real-ip"] || req.socket.remoteAddress || "unknown");
    const params = new URL(req.url, "http://localhost").searchParams;
    const answer = await (urlPath === "/api/deal-open" ? answerOpen : answerProducts)({ params, client });
    res.writeHead(answer.status, { "Content-Type": "application/json; charset=utf-8", ...answer.headers })
      .end(answer.body ? JSON.stringify(answer.body) : "");
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  try {
    let file = await resolveFile(req.url || "/");
    // Unknown paths without an extension are app routes (SPA fallback).
    if (!file && !extname(urlPath)) file = join(root, "index.html");
    if (!file) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Not found");
      return;
    }
    const body = await readFile(file);
    const isAsset = file.startsWith(join(root, "assets") + sep);
    res.writeHead(200, {
      "Content-Type": types[extname(file).toLowerCase()] || "application/octet-stream",
      "Cache-Control": isAsset ? "public, max-age=31536000, immutable" : "no-cache",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(req.method === "HEAD" ? undefined : body);
  } catch (error) {
    console.error(error);
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" }).end("Server error");
  }
}).listen(port, host, () => {
  console.log(`harnkhong serving ${root} on http://${host}:${port}`);
});
