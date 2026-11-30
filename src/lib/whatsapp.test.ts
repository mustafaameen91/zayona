import { test } from "node:test";
import assert from "node:assert/strict";
import { waLink, waNumber } from "./whatsapp.ts";

test("normalises Iraqi mobiles to wa.me format", () => {
  assert.equal(waNumber("07701234567"), "9647701234567");
  assert.equal(waNumber("0770 123 4567"), "9647701234567");
  assert.equal(waNumber("+964 770 123 4567"), "9647701234567");
  assert.equal(waNumber("٠٧٧٠١٢٣٤٥٦٧"), "9647701234567");
});

test("rejects landlines and junk", () => {
  assert.equal(waNumber("0712345"), null);
  assert.equal(waNumber(""), null);
  assert.equal(waNumber(null), null);
  assert.equal(waLink("abc", "x"), null);
});

test("encodes the message", () => {
  assert.equal(waLink("07701234567", "مرحباً 1"), "https://wa.me/9647701234567?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%D9%8B%201");
});
