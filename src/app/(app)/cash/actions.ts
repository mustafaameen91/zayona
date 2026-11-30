"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { optional, str } from "@/lib/catalog";
import { parseAmount } from "@/lib/money";
import type { FormState } from "@/components/ui";

export async function createTransfer(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const from = fd.get("from_currency") === "USD" ? "USD" : "IQD";
  const to = from === "USD" ? "IQD" : "USD";
  const amount = parseAmount(fd.get("amount_from"));
  const rate = parseAmount(fd.get("fx_rate"));
  const fieldErrors: Record<string, string> = {};
  if (!amount) fieldErrors.amount_from = "اكتب المبلغ.";
  if (!rate || rate < 100 || rate > 100000) fieldErrors.fx_rate = "سعر صرف غير منطقي.";
  if (Object.keys(fieldErrors).length) return { fieldErrors };

  // IQD per USD: selling dollars gives amount × rate dinars; buying dollars gives amount ÷ rate.
  const amountTo = from === "USD" ? Math.round(amount! * rate!) : Math.round((amount! / rate!) * 100) / 100;
  if (amountTo <= 0) return { fieldErrors: { amount_from: "المبلغ صغير جداً، ناتج التحويل يطلع صفر." } };
  const { data: box } = await supabase.from("box_balances").select("balance").eq("box", from).single();
  if (box && Number(box.balance) < amount!) return { error: `رصيد صندوق ${from === "USD" ? "الدولار" : "الدينار"} ما يكفي.` };

  const { error } = await supabase.from("box_transfers").insert({
    from_currency: from,
    to_currency: to,
    amount_from: amount!,
    amount_to: amountTo,
    fx_rate: rate!,
    entry_date: str(fd.get("entry_date")) || undefined,
    notes: optional(fd.get("notes")),
  });
  if (error) return { error: error.code === "P0001" ? error.message : "تعذر تسجيل التحويل." };
  revalidatePath("/cash");
  return { ok: "انسجل التحويل." };
}

export async function setOpening(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const box = fd.get("box") === "USD" ? "USD" : "IQD";
  const amount = parseAmount(fd.get("amount"));
  if (amount === null) return { fieldErrors: { amount: "اكتب المبلغ الموجود بالصندوق." } };
  const { error } = await supabase.from("opening_balances").insert({ box, amount, entry_date: str(fd.get("entry_date")) || undefined, notes: optional(fd.get("notes")) });
  if (error) return { error: error.code === "23505" ? "الرصيد الافتتاحي لهذا الصندوق مسجل مسبقاً." : "تعذر الحفظ." };
  revalidatePath("/cash");
  return { ok: "انسجل الرصيد الافتتاحي." };
}
