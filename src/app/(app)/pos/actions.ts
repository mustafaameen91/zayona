"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { dueDates, quote, schedule, type Adjust } from "@/lib/installments";
import type { FormState } from "@/components/ui";

export type CartLine = { product_id: string; qty: number; stock_unit_id?: string | null };

export type SalePayload =
  | {
      kind: "cash";
      customer_id: string | null;
      rep_id: string | null;
      currency: "IQD" | "USD";
      fx_rate: number;
      discount: Adjust | null;
      notes: string;
      items: CartLine[];
    }
  | {
      kind: "installment";
      customer_id: string;
      rep_id: string | null;
      term_id: string;
      product_id: string;
      stock_unit_id: string | null;
      markup: Adjust;
      discount: Adjust | null;
      down_payment: number;
      notes: string;
    };

const validAdjust = (a: Adjust | null) => !a || (["percent", "fixed"].includes(a.type) && Number.isFinite(a.value) && a.value >= 0);

export async function createSale(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  let p: SalePayload;
  try {
    p = JSON.parse(String(fd.get("payload")));
  } catch {
    return { error: "بيانات البيعة غير صحيحة." };
  }
  if (!validAdjust(p.discount)) return { error: "الخصم غير صحيح." };
  const saleDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Baghdad" }).format(new Date());

  let rpcPayload: Record<string, unknown>;
  if (p.kind === "cash") {
    if (!p.items?.length) return { error: "السلة فارغة." };
    if (p.items.some((i) => !Number.isInteger(i.qty) || i.qty < 1)) return { error: "الكمية لازم تكون عدد صحيح." };
    if (p.currency === "USD" && !(p.fx_rate >= 100)) return { error: "اكتب سعر الصرف." };
    rpcPayload = {
      kind: "cash",
      customer_id: p.customer_id || null,
      rep_id: p.rep_id || null,
      sale_date: saleDate,
      currency: p.currency,
      fx_rate: p.fx_rate,
      discount_type: p.discount?.type ?? null,
      discount_value: p.discount?.value ?? null,
      notes: p.notes,
      items: p.items,
    };
  } else {
    if (!p.customer_id) return { error: "اختر العميل." };
    if (!validAdjust(p.markup)) return { error: "التحميل غير صحيح." };
    // Price from the database, never from the browser.
    const [{ data: product }, { data: term }, settings] = await Promise.all([
      supabase.from("products").select("cash_price").eq("id", p.product_id).single(),
      supabase.from("plan_terms").select("months, installment_plans(frequency)").eq("id", p.term_id).single(),
      getSettings(supabase),
    ]);
    if (!product || !term?.installment_plans) return { error: "المنتج أو الخطة غير موجودة." };
    let q;
    try {
      q = quote(Number(product.cash_price), p.markup, p.discount, Math.round(p.down_payment || 0));
    } catch (e) {
      return { error: (e as Error).message };
    }
    const plan = schedule(q.remaining, dueDates(saleDate, term.installment_plans.frequency, term.months), settings.rounding_unit);
    rpcPayload = {
      kind: "installment",
      customer_id: p.customer_id,
      rep_id: p.rep_id || null,
      sale_date: saleDate,
      term_id: p.term_id,
      discount_type: p.discount?.type ?? null,
      discount_value: p.discount?.value ?? null,
      down_payment: q.downPayment,
      notes: p.notes,
      items: [{ product_id: p.product_id, qty: 1, markup_type: p.markup.type, markup_value: p.markup.value, stock_unit_id: p.stock_unit_id }],
      schedule: plan.map((i) => ({ seq: i.seq, due_date: i.dueDate, amount: i.amount })),
    };
  }

  const { data: saleId, error } = await supabase.rpc("create_sale", { payload: rpcPayload as never });
  if (error) return { error: error.message.startsWith("new row") ? "تعذر حفظ البيعة." : error.message };

  revalidatePath("/sales");
  revalidatePath("/inventory");
  redirect(`/sales/${saleId}`);
}
