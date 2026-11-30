"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { optional, str } from "@/lib/catalog";
import { parseAmount } from "@/lib/money";
import { readCurrency } from "@/lib/fx";
import type { FormState } from "@/components/ui";
import { readUpload } from "@/lib/uploads";

const MAX_RECEIPT = 8 * 1024 * 1024;

export async function addExpense(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const typeId = str(fd.get("type_id"));
  const amount = parseAmount(fd.get("amount"));
  const cur = readCurrency(fd);
  const receipt = fd.get("receipt");
  const fieldErrors: Record<string, string> = {};
  if (!typeId) fieldErrors.type_id = "اختر نوع المصروف.";
  if (!amount) fieldErrors.amount = "اكتب المبلغ.";
  if ("error" in cur) fieldErrors.fx_rate = cur.error;
  const upload = receipt instanceof File && receipt.size > 0 ? await readUpload(receipt, ["jpg", "png", "webp", "heic", "pdf"], MAX_RECEIPT) : null;
  if (upload && "error" in upload) fieldErrors.receipt = upload.error!;
  if (Object.keys(fieldErrors).length || "error" in cur) return { fieldErrors };

  let receiptPath: string | null = null;
  if (upload && !("error" in upload)) {
    receiptPath = `${new Date().toISOString().slice(0, 7)}/${upload.name}`;
    const up = await supabase.storage.from("receipts").upload(receiptPath, upload.bytes, { contentType: upload.contentType });
    if (up.error) return { error: "تعذر رفع الإيصال. المصروف ما انسجل، حاول مرة ثانية." };
  }

  const { error } = await supabase.from("expenses").insert({
    type_id: typeId,
    amount: amount!,
    currency: cur.currency,
    fx_rate: cur.fx_rate,
    spent_on: str(fd.get("spent_on")) || undefined,
    paid_by: optional(fd.get("paid_by")),
    received_by: optional(fd.get("received_by")),
    notes: optional(fd.get("notes")),
    receipt_path: receiptPath,
  });
  if (error) {
    if (receiptPath) await supabase.storage.from("receipts").remove([receiptPath]); // no orphan receipt for a refused expense
    return { error: error.code === "P0001" ? error.message : "تعذر تسجيل المصروف." };
  }
  revalidatePath("/expenses");
  revalidatePath("/cash");
  return { ok: "انسجل المصروف وطلع من الصندوق." };
}

export async function addExpenseType(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const name = str(fd.get("name"));
  if (!name) return { fieldErrors: { name: "اكتب اسم النوع." } };
  const { error } = await supabase.from("expense_types").insert({ name });
  if (error) return { error: error.code === "23505" ? "النوع موجود." : "تعذر الإضافة." };
  revalidatePath("/expenses");
  return { ok: "انضاف النوع." };
}

export async function toggleExpenseType(fd: FormData) {
  const { supabase } = await requireUser();
  await supabase.from("expense_types").update({ active: fd.get("active") === "true" }).eq("id", str(fd.get("id")));
  revalidatePath("/expenses");
}
