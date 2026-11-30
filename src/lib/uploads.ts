/**
 * Uploaded files are checked by their first bytes, not by the type the browser claims,
 * and stored under an extension and content type we choose. Anything else is refused.
 */
export type Kind = "jpg" | "png" | "webp" | "heic" | "pdf";
const TYPES: Record<Kind, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic", pdf: "application/pdf" };

export function sniff(b: Uint8Array): Kind | null {
  const s = (o: number, t: string) => [...t].every((c, i) => b[o + i] === c.charCodeAt(0));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && s(1, "PNG")) return "png";
  if (s(0, "RIFF") && s(8, "WEBP")) return "webp";
  if (s(4, "ftyp") && ["heic", "heix", "mif1", "msf1", "hevc"].some((t) => s(8, t))) return "heic";
  if (s(0, "%PDF-")) return "pdf";
  return null;
}

/** Returns the bytes, content type and a safe file name, or an Arabic error. */
export async function readUpload(file: File, allow: Kind[], maxBytes: number) {
  if (file.size > maxBytes) return { error: `الملف أكبر من ${Math.round(maxBytes / 1024 / 1024)} ميغا.` } as const;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniff(bytes);
  if (!kind || !allow.includes(kind)) return { error: allow.includes("pdf") ? "الملف لازم يكون صورة أو PDF." : "الملف لازم يكون صورة." } as const;
  return { bytes, contentType: TYPES[kind], name: `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${kind}` } as const;
}
