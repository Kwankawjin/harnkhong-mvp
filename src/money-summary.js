// What one person owes, paid and received across their groups (amounts in satang). Pure functions.
import { allApproved, groupFull, shares } from "./domain.js";
import { currentCycle, monthlyEnded } from "./billing.js";

/** The group is over: closed by its owner, cancelled, or past its last monthly round. */
export const groupOver = (group, now = new Date()) =>
  Boolean(group.closedAt) || group.status === "cancelled" || monthlyEnded(group, now);

/**
 * Money from the real records: payment reports for one-time groups, the current cycle for monthly
 * groups, and payouts received as an owner. A finished group never asks for money and leaves
 * the recent list; what was already paid or received there still counts in the totals, and
 * so does a slip an admin is still checking. `paysHost` marks pickup groups paid in person:
 * they owe nothing through the site.
 */
export function moneySummary(groups, userId, { paysHost = () => false, now = new Date() } = {}) {
  const mine = (groups || []).filter((g) => g.members.includes(userId));
  const summary = { groups: 0, owned: 0, due: 0, waiting: 0, pending: 0, pendingCount: 0, paid: 0, received: 0, entries: [] };
  for (const g of mine) {
    const over = groupOver(g, now);
    const list = (entry) => { if (!over) summary.entries.push({ group: g, ...entry }); };
    if (!over) summary.groups += 1;
    if (g.ownerId === userId) {
      if (!over) summary.owned += 1;
      for (const payout of g.payoutsReceived || []) {
        const amount = Number(payout.net_satang) || 0;
        summary.received += amount;
        list({ amount, status: "received", at: payout.paid_at });
      }
      continue;
    }
    const monthly = g.billing === "monthly";
    const cycle = monthly ? currentCycle(g) : null;
    if (monthly && !cycle?.members.includes(userId)) continue;
    const report = monthly ? null : g.paymentReport;
    const status = monthly ? cycle.payments[userId] : report?.status;
    const amount = Number(monthly ? cycle.amounts[userId] : report?.amount_satang ?? shares(g)[userId]) || 0;
    const at = monthly ? cycle.start : report?.reported_at;
    const number = monthly ? { cycle: cycle.number } : {};
    if (status === "verified") summary.paid += amount;
    else if (status === "reported") { summary.pending += amount; summary.pendingCount += 1; }
    else if (over || (monthly && cycle.status === "closed") || (!status && paysHost(g))) continue;
    else if (monthly || (groupFull(g) && allApproved(g))) summary.due += amount;
    else {
      // Not full or not everyone confirmed yet: my seat price, due once the group is ready.
      summary.waiting += amount;
      continue;
    }
    list({ amount, status: status || "due", at, ...number });
  }
  summary.entries.sort((x, y) => Date.parse(y.at || 0) - Date.parse(x.at || 0));
  return summary;
}
