export const LEDGER_KIND: Record<string, string> = {
  opening: "رصيد افتتاحي",
  cash_sale: "بيع نقدي",
  down_payment: "مقدمة",
  installment: "قسط",
  payoff: "تسديد كامل",
  supplier_payment: "تسديد مورد",
  expense: "مصروف",
  injection: "تعزيز صندوق",
  partner_repayment: "تسديد لشريك",
  transfer_out: "تحويل صادر",
  transfer_in: "تحويل وارد",
  salary: "رواتب",
  advance: "سلفة موظف",
};

/** Where a ledger row's source record lives. */
export function ledgerHref(source: string, linkId: string | null): string | null {
  switch (source) {
    case "payment":
      return linkId && `/sales/${linkId}`;
    case "supplier_payment":
      return linkId && `/suppliers/${linkId}`;
    case "expense":
      return "/expenses";
    case "advance":
      return linkId && `/employees/${linkId}`;
    case "partner_injection":
    case "partner_repayment":
      return "/partners";
    default:
      return null;
  }
}

/** First and day-after-last of a YYYY-MM month. */
export function monthRange(month: string) {
  const [y, m] = month.split("-").map(Number);
  return { start: `${month}-01`, end: new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10) };
}

export const readMonth = (v: unknown, fallback: string) => (typeof v === "string" && /^\d{4}-\d{2}$/.test(v) ? v : fallback);
