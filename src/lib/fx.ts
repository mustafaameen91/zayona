import { parseAmount } from "@/lib/money";

/** Reads currency + fx_rate from a form. IQD always has rate 1. */
export function readCurrency(fd: FormData): { currency: "IQD" | "USD"; fx_rate: number } | { error: string } {
  const currency = fd.get("currency") === "USD" ? "USD" : "IQD";
  if (currency === "IQD") return { currency, fx_rate: 1 };
  const rate = parseAmount(fd.get("fx_rate"));
  if (!rate || rate < 100 || rate > 100000) return { error: "سعر الصرف غير منطقي. اكتبه بالدينار لكل دولار، مثل 1480." };
  return { currency, fx_rate: rate };
}
