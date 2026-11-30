export const SALE_STATUS = {
  active: { label: "جارية", tone: "due" },
  completed: { label: "مسددة", tone: "paid" },
  cancelled: { label: "ملغاة", tone: "neutral" },
} as const;

export const PAYMENT_KIND = { down_payment: "مقدمة", installment: "قسط", payoff: "تسديد كامل", cash_sale: "بيع نقدي" } as const;
