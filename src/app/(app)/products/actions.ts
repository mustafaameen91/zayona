"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { CATEGORIES, optional, str, type Category } from "@/lib/catalog";
import { parseAmount } from "@/lib/money";
import type { FormState } from "@/components/ui";
import { readUpload } from "@/lib/uploads";

const MAX_IMAGE = 5 * 1024 * 1024;

export async function saveProduct(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const id = str(fd.get("id")) || null;
  const name = str(fd.get("name"));
  const category = str(fd.get("category")) as Category;
  const cashPrice = parseAmount(fd.get("cash_price"));
  const threshold = parseAmount(fd.get("low_stock_threshold") || "0");
  const image = fd.get("image");

  const fieldErrors: Record<string, string> = {};
  if (!name) fieldErrors.name = "اكتب اسم المنتج.";
  if (!CATEGORIES.some((c) => c.value === category)) fieldErrors.category = "اختر التصنيف.";
  if (cashPrice === null) fieldErrors.cash_price = "اكتب السعر النقدي بالدينار، أرقام فقط.";
  if (threshold === null || !Number.isInteger(threshold)) fieldErrors.low_stock_threshold = "عدد صحيح، مثل 2.";
  const upload = image instanceof File && image.size > 0 ? await readUpload(image, ["jpg", "png", "webp", "heic"], MAX_IMAGE) : null;
  if (upload && "error" in upload) fieldErrors.image = upload.error!;
  if (Object.keys(fieldErrors).length) return { fieldErrors };

  const row = {
    name,
    category,
    brand: optional(fd.get("brand")),
    model: optional(fd.get("model")),
    cash_price: cashPrice!,
    low_stock_threshold: threshold!,
    active: id ? fd.get("active") === "on" : true,
  };

  const { data, error } = id
    ? await supabase.from("products").update(row).eq("id", id).select("id").single()
    : await supabase.from("products").insert(row).select("id").single();
  if (error) return { error: "تعذر حفظ المنتج. حاول مرة ثانية." };

  if (upload && !("error" in upload)) {
    const path = `${data.id}/${upload.name}`;
    const up = await supabase.storage.from("products").upload(path, upload.bytes, { contentType: upload.contentType });
    if (up.error) return { error: "انحفظ المنتج بس الصورة ما انرفعت. افتح المنتج وارفعها مرة ثانية." };
    await supabase.from("products").update({ image_path: path }).eq("id", data.id);
  }

  revalidatePath("/products");
  redirect("/products");
}

/** Saves the default installment markup for each plan term. An empty value removes that term's default. */
export async function saveMarkups(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const productId = str(fd.get("product_id"));
  const termIds = fd.getAll("term_id").map(String);
  const upserts: { product_id: string; term_id: string; markup_type: "percent" | "fixed"; markup_value: number }[] = [];
  const removals: string[] = [];
  const fieldErrors: Record<string, string> = {};

  for (const termId of termIds) {
    const raw = str(fd.get(`value_${termId}`));
    const type = fd.get(`type_${termId}`) === "fixed" ? "fixed" : "percent";
    if (!raw) {
      removals.push(termId);
      continue;
    }
    const value = parseAmount(raw);
    if (value === null) fieldErrors[`value_${termId}`] = "رقم فقط.";
    else if (type === "percent" && value > 1000) fieldErrors[`value_${termId}`] = "نسبة غير منطقية.";
    else upserts.push({ product_id: productId, term_id: termId, markup_type: type, markup_value: value });
  }
  if (Object.keys(fieldErrors).length) return { fieldErrors, error: "صحّح الحقول المعلّمة." };

  if (upserts.length) {
    const { error } = await supabase.from("product_markups").upsert(upserts, { onConflict: "product_id,term_id" });
    if (error) return { error: "تعذر حفظ التحميل." };
  }
  if (removals.length) await supabase.from("product_markups").delete().eq("product_id", productId).in("term_id", removals);
  revalidatePath(`/products/${productId}`);
  return { ok: "انحفظ التحميل الافتراضي." };
}
