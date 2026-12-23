import test from "node:test";
import assert from "node:assert/strict";
import { parseSlipPayload, verifySlipWithSlipOK } from "../src/slipok.js";

test("parseSlipPayload validates mime, base64 image and expected satang amount", () => {
  const valid = parseSlipPayload({
    imageBase64: "data:image/jpeg;base64," + Buffer.from("fake-jpg").toString("base64"),
    mimeType: "image/jpeg",
    filename: "my slip.jpg",
    expectedAmountSatang: 17850,
  });
  assert.equal(valid.error, undefined);
  assert.equal(valid.expectedAmountBaht, 178.5);
  assert.equal(valid.filename, "my_slip.jpg");

  const badMime = parseSlipPayload({
    imageBase64: Buffer.from("x").toString("base64"),
    mimeType: "application/pdf",
    expectedAmountSatang: 10000,
  });
  assert.ok(badMime.error);
});

test("verifySlipWithSlipOK returns configured:false when env vars are missing", async () => {
  const res = await verifySlipWithSlipOK({
    buffer: Buffer.from("img"),
    expectedAmountBaht: 100,
    apiUrl: "",
    apiKey: "",
  });
  assert.equal(res.configured, false);
  assert.equal(res.verified, false);
});

test("verifySlipWithSlipOK accepts matching real slip and sends x-authorization + log=true", async () => {
  let seenUrl = "";
  let seenHeaders = null;
  let seenBody = null;
  const mockFetch = async (url, init) => {
    seenUrl = url;
    seenHeaders = init.headers;
    seenBody = init.body;
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          success: true,
          data: {
            success: true,
            transRef: "20261223REF999",
            amount: 150,
            transTimestamp: "2026-12-23T10:00:00Z",
            sendingBank: "004",
            receivingBank: "014",
            receiver: { displayName: "HarnKhong" },
          },
        };
      },
    };
  };

  const res = await verifySlipWithSlipOK({
    buffer: Buffer.from("img"),
    expectedAmountBaht: 150,
    apiUrl: "https://api.slipok.com/api/line/apikey/99999",
    apiKey: "TEST_KEY",
    fetchImpl: mockFetch,
  });
  assert.equal(seenUrl, "https://api.slipok.com/api/line/apikey/99999");
  assert.equal(seenHeaders["x-authorization"], "TEST_KEY");
  assert.equal(seenBody.get("log"), "true");
  assert.equal(seenBody.get("amount"), "150");
  assert.equal(res.verified, true);
  assert.equal(res.transRef, "20261223REF999");
});

test("verifySlipWithSlipOK rejects duplicate or wrong-amount slips and flags BBL delay as transient", async () => {
  const dupFetch = async () => ({
    ok: false,
    status: 400,
    async json() {
      return { success: false, code: 1012, message: "สลิปซ้ำ" };
    },
  });
  const dup = await verifySlipWithSlipOK({
    buffer: Buffer.from("img"),
    expectedAmountBaht: 150,
    apiUrl: "https://api.slipok.com/api/line/apikey/99999",
    apiKey: "TEST_KEY",
    fetchImpl: dupFetch,
  });
  assert.equal(dup.verified, false);
  assert.equal(dup.transient, false);
  assert.equal(dup.code, 1012);

  const bblFetch = async () => ({
    ok: false,
    status: 400,
    async json() {
      return { success: false, code: 1010, message: "กรุณารอตรวจสอบ 8 นาที" };
    },
  });
  const bbl = await verifySlipWithSlipOK({
    buffer: Buffer.from("img"),
    expectedAmountBaht: 150,
    apiUrl: "https://api.slipok.com/api/line/apikey/99999",
    apiKey: "TEST_KEY",
    fetchImpl: bblFetch,
  });
  assert.equal(bbl.verified, false);
  assert.equal(bbl.transient, true);
});
