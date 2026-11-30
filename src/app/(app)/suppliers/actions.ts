"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { optional, str } from "@/lib/catalog";
import { parseAmount } from "@/lib/money";
import { readCurrency } from "@/lib/fx";
import type { FormState } from "@/components/ui";

export async function saveSupplier(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const id = str(fd.get("id")) || null;
  const name = str(fd.get("name"));
  if (!name) return { fieldErrors: { name: "اكتب اسم المورد." } };

  const row = { name, phone: optional(fd.get("phone")), address: optional(fd.get("address")), notes: optional(fd.get("notes")), active: id ? fd.get("active") === "on" : true };
  const { data, error } = id
    ? await supabase.from("suppliers").update(row).eq("id", id).select("id").single()
    : await supabase.from("suppliers").insert(row).select("id").single();
  if (error) return { error: "تعذر حفظ المورد. حاول مرة ثانية." };

  revalidatePath("/suppliers");
  redirect(`/suppliers/${data.id}`);
}

export async function addSupplierPayment(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const supplierId = str(fd.get("supplier_id"));
  const amount = parseAmount(fd.get("amount"));
  const cur = readCurrency(fd);
  const fieldErrors: Record<string, string> = {};
  if (!amount) fieldErrors.amount = "اكتب مبلغ التسديد.";
  if ("error" in cur) fieldErrors.fx_rate = cur.error;
  if (Object.keys(fieldErrors).length || "error" in cur) return { fieldErrors };

  const { error } = await supabase.from("supplier_payments").insert({
    supplier_id: supplierId,
    amount: amount!,
    currency: cur.currency,
    fx_rate: cur.fx_rate,
    paid_on: str(fd.get("paid_on")) || undefined,
    notes: optional(fd.get("notes")),
  });
  if (error) return { error: error.code === "P0001" ? error.message : "تعذر تسجيل التسديد. حاول مرة ثانية." };

  revalidatePath(`/suppliers/${supplierId}`);
  return { ok: "انسجل التسديد." };
}
