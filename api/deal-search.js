// Vercel Serverless Function: POST /api/deal-search { query }
// Optional Vercel Environment Variables: GEMINI_API_KEY, GEMINI_MODEL.
import { cleanQuery } from "../src/deal-search.js";
import { searchDeal } from "../src/deal-ai.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ message: "Method not allowed" });
  }
  const query = cleanQuery(typeof req.body?.query === "string" ? req.body.query : "");
  if (!query) return res.status(400).json({ message: "Missing query" });
  res.setHeader("Cache-Control", "no-store");
  const client = String(req.headers["x-real-ip"] || req.socket?.remoteAddress || "unknown");
  return res.status(200).json(await searchDeal({ query, client }));
}
