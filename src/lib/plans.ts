import type { Frequency } from "@/lib/installments";

export const FREQUENCIES: { value: Frequency; label: string; unit: string }[] = [
  { value: "daily", label: "يومي", unit: "يوم" },
  { value: "weekly", label: "أسبوعي", unit: "أسبوع" },
  { value: "monthly", label: "شهري", unit: "شهر" },
];
export const frequencyLabel = (f: Frequency) => FREQUENCIES.find((x) => x.value === f)?.label ?? f;

/** "4، 5، 6" or "4,5,6" → [4, 5, 6]; null if any entry is not a month count between 1 and 60. */
export function parseMonths(input: string): number[] | null {
  const parts = input.split(/[\s,،]+/).filter(Boolean);
  const nums = parts.map((p) => Number(p.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))));
  if (!nums.length || nums.some((n) => !Number.isInteger(n) || n < 1 || n > 60)) return null;
  return [...new Set(nums)].sort((a, b) => a - b);
}
