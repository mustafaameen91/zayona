"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { createPurchaseOrder } from "../actions";
import { ActionForm, Field, FormMessage, Panel, SubmitButton, errProps, type FormState } from "@/components/ui";
import { formatMoney, parseAmount } from "@/lib/money";

type Option = { id: string; name: string };

export function PurchaseForm({ suppliers, products, defaultRate, today }: { suppliers: Option[]; products: Option[]; defaultRate: number; today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createPurchaseOrder, {});
  const [currency, setCurrency] = useState<"IQD" | "USD">("IQD");
  const [rows, setRows] = useState([{ key: 0, qty: "1", cost: "" }]);
  const e = state.fieldErrors ?? {};
  const total = rows.reduce((s, r) => s + (parseAmount(r.qty) ?? 0) * (parseAmount(r.cost) ?? 0), 0);
  const update = (key: number, patch: Partial<(typeof rows)[number]>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  return (
    <ActionForm action={action} state={state} pending={pending} className="flex flex-col gap-6">
      <Panel className="p-5 lg:p-7">
        <div className="grid gap-5 md:grid-cols-3">
          <Field label="المورد" name="supplier_id" error={e.supplier_id}>
            <select id="supplier_id" name="supplier_id" className="field" defaultValue="" required {...errProps("supplier_id", state)}>
              <option value="" disabled>
                اختر المورد…
              </option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="طريقة الدفع" name="payment" hint="النقد ينسجل تسديد للمورد وقت الاستلام. الآجل يبقى دين بذمتنا.">
            <select id="payment" name="payment" className="field" defaultValue="cash">
              <option value="cash">نقد</option>
              <option value="credit">آجل</option>
            </select>
          </Field>
          <Field label="تاريخ الأمر" name="order_date">
            <input id="order_date" name="order_date" type="date" dir="ltr" className="field text-start" defaultValue={today} />
          </Field>
          <Field label="عملة الشراء" name="currency">
            <select id="currency" name="currency" className="field" value={currency} onChange={(ev) => setCurrency(ev.target.value as "IQD" | "USD")}>
              <option value="IQD">دينار عراقي</option>
              <option value="USD">دولار أمريكي</option>
            </select>
          </Field>
          {currency === "USD" && (
            <Field label="سعر الصرف (دينار لكل دولار)" name="fx_rate" error={e.fx_rate} hint="كلفة المخزون تنحسب بالدينار بهذا السعر وتثبت.">
              <input id="fx_rate" name="fx_rate" inputMode="decimal" dir="ltr" className="field text-start" defaultValue={defaultRate} required {...errProps("fx_rate", state)} />
            </Field>
          )}
          <div className={currency === "USD" ? "" : "md:col-span-2"}>
            <Field label="ملاحظات" name="notes">
              <input id="notes" name="notes" className="field" />
            </Field>
          </div>
        </div>
      </Panel>

      <Panel className="p-5 lg:p-7">
        <h2 className="text-[16px] font-semibold mb-4">الأصناف</h2>
        <ol className="flex flex-col gap-4">
          {rows.map((r, i) => (
            <li key={r.key} className="grid gap-3 md:grid-cols-[2fr_6rem_9rem_2fr_auto] items-start border-b border-line pb-4 last:border-0">
              <div>
                <label className="sr-only" htmlFor={`p${r.key}`}>
                  المنتج
                </label>
                <select id={`p${r.key}`} name="product_id" className="field" defaultValue="" required>
                  <option value="" disabled>
                    اختر المنتج…
                  </option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                {e[`row${i}`] && <p className="mt-1.5 text-[13px] text-overdue">{e[`row${i}`]}</p>}
              </div>
              <input name="qty" aria-label="الكمية" placeholder="الكمية" inputMode="numeric" dir="ltr" className="field text-start" value={r.qty} onChange={(ev) => update(r.key, { qty: ev.target.value })} />
              <input name="unit_cost" aria-label={`كلفة الوحدة بال${currency === "USD" ? "دولار" : "دينار"}`} placeholder={currency === "USD" ? "كلفة الوحدة $" : "كلفة الوحدة د.ع"} inputMode="decimal" dir="ltr" className="field text-start" value={r.cost} onChange={(ev) => update(r.key, { cost: ev.target.value })} />
              <textarea name="serials" aria-label="أرقام IMEI أو تسلسلية (اختياري)" placeholder="IMEI أو رقم تسلسلي، كل واحد بسطر (اختياري)" rows={1} dir="ltr" className="field h-11 py-2.5 text-start resize-y" />
              <button type="button" aria-label="حذف الصنف" disabled={rows.length === 1} onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))} className="grid place-items-center h-11 w-11 rounded-[var(--radius-control)] text-ink-soft hover:bg-overdue-soft hover:text-overdue disabled:opacity-30">
                <Trash2 size={18} aria-hidden />
              </button>
            </li>
          ))}
        </ol>
        {e.items && <p className="mt-2 text-[13px] text-overdue">{e.items}</p>}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <button type="button" className="btn-quiet" onClick={() => setRows((rs) => [...rs, { key: Math.max(...rs.map((x) => x.key)) + 1, qty: "1", cost: "" }])}>
            <Plus size={18} aria-hidden /> صنف آخر
          </button>
          <p className="text-[15px]">
            المجموع: <strong className="font-semibold">{formatMoney(total, currency)}</strong>
          </p>
        </div>
      </Panel>

      <div className="flex flex-col gap-4">
        <FormMessage state={state} />
        <div className="flex gap-2">
          <SubmitButton>حفظ أمر الشراء</SubmitButton>
          <Link href="/purchases" className="btn-quiet">
            إلغاء
          </Link>
        </div>
      </div>
    </ActionForm>
  );
}
