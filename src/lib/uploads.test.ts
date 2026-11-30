import { test } from "node:test";
import assert from "node:assert/strict";
import { readUpload, sniff } from "./uploads.ts";

const bytes = (...parts: (number[] | string)[]) => new Uint8Array(parts.flatMap((p) => (typeof p === "string" ? [...p].map((c) => c.charCodeAt(0)) : p)));

test("recognises real images and PDFs by their bytes", () => {
  assert.equal(sniff(bytes([0xff, 0xd8, 0xff, 0xe0])), "jpg");
  assert.equal(sniff(bytes([0x89], "PNG\r\n")), "png");
  assert.equal(sniff(bytes("RIFF", [0, 0, 0, 0], "WEBP")), "webp");
  assert.equal(sniff(bytes("%PDF-1.7")), "pdf");
});

test("refuses HTML or SVG pretending to be an image", async () => {
  assert.equal(sniff(bytes("<html><script>")), null);
  const fake = new File(["<svg onload=alert(1)>"], "x.png", { type: "image/png" });
  assert.ok("error" in (await readUpload(fake, ["png", "jpg"], 1e6)));
});

test("a PDF is refused where only images are allowed, and the stored name is ours", async () => {
  const pdf = new File([bytes("%PDF-1.4 ...")], "../../evil.php", { type: "image/jpeg" });
  assert.ok("error" in (await readUpload(pdf, ["jpg", "png"], 1e6)));
  const ok = await readUpload(pdf, ["pdf"], 1e6);
  assert.ok(!("error" in ok) && ok.contentType === "application/pdf" && /^\d+-[0-9a-f]{8}\.pdf$/.test(ok.name));
});
