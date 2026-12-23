// Vercel Serverless Function: POST /api/verify-slip
// Reads SLIPOK_API_URL and SLIPOK_API_KEY from Vercel Environment Variables.
import { parseSlipPayload, verifySlipWithSlipOK } from "../src/slipok.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, message: "Method not allowed" });
  }
  const parsed = parseSlipPayload(req.body);
  if (parsed.error) {
    return res.status(400).json({ ok: false, configured: true, verified: false, message: parsed.error });
  }
  const result = await verifySlipWithSlipOK(parsed);
  return res.status(200).json(result);
}
