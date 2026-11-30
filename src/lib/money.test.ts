import { test } from "node:test";
import assert from "node:assert/strict";
import { formatMoney, parseAmount } from "./money.ts";

test("formatMoney", () => {
  assert.equal(formatMoney(1350000), "1,350,000 د.ع");
  assert.equal(formatMoney("1200.5", "USD"), "1,200.5 $");
  assert.equal(formatMoney(null), "0 د.ع");
});

test("parseAmount accepts grouped, Arabic-Indic and Persian digits", () => {
  assert.equal(parseAmount("1,350,000"), 1350000);
  assert.equal(parseAmount("١٬٣٥٠٬٠٠٠"), 1350000);
  assert.equal(parseAmount(" 600.5 "), 600.5);
  assert.equal(parseAmount("۲۵۰"), 250);
});

test("parseAmount rejects junk", () => {
  assert.equal(parseAmount(""), null);
  assert.equal(parseAmount("abc"), null);
  assert.equal(parseAmount("-5"), null);
  assert.equal(parseAmount(null), null);
});
