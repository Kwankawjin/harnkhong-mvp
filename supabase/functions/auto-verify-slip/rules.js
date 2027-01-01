// What to do with a slip after SlipOK has looked at it. Plain JavaScript so the Node tests can import it.

/** Names a bank may print for the receiving account. Anything else goes to an admin. */
const RECEIVER = /จิณห์นิภา|JINNIPA/i;
/** SlipOK codes that mean the slip itself is wrong, so the member can fix it and send again. */
const REJECT_REASONS = {
  1006: "รูปสลิปไม่ถูกต้อง",
  1007: "รูปนี้ไม่มี QR ของสลิป",
  1008: "QR ในรูปไม่ใช่สลิปโอนเงิน",
  1011: "ไม่พบรายการโอนนี้ในระบบธนาคาร",
  1013: "ยอดในสลิปไม่ตรงกับยอดที่ต้องโอน",
  1014: "บัญชีปลายทางไม่ใช่บัญชีกลาง",
};
const DAY = 86_400_000;

/**
 * verify: count as paid now. reject: tell the member why. review: leave it for an admin.
 * Only a slip with the right amount, the right receiver and a recent time is verified.
 */
export function decideSlip(result, { amountSatang, joinedAt, now = Date.now() }) {
  const review = (reason) => ({ action: "review", reason });
  if (!result || result.configured === false || result.transient) return review("ระบบตรวจสลิปยังตอบไม่ได้");
  if (!result.verified) {
    const reason = REJECT_REASONS[result.code];
    return reason ? { action: "reject", reason } : review(result.code === 1012 ? "สลิปนี้เคยใช้แล้ว" : "ระบบตรวจสลิปยังตอบไม่ได้");
  }
  if (Math.round(Number(result.amount) * 100) !== Number(amountSatang)) return review("ยอดในสลิปไม่ตรง");
  if (!(result.receiverNames || []).some((name) => RECEIVER.test(String(name)))) return review("ชื่อบัญชีปลายทางไม่ตรง");
  const paidAt = Date.parse(result.transTimestamp || "");
  if (!Number.isFinite(paidAt) || paidAt > now + DAY / 24) return review("อ่านเวลาโอนไม่ได้");
  if (paidAt < now - 3 * DAY || paidAt < Date.parse(joinedAt)) return review("เวลาโอนเก่าเกินไป");
  return { action: "verify", reason: "" };
}
