// Installment pricing and schedule. Pure functions: the sale action and the POS preview both use these,
// and the database re-checks the totals when the sale is saved.

export type Frequency = "daily" | "weekly" | "monthly";
export type Adjust = { type: "percent" | "fixed"; value: number };

export type Quote = {
  cashPrice: number;
  markupAmount: number;
  priceAfterMarkup: number;
  discountAmount: number;
  total: number;
  downPayment: number;
  remaining: number;
};

/** Cash price → markup → discount (on the marked-up price) → down payment. All IQD, whole dinars. */
export function quote(cashPrice: number, markup: Adjust, discount: Adjust | null, downPayment: number): Quote {
  const markupAmount = Math.round(markup.type === "percent" ? (cashPrice * markup.value) / 100 : markup.value);
  const priceAfterMarkup = cashPrice + markupAmount;
  const discountAmount = !discount ? 0 : Math.round(discount.type === "percent" ? (priceAfterMarkup * discount.value) / 100 : discount.value);
  if (discountAmount > priceAfterMarkup) throw new Error("الخصم أكبر من السعر");
  const total = priceAfterMarkup - discountAmount;
  if (downPayment < 0 || downPayment > total) throw new Error("المقدمة أكبر من المبلغ الكلي");
  return { cashPrice, markupAmount, priceAfterMarkup, discountAmount, total, downPayment, remaining: total - downPayment };
}

const DAY = 86_400_000;

/** Parse/format YYYY-MM-DD as a calendar date (UTC midnight), so time zones never shift a due day. */
const toDate = (iso: string) => new Date(iso + "T00:00:00Z");
const toIso = (d: Date) => d.toISOString().slice(0, 10);

/** Same day N months later, clamped to the month's last day (31 Jan + 1 month = 28/29 Feb). */
export function addMonths(iso: string, months: number): string {
  const d = toDate(iso);
  const day = d.getUTCDate();
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return toIso(target);
}

const addDays = (iso: string, days: number) => toIso(new Date(toDate(iso).getTime() + days * DAY));

/** Due dates. Daily covers every calendar day (no holidays) from the day after the sale to the end of the term. */
export function dueDates(saleDate: string, frequency: Frequency, months: number): string[] {
  if (!Number.isInteger(months) || months < 1) throw new Error("مدة الخطة غير صحيحة");
  if (frequency === "monthly") return Array.from({ length: months }, (_, i) => addMonths(saleDate, i + 1));
  const end = toDate(addMonths(saleDate, months)).getTime();
  const step = frequency === "daily" ? 1 : 7;
  const dates: string[] = [];
  for (let i = step; toDate(saleDate).getTime() + i * DAY <= end; i += step) dates.push(addDays(saleDate, i));
  return dates;
}

export type Installment = { seq: number; dueDate: string; amount: number };

/**
 * Splits `remaining` over the due dates. Each installment is rounded DOWN to `unit` dinars and the last one
 * takes the difference, so the last is never smaller than the others and never negative.
 */
export function schedule(remaining: number, dates: string[], unit: number): Installment[] {
  if (!dates.length) throw new Error("ماكو أقساط");
  if (remaining <= 0) return [];
  const n = dates.length;
  let each = Math.floor(remaining / n / unit) * unit;
  if (each === 0) each = Math.floor(remaining / n); // tiny balances: drop the rounding instead of a zero installment
  return dates.map((dueDate, i) => ({ seq: i + 1, dueDate, amount: i === n - 1 ? remaining - each * (n - 1) : each }));
}
