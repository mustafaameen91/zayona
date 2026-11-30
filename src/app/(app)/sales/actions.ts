"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { optional, str } from "@/lib/catalog";
import { parseAmount } from "@/lib/money";
import { readCurrency } from "@/lib/fx";
import type { FormState } from "@/components/ui";

export async function recordPayment(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const saleId = str(fd.get("sale_id"));
  const kind = fd.get("kind") === "payoff" ? "payoff" : "installment";
  const amount = parseAmount(fd.get("amount"));
  const cur = readCurrency(fd);
  const fieldErrors: Record<string, string> = {};
  if (!amount) fieldErrors.amount = "اكتب المبلغ المستلم.";
  if ("error" in cur) fieldErrors.fx_rate = cur.error;
  if (Object.keys(fieldErrors).length || "error" in cur) return { fieldErrors };

  const { error } = await supabase.rpc("record_payment", {
    p_sale: saleId,
    p_kind: kind,
    p_amount: amount!,
    p_currency: cur.currency,
    p_fx_rate: cur.fx_rate,
    p_paid_on: str(fd.get("paid_on")) || (null as never),
    p_received_by: optional(fd.get("received_by")) as never,
    p_notes: optional(fd.get("notes")) as never,
  });
  if (error) return { error: error.message };

  revalidatePath(`/sales/${saleId}`);
  revalidatePath("/customers");
  return { ok: kind === "payoff" ? "انسجل التسديد الكامل. البيعة مسددة." : "انسجلت الدفعة." };
}
