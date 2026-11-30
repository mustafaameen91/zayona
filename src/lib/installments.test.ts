import { test } from "node:test";
import assert from "node:assert/strict";
import { addMonths, dueDates, quote, schedule } from "./installments.ts";

test("the user's worked example: 1,000,000 +50%, 10% discount, 350,000 down, monthly 10", () => {
  const q = quote(1_000_000, { type: "percent", value: 50 }, { type: "percent", value: 10 }, 350_000);
  assert.equal(q.priceAfterMarkup, 1_500_000);
  assert.equal(q.discountAmount, 150_000); // discount is taken after the markup
  assert.equal(q.total, 1_350_000);
  assert.equal(q.remaining, 1_000_000);
  const s = schedule(q.remaining, dueDates("2026-11-30", "monthly", 10), 250);
  assert.equal(s.length, 10);
  assert.ok(s.every((i) => i.amount === 100_000));
});

test("fixed markup adds an amount; no down payment", () => {
  const q = quote(1_000_000, { type: "fixed", value: 500_000 }, null, 0);
  assert.equal(q.total, 1_500_000);
  assert.equal(q.remaining, 1_500_000);
});

test("rejects a discount bigger than the price and a down payment bigger than the total", () => {
  assert.throws(() => quote(100, { type: "fixed", value: 0 }, { type: "fixed", value: 200 }, 0));
  assert.throws(() => quote(100, { type: "fixed", value: 0 }, null, 101));
});

test("monthly due dates clamp to month end", () => {
  assert.equal(addMonths("2026-01-31", 1), "2026-02-28");
  assert.equal(addMonths("2028-01-31", 1), "2028-02-29");
  assert.deepEqual(dueDates("2026-01-31", "monthly", 3), ["2026-02-28", "2026-03-31", "2026-04-30"]);
});

test("daily covers every calendar day of the term, starting the day after the sale", () => {
  const d = dueDates("2026-11-30", "daily", 4);
  assert.equal(d[0], "2026-12-01");
  assert.equal(d.at(-1), "2027-03-30");
  assert.equal(d.length, 120); // Dec 31 + Jan 31 + Feb 28 + Mar 30
});

test("weekly steps 7 days and stays inside the term", () => {
  const d = dueDates("2026-11-30", "weekly", 5);
  assert.equal(d[0], "2026-12-07");
  assert.ok(d.at(-1)! <= "2027-04-30");
  assert.equal(d.length, 21);
});

test("rounding: each installment rounds down to the unit, the last absorbs the difference", () => {
  const s = schedule(1_000_000, dueDates("2026-11-30", "daily", 4), 250);
  assert.equal(s[0].amount, 8_250);
  assert.equal(s.reduce((a, i) => a + i.amount, 0), 1_000_000);
  assert.ok(s.at(-1)!.amount >= s[0].amount);
});

test("never yields a zero installment for a tiny balance", () => {
  const s = schedule(1_000, dueDates("2026-11-30", "monthly", 10), 250);
  assert.ok(s.every((i) => i.amount > 0));
  assert.equal(s.reduce((a, i) => a + i.amount, 0), 1_000);
});

test("nothing left after the down payment means no installments", () => {
  assert.deepEqual(schedule(0, ["2026-12-01"], 250), []);
});
