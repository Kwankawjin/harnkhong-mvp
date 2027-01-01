// Zero-dependency SlipOK verification helper shared by server.js (VPS) and api/verify-slip.js (Vercel).
// Secrets are read strictly from environment variables (SLIPOK_API_URL, SLIPOK_API_KEY), never committed.

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_SLIP_BYTES = 4 * 1024 * 1024;

export function parseSlipPayload(body) {
  if (!body || typeof body !== "object") {
    return { error: "ข้อมูลสลิปไม่ถูกต้อง" };
  }
  const mimeType = String(body.mimeType || "image/jpeg").toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return { error: "รองรับเฉพาะไฟล์ JPG, PNG หรือ WebP" };
  }
  const rawBase64 = String(body.imageBase64 || "").replace(/^data:[^;]+;base64,/, "").trim();
  if (!rawBase64) {
    return { error: "ไม่พบไฟล์รูปสลิป" };
  }
  const buffer = Buffer.from(rawBase64, "base64");
  if (!buffer.length || buffer.length > MAX_SLIP_BYTES) {
    return { error: "ขนาดไฟล์สลิปต้องไม่เกิน 4 MB" };
  }
  const expectedAmountSatang = Number(body.expectedAmountSatang);
  if (!Number.isFinite(expectedAmountSatang) || expectedAmountSatang <= 0) {
    return { error: "ยอดเงินที่ต้องการตรวจสอบไม่ถูกต้อง" };
  }
  const ext = mimeType === "image/png" ? "png" : mimeType === "image/webp" ? "webp" : "jpg";
  const filename = String(body.filename || `slip.${ext}`).replace(/[^a-zA-Z0-9._-]/g, "_");
  return {
    buffer,
    mimeType,
    filename,
    expectedAmountSatang: Math.round(expectedAmountSatang),
    expectedAmountBaht: Number((Math.round(expectedAmountSatang) / 100).toFixed(2)),
  };
}

export async function verifySlipWithSlipOK({
  buffer,
  filename = "slip.jpg",
  mimeType = "image/jpeg",
  expectedAmountBaht,
  apiUrl = process.env.SLIPOK_API_URL,
  apiKey = process.env.SLIPOK_API_KEY,
  fetchImpl = globalThis.fetch,
}) {
  if (!apiUrl || !apiKey) {
    return {
      ok: false,
      configured: false,
      verified: false,
      message: "ยังไม่ได้ตั้งค่า SlipOK API บนเซิร์ฟเวอร์",
    };
  }

  const form = new FormData();
  form.append("files", new Blob([buffer], { type: mimeType }), filename);
  form.append("log", "true");
  if (Number.isFinite(expectedAmountBaht) && expectedAmountBaht > 0) {
    form.append("amount", String(expectedAmountBaht));
  }

  let response;
  try {
    response = await fetchImpl(apiUrl, {
      method: "POST",
      headers: {
        "x-authorization": apiKey,
      },
      body: form,
    });
  } catch {
    return {
      ok: false,
      configured: true,
      verified: false,
      transient: true,
      message: "ไม่สามารถเชื่อมต่อระบบตรวจสลิปได้ชั่วคราว",
    };
  }

  let json = null;
  try {
    json = await response.json();
  } catch {
    return {
      ok: false,
      configured: true,
      verified: false,
      transient: true,
      message: "ระบบตรวจสลิปตอบกลับผิดรูปแบบ",
    };
  }

  const data = json?.data || null;
  if (response.ok && json?.success === true && data && data.success !== false) {
    const slipAmount = Number(data.amount);
    if (
      Number.isFinite(expectedAmountBaht) &&
      expectedAmountBaht > 0 &&
      Number.isFinite(slipAmount) &&
      Math.abs(slipAmount - expectedAmountBaht) > 0.01
    ) {
      return {
        ok: false,
        configured: true,
        verified: false,
        code: 1013,
        message: `ยอดเงินในสลิป (฿${slipAmount.toFixed(2)}) ไม่ตรงกับยอดที่ต้องโอน (฿${expectedAmountBaht.toFixed(2)})`,
      };
    }
    return {
      ok: true,
      configured: true,
      verified: true,
      transRef: data.transRef || null,
      amount: Number.isFinite(slipAmount) ? slipAmount : expectedAmountBaht,
      transTimestamp: data.transTimestamp || null,
      sendingBank: data.sendingBank || null,
      receivingBank: data.receivingBank || null,
      receiverName: data.receiver?.displayName || data.receiver?.name || null,
      receiverNames: [data.receiver?.displayName, data.receiver?.name].filter(Boolean),
    };
  }

  const code = Number(json?.code || data?.code || 0) || null;
  const rawMessage = String(json?.message || data?.message || "สลิปไม่ผ่านการตรวจสอบ").trim();
  // Code 1010 is Bangkok Bank's temporary delay (wait ~5-8 minutes) — let user fall back to manual queue.
  const transient = code === 1010 || response.status >= 500;
  return {
    ok: false,
    configured: true,
    verified: false,
    transient,
    code,
    message: rawMessage,
  };
}
