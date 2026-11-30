export const PO_STATUS = {
  draft: { label: "مسودة", tone: "due" },
  received: { label: "مستلم", tone: "paid" },
  cancelled: { label: "ملغي", tone: "neutral" },
} as const;

export const PO_PAYMENT = { cash: "نقد", credit: "آجل" } as const;
