"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveProduct } from "./actions";
import { CATEGORIES } from "@/lib/catalog";
import { ActionForm, Field, FormMessage, Panel, SubmitButton, errProps, type FormState } from "@/components/ui";
import type { Database } from "@/lib/database.types";

type Product = Database["public"]["Tables"]["products"]["Row"];

export function ProductForm({ product, imageUrl }: { product?: Product; imageUrl?: string | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProduct, {});
  const e = state.fieldErrors ?? {};

  return (
    <ActionForm action={action} state={state} pending={pending}>
      {product && <input type="hidden" name="id" value={product.id} />}
      <Panel className="p-5 lg:p-7">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="md:col-span-2">
            <Field label="اسم المنتج" name="name" error={e.name}>
              <input id="name" name="name" className="field" defaultValue={product?.name} required {...errProps("name", state)} />
            </Field>
          </div>
          <Field label="التصنيف" name="category" error={e.category}>
            <select id="category" name="category" className="field" defaultValue={product?.category ?? ""} required {...errProps("category", state)}>
              <option value="" disabled>
                اختر…
              </option>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="السعر النقدي (دينار)" name="cash_price" error={e.cash_price} hint="سعر البيع نقداً. سعر الأقساط ينحسب منه.">
            <input id="cash_price" name="cash_price" inputMode="numeric" dir="ltr" className="field text-start" defaultValue={product?.cash_price ?? ""} required {...errProps("cash_price", state)} />
          </Field>
          <Field label="الماركة" name="brand">
            <input id="brand" name="brand" className="field" defaultValue={product?.brand ?? ""} />
          </Field>
          <Field label="الموديل" name="model">
            <input id="model" name="model" className="field" defaultValue={product?.model ?? ""} />
          </Field>
          <Field label="تنبيه المخزون عند" name="low_stock_threshold" error={e.low_stock_threshold} hint="إذا نزلت الكمية لهذا الرقم أو أقل، يتعلّم المنتج «منخفض».">
            <input id="low_stock_threshold" name="low_stock_threshold" inputMode="numeric" dir="ltr" className="field text-start" defaultValue={product?.low_stock_threshold ?? 0} {...errProps("low_stock_threshold", state)} />
          </Field>
          <Field label="صورة المنتج" name="image" error={e.image} hint="اختياري. أقصى حجم 5 ميغا.">
            <input id="image" name="image" type="file" accept="image/*" className="block w-full text-[14px] file:me-3 file:h-10 file:px-4 file:rounded-[var(--radius-control)] file:border file:border-line file:bg-ground file:text-ink" {...errProps("image", state)} />
          </Field>
          {imageUrl && (
            <div className="md:col-span-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imageUrl} alt={product?.name ?? ""} className="h-32 w-32 rounded-[var(--radius-control)] border border-line object-cover" />
            </div>
          )}
          {product && (
            <label className="md:col-span-2 flex items-center gap-2.5 text-[14.5px]">
              <input type="checkbox" name="active" defaultChecked={product.active} className="h-5 w-5 accent-velvet-900" />
              المنتج فعّال (يظهر بنقطة البيع)
            </label>
          )}
        </div>
        <div className="mt-6 flex flex-col gap-4">
          <FormMessage state={state} />
          <div className="flex gap-2">
            <SubmitButton>{product ? "حفظ التعديلات" : "إضافة المنتج"}</SubmitButton>
            <Link href="/products" className="btn-quiet">
              إلغاء
            </Link>
          </div>
        </div>
      </Panel>
    </ActionForm>
  );
}
