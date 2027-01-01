import test from "node:test";
import assert from "node:assert/strict";
import { receiptState, receiptDone, everyoneReceived, autoReceiptAt, autoReceiptDaysLeft, AUTO_RECEIPT_DAYS } from "../src/domain.js";

const shippedAt = "2026-11-01T10:00:00.000Z";
const at = (days) => new Date(new Date(shippedAt).getTime() + days * 86_400_000);

test("ยังไม่ส่งของ นาฬิกายังไม่เริ่ม เงินยังไม่ปล่อย", () => {
  assert.equal(receiptState({ now: at(30) }), "waiting_shipment");
  assert.equal(receiptDone("waiting_shipment"), false);
});

test("ส่งของแล้ว ภายใน 7 วันยังรอผู้ซื้อ ครบ 7 วันยืนยันอัตโนมัติ", () => {
  assert.equal(AUTO_RECEIPT_DAYS, 7);
  assert.equal(receiptState({ shippedAt, now: at(6.99) }), "shipped");
  assert.equal(receiptState({ shippedAt, now: at(7) }), "auto_received");
  assert.equal(receiptDone("auto_received"), true);
  assert.equal(autoReceiptAt(shippedAt), "2026-11-08T10:00:00.000Z");
  assert.equal(autoReceiptDaysLeft(shippedAt, at(0)), 7);
  assert.equal(autoReceiptDaysLeft(shippedAt, at(6.5)), 1);
  assert.equal(autoReceiptDaysLeft(shippedAt, at(9)), 0);
});

test("แจ้งปัญหาแล้ว เงินถูกพักไว้ ไม่ยืนยันอัตโนมัติแม้เกิน 7 วัน", () => {
  assert.equal(receiptState({ shippedAt, dispute: { status: "open" }, now: at(30) }), "disputed");
  assert.equal(receiptState({ dispute: { status: "open" } }), "disputed");
  assert.equal(receiptDone("disputed"), false);
});

test("แอดมินตัดสิน: ปล่อยเงินให้ผู้ขาย หรือคืนเงินผู้ซื้อ และผู้ซื้อกดได้รับของชนะทุกกรณี", () => {
  assert.equal(receiptState({ shippedAt, dispute: { status: "released" }, now: at(1) }), "received");
  assert.equal(receiptState({ shippedAt, dispute: { status: "refunded" }, now: at(30) }), "refunded");
  assert.equal(receiptDone("refunded"), false);
  assert.equal(receiptState({ received: true, dispute: { status: "open" } }), "received");
});

test("หัวกลุ่มปิดกลุ่มได้เมื่อทุกคนยืนยันรับของ ไม่ต้องรอแอดมินโอนเงิน", () => {
  const g = { ownerId: "o", members: ["o", "a", "b"], memberSlips: { a: "verified", b: "verified" }, receipts: ["a"] };
  assert.equal(everyoneReceived(g), false);
  assert.equal(everyoneReceived({ ...g, receipts: ["a", "b"] }), true);
  // 7 days after shipping counts as received; an open problem report does not.
  const shipped = { ...g, shipments: { one: { at: shippedAt } } };
  assert.equal(everyoneReceived(shipped, at(6)), false);
  assert.equal(everyoneReceived(shipped, at(7)), true);
  assert.equal(everyoneReceived({ ...shipped, disputes: [{ cycle: "one", user_id: "b", status: "open" }] }, at(30)), false);
  assert.equal(everyoneReceived({ ...g, disputes: [{ cycle: "one", user_id: "b", status: "refunded" }] }), true);
});

test("ยังมีคนไม่จ่าย ปิดกลุ่มไม่ได้ ยกเว้นคนที่ไม่รับของตอนนัดรับ", () => {
  const g = { ownerId: "o", members: ["o", "a", "b"], memberSlips: { a: "verified" }, receipts: ["a"] };
  assert.equal(everyoneReceived(g), false);
  assert.equal(everyoneReceived({ ...g, meetAnswers: { b: { state: "declined" } } }), true);
  assert.equal(everyoneReceived({ ...g, memberSlips: { a: "verified", b: "reported" }, meetAnswers: { b: { state: "declined" } } }), false);
  assert.equal(everyoneReceived({ ownerId: "o", members: ["o"] }), false);
});

test("นัดรับ จ่ายกันเอง: ทุกคนกดได้ของแล้ว ปิดกลุ่มได้โดยไม่มีสลิป", () => {
  const g = { ownerId: "o", members: ["o", "a", "b"], meetup: { at: shippedAt }, meetAnswers: { a: { state: "agreed" }, b: { state: "agreed" } }, receipts: ["a"] };
  assert.equal(everyoneReceived(g, at(1)), false);
  assert.equal(everyoneReceived({ ...g, receipts: ["a", "b"] }, at(1)), true);
  assert.equal(everyoneReceived({ ...g, meetAnswers: { ...g.meetAnswers, b: { state: "declined" } } }, at(1)), true);
  // 7 days after the meeting counts as received, but not for someone who never answered.
  assert.equal(everyoneReceived(g, at(7)), true);
  assert.equal(everyoneReceived({ ...g, meetAnswers: { a: { state: "agreed" } } }, at(30)), false);
  // Everyone refused, or a slip is still being checked: not finished.
  assert.equal(everyoneReceived({ ...g, receipts: [], meetAnswers: { a: { state: "declined" }, b: { state: "declined" } } }, at(1)), false);
  assert.equal(everyoneReceived({ ...g, receipts: ["a", "b"], memberSlips: { b: "reported" } }, at(1)), false);
});
