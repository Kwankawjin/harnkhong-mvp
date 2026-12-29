// Vercel Serverless Function: GET /api/deal-products?q=<keywords>&p=<promo>
// Optional Environment Variables: SERPAPI_KEY, SHOPEE_AFFILIATE_APP_ID, SHOPEE_AFFILIATE_SECRET.
import { answerProducts } from "../src/deal-google.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ message: "Method not allowed" });
  }
  const client = String(req.headers["x-real-ip"] || req.socket?.remoteAddress || "unknown");
  const params = new URL(req.url, "http://localhost").searchParams;
  const answer = await answerProducts({ params, client });
  for (const [key, value] of Object.entries(answer.headers)) res.setHeader(key, value);
  return answer.body ? res.status(answer.status).json(answer.body) : res.status(answer.status).end();
}
