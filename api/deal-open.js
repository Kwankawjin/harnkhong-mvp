// Vercel Serverless Function: GET /api/deal-open, opens a listed product in its store.
// Environment Variable: SERPAPI_KEY.
import { answerOpen } from "../src/deal-google.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ message: "Method not allowed" });
  }
  const client = String(req.headers["x-real-ip"] || req.socket?.remoteAddress || "unknown");
  const params = new URL(req.url, "http://localhost").searchParams;
  const answer = await answerOpen({ params, client });
  for (const [key, value] of Object.entries(answer.headers)) res.setHeader(key, value);
  return answer.body ? res.status(answer.status).json(answer.body) : res.status(answer.status).end();
}
