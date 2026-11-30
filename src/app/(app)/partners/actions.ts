"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { optional, str } from "@/lib/catalog";
import { parseAmount } from "@/lib/money";
import { readCurrency } from "@/lib/fx";
import type { FormState } from "@/components/ui";

export async function addPartner(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const name = str(fd.get("name"));
  if (!name) return { fieldErrors: { name: "اكتب اسم الشريك." } };
  const { error } = await supabase.from("partners").insert({ name });
  if (error) return { error: error.code === "23505" ? "الشريك موجود." : "تعذر الإضافة." };
  revalidatePath("/partners");
  return { ok: `انضاف ${name}.` };
}

export async function recordPartnerMoney(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const kind = fd.get("kind") === "repayment" ? "repayment" : "injection";
  const partnerId = str(fd.get("partner_id"));
  const amount = parseAmount(fd.get("amount"));
  const cur = readCurrency(fd);
  const fieldErrors: Record<string, string> = {};
  if (!partnerId) fieldErrors.partner_id = "اختر الشريك.";
  if (!amount) fieldErrors.amount = "اكتب المبلغ.";
  if ("error" in cur) fieldErrors.fx_rate = cur.error;
  if (Object.keys(fieldErrors).length || "error" in cur) return { fieldErrors };

  if (kind === "repayment") {
    const [{ data: bal }, { data: box }] = await Promise.all([
      supabase.from("partner_balances").select("owed_iqd").eq("partner_id", partnerId).single(),
      supabase.from("box_balances").select("balance").eq("box", cur.currency).single(),
    ]);
    if (bal && amount! * cur.fx_rate > Number(bal.owed_iqd) + 0.5) return { error: `المبلغ أكبر من اللي بذمة الشركة للشريك (${Number(bal.owed_iqd).toLocaleString("en-US")} د.ع).` };
    if (box && Number(box.balance) < amount!) return { error: "رصيد الصندوق ما يكفي." };
  }

  const row = { partner_id: partnerId, amount: amount!, currency: cur.currency, fx_rate: cur.fx_rate, entry_date: str(fd.get("entry_date")) || undefined, notes: optional(fd.get("notes")) };
  const { error } = kind === "injection" ? await supabase.from("partner_injections").insert(row) : await supabase.from("partner_repayments").insert(row);
  if (error) return { error: error.code === "P0001" ? error.message : "تعذر التسجيل." };
  revalidatePath("/partners");
  revalidatePath("/cash");
  return { ok: kind === "injection" ? "انسجل التعزيز ودخل الصندوق." : "انسجل التسديد للشريك." };
}

export async function renamePartner(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const name = str(fd.get("name"));
  if (!name) return { error: "الاسم فارغ." };
  const { error } = await supabase.from("partners").update({ name }).eq("id", str(fd.get("id")));
  if (error) return { error: error.code === "23505" ? "الاسم مستخدم لشريك ثاني." : "تعذر الحفظ." };
  revalidatePath("/partners");
  return { ok: "انحفظ الاسم." };
}
