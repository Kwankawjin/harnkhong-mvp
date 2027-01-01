import test from "node:test";
import assert from "node:assert/strict";
import { decideSlip } from "../supabase/functions/auto-verify-slip/rules.js";

const now = Date.parse("2027-01-02T05:00:00Z");
const due = { amountSatang: 25000, joinedAt: "2027-01-02T03:00:00Z", now };
const good = { configured: true, verified: true, amount: 250, receiverNames: ["น.ส. จิณห์นิภา บ"], transTimestamp: "2027-01-02T04:00:00Z" };
const act = (change, result = good) => decideSlip({ ...result, ...change }, due).action;

test("a slip with the right amount, receiver and time passes without an admin", () => {
  assert.equal(act({}), "verify");
  assert.equal(act({ receiverNames: [null, "MISS JINNIPA B"] }), "verify");
});

test("a passed slip that looks wrong goes to an admin instead of counting as paid", () => {
  assert.equal(act({ amount: 249.99 }), "review");
  assert.equal(act({ amount: undefined }), "review");
  assert.equal(act({ receiverNames: ["นาย สมชาย ใ"] }), "review");
  assert.equal(act({ receiverNames: undefined }), "review");
  assert.equal(act({ transTimestamp: null }), "review");
  assert.equal(act({ transTimestamp: "2027-01-02T02:00:00Z" }), "review", "paid before joining");
  assert.equal(decideSlip({ ...good, transTimestamp: "2026-12-29T04:00:00Z" }, { ...due, joinedAt: "2026-12-01T00:00:00Z" }).action, "review", "older than three days");
  assert.equal(decideSlip(good, { ...due, joinedAt: undefined }).action, "verify", "a missing join time does not crash");
});

test("a wrong slip is rejected with a reason the member can act on", () => {
  for (const code of [1006, 1007, 1008, 1011, 1013, 1014]) {
    const answer = decideSlip({ configured: true, verified: false, code }, due);
    assert.equal(answer.action, "reject");
    assert.ok(answer.reason.length >= 3);
  }
});

test("SlipOK being off, slow, out of quota or seeing a used slip never rejects the member", () => {
  assert.equal(decideSlip(null, due).action, "review");
  assert.equal(decideSlip({ configured: false }, due).action, "review");
  assert.equal(decideSlip({ configured: true, verified: false, transient: true, code: 1010 }, due).action, "review");
  assert.equal(decideSlip({ configured: true, verified: false, code: 1012 }, due).action, "review");
  assert.equal(decideSlip({ configured: true, verified: false, code: 1004 }, due).action, "review");
});
