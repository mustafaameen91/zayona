"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { optional, str } from "@/lib/catalog";
import { parseAmount } from "@/lib/money";
import { readCurrency } from "@/lib/fx";
import type { FormState } from "@/components/ui";

type Line = { product_id: string; qty: number; unit_cost: number; serials: string[] };

export async function createPurchaseOrder(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const supplierId = str(fd.get("supplier_id"));
  const payment = fd.get("payment") === "credit" ? "credit" : "cash";
  const cur = readCurrency(fd);

  const fieldErrors: Record<string, string> = {};
  if (!supplierId) fieldErrors.supplier_id = "اختر المورد.";
  if ("error" in cur) fieldErrors.fx_rate = cur.error;

  // Rows arrive as parallel arrays: product_id[], qty[], unit_cost[], serials[].
  const products = fd.getAll("product_id").map(String);
  const qtys = fd.getAll("qty");
  const costs = fd.getAll("unit_cost");
  const serialsRaw = fd.getAll("serials").map(String);
  const lines: Line[] = [];
  products.forEach((pid, i) => {
    if (!pid) return;
    const qty = parseAmount(qtys[i]);
    const cost = parseAmount(costs[i]);
    const serials = (serialsRaw[i] ?? "").split(/[\n,،]+/).map((s) => s.trim()).filter(Boolean);
    if (!qty || !Number.isInteger(qty)) fieldErrors[`row${i}`] = "الكمية لازم تكون عدد صحيح أكبر من صفر.";
    else if (cost === null) fieldErrors[`row${i}`] = "اكتب كلفة الوحدة.";
    else if (serials.length > qty) fieldErrors[`row${i}`] = `أدخلت ${serials.length} رقم تسلسلي والكمية ${qty} بس.`;
    else lines.push({ product_id: pid, qty, unit_cost: cost, serials });
  });
  if (!lines.length && !Object.keys(fieldErrors).some((k) => k.startsWith("row"))) fieldErrors.items = "أضف منتج واحد على الأقل.";
  const serials = lines.flatMap((l) => l.serials);
  const repeated = serials.find((s, i) => serials.indexOf(s) !== i);
  if (repeated) fieldErrors.items = `الرقم التسلسلي ${repeated} مكرر بالأمر.`;
  else if (serials.length) {
    const { data: existing } = await supabase.from("stock_units").select("serial").in("serial", serials).limit(1);
    if (existing?.length) fieldErrors.items = `الرقم التسلسلي ${existing[0].serial} موجود بالمخزن مسبقاً.`;
  }
  if (Object.keys(fieldErrors).length || "error" in cur) return { fieldErrors, error: "صحّح الحقول المعلّمة." };

  const { data: po, error } = await supabase
    .from("purchase_orders")
    .insert({ supplier_id: supplierId, payment, currency: cur.currency, fx_rate: cur.fx_rate, order_date: str(fd.get("order_date")) || undefined, notes: optional(fd.get("notes")) })
    .select("id")
    .single();
  if (error) return { error: "تعذر إنشاء أمر الشراء. حاول مرة ثانية." };

  const items = await supabase.from("purchase_order_items").insert(lines.map((l) => ({ ...l, purchase_order_id: po.id })));
  if (items.error) {
    await supabase.from("purchase_orders").delete().eq("id", po.id); // keep no half-written order
    return { error: items.error.message.includes("unique") ? "أحد الأرقام التسلسلية مكرر." : "تعذر حفظ أصناف الأمر. حاول مرة ثانية." };
  }

  revalidatePath("/purchases");
  redirect(`/purchases/${po.id}`);
}

export async function receivePurchaseOrder(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const id = str(fd.get("id"));
  const { error } = await supabase.rpc("receive_purchase_order", { po_id: id });
  if (error) {
    const msg = error.message.includes("stock_units_serial_key") ? "أحد الأرقام التسلسلية موجود مسبقاً بالمخزن." : error.message;
    return { error: msg };
  }
  revalidatePath(`/purchases/${id}`);
  revalidatePath("/purchases");
  return { ok: "انستلم الأمر ودخلت البضاعة للمخزن." };
}

export async function cancelPurchaseOrder(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const id = str(fd.get("id"));
  const { data, error } = await supabase.from("purchase_orders").update({ status: "cancelled" }).eq("id", id).eq("status", "draft").select("id");
  if (error || !data?.length) return { error: "تعذر الإلغاء. الأمر مستلم أو ملغي مسبقاً." };
  revalidatePath(`/purchases/${id}`);
  revalidatePath("/purchases");
  return { ok: "انلغى أمر الشراء." };
}
