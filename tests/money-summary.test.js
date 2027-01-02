import test from "node:test";
import assert from "node:assert/strict";
import { moneySummary } from "../src/money-summary.js";

const group = (patch = {}) => ({
  id: "g", name: "g", ownerId: "host", members: ["host", "me"], capacity: 2, revision: 1,
  approvals: { host: 1, me: 1 }, status: "ready", billing: "one_time",
  costs: { product: 10000, delivery: 0, mode: "seat_v3" }, ...patch,
});
const sum = (groups, options) => moneySummary(groups, "me", options);

test("an open, confirmed group is due and listed", () => {
  const s = sum([group()]);
  assert.equal(s.due, 5000);
  assert.equal(s.groups, 1);
  assert.deepEqual(s.entries.map((e) => e.status), ["due"]);
});
test("a closed group that was never paid through the site asks for nothing", () => {
  const s = sum([group({ closedAt: "2027-01-01T18:33:54Z" })]);
  assert.deepEqual([s.due, s.waiting, s.groups, s.entries.length], [0, 0, 0, 0]);
});
test("a closed paid group leaves the list but stays in the paid total", () => {
  const s = sum([group({ closedAt: "2027-01-01T18:33:54Z", paymentReport: { status: "verified", amount_satang: 5000 } })]);
  assert.deepEqual([s.paid, s.entries.length], [5000, 0]);
});
test("a pickup group paid in person owes nothing through the site", () => {
  const s = sum([group()], { paysHost: () => true });
  assert.deepEqual([s.due, s.groups, s.entries.length], [0, 1, 0]);
});
test("closed groups I host keep their payouts in the total only", () => {
  const s = moneySummary([group({ closedAt: "2027-01-01T00:00:00Z", payoutsReceived: [{ net_satang: 4900, paid_at: "2027-01-01" }] })], "host");
  assert.deepEqual([s.received, s.owned, s.entries.length], [4900, 0, 0]);
});
test("monthly: unpaid current round is due, a finished last round is not", () => {
  const cycle = { number: 1, start: "2026-12-01T00:00:00Z", end: "2027-01-01T00:00:00Z", status: "confirmed", members: ["host", "me"], amounts: { me: 5000 }, payments: {} };
  const monthly = group({ billing: "monthly", cycles: [cycle] });
  assert.equal(sum([monthly], { now: new Date("2026-12-10") }).due, 5000);
  const ended = sum([{ ...monthly, lastCycle: 1 }], { now: new Date("2027-01-02") });
  assert.deepEqual([ended.due, ended.entries.length], [0, 0]);
});
