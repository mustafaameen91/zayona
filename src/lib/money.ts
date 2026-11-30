export type Currency = "IQD" | "USD";

const iqd = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const usd = new Intl.NumberFormat("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 });

/** "1,350,000 د.ع" or "1,200.50 $". Western digits, grouped, currency always shown. */
export function formatMoney(amount: number | string | null | undefined, currency: Currency = "IQD"): string {
  const n = Number(amount ?? 0);
  return currency === "USD" ? `${usd.format(n)} $` : `${iqd.format(Math.round(n))} د.ع`;
}

/** Parses what people type: "1,350,000", "١٣٥٠٠٠٠", " 600.5 ". Returns null when it is not a number. */
export function parseAmount(input: FormDataEntryValue | null | undefined): number | null {
  if (typeof input !== "string") return null;
  const ascii = input
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٬,\s]/g, "")
    .replace(/٫/g, ".");
  if (!/^\d+(\.\d+)?$/.test(ascii)) return null;
  return Number(ascii);
}

/** "1,350,000" with no currency, for places that print the unit separately. */
export const formatAmount = (v: unknown) => Math.round(Number(v ?? 0)).toLocaleString("en-US");
