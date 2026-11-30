"use client";

import { startTransition, useActionState, useState } from "react";
import { saveMarkups } from "../actions";
import { Panel, FormMessage, type FormState } from "@/components/ui";
import { formatMoney, parseAmount } from "@/lib/money";
import { count } from "@/lib/dates";

type Term = { id: string; months: number; plan: string; frequency: string };
type Markup = { term_id: string; markup_type: "percent" | "fixed"; markup_value: number };

export function MarkupsForm({ productId, cashPrice, terms, markups }: { productId: string; cashPrice: number; terms: Term[]; markups: Markup[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveMarkups, {});
  const initial = Object.fromEntries(markups.map((m) => [m.term_id, { type: m.markup_type, value: String(m.markup_value) }]));
  const [rows, setRows] = useState<Record<string, { type: "percent" | "fixed"; value: string }>>(initial);
  const get = (id: string) => rows[id] ?? { type: "percent" as const, value: "" };
  const set = (id: string, patch: Partial<{ type: "percent" | "fixed"; value: string }>) => setRows((r) => ({ ...r, [id]: { ...get(id), ...patch } }));

  return (
    <Panel className="p-5 lg:p-7 mt-6">
      <h2 className="text-[16px] font-semibold">التحميل الافتراضي للأقساط</h2>
      <p className="mt-1 mb-5 text-[14px] text-ink-soft">يطلع لحاله بنقطة البيع ويقدر البائع يغيّره لبيعة وحدة. اتركه فارغ إذا ما تريد قيمة افتراضية.</p>
      {!terms.length ? (
        <p className="text-[14.5px] text-ink-soft">ماكو خطط فعّالة. سوّ خطة من صفحة «خطط الأقساط» أول.</p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            startTransition(() => action(fd)); // not ActionForm: these inputs are controlled and must not reset
          }}
        >
          <input type="hidden" name="product_id" value={productId} />
          <ul className="divide-y divide-line">
            {terms.map((t) => {
              const r = get(t.id);
              const v = parseAmount(r.value);
              const price = v === null ? null : cashPrice + (r.type === "percent" ? Math.round((cashPrice * v) / 100) : v);
              const err = state.fieldErrors?.[`value_${t.id}`];
              return (
                <li key={t.id} className="grid gap-2 py-3 sm:grid-cols-[1fr_9rem_8rem_10rem] sm:items-center">
                  <input type="hidden" name="term_id" value={t.id} />
                  <span className="text-[14.5px]">
                    {t.plan} <span className="text-ink-soft">· {count(t.months, "شهر", "أشهر")}</span>
                  </span>
                  <select name={`type_${t.id}`} aria-label="نوع التحميل" className="field h-10" value={r.type} onChange={(e) => set(t.id, { type: e.target.value as "percent" | "fixed" })}>
                    <option value="percent">نسبة %</option>
                    <option value="fixed">مبلغ ثابت</option>
                  </select>
                  <div>
                    <input name={`value_${t.id}`} aria-label="قيمة التحميل" aria-invalid={err ? true : undefined} inputMode="decimal" dir="ltr" className="field h-10 text-start" value={r.value} onChange={(e) => set(t.id, { value: e.target.value })} placeholder={r.type === "percent" ? "مثل 20" : "مثل 300,000"} />
                    {err && <p className="mt-1 text-[12.5px] text-overdue">{err}</p>}
                  </div>
                  <span className="text-[14px] text-ink-soft sm:text-end">{price === null ? "—" : formatMoney(price)}</span>
                </li>
              );
            })}
          </ul>
          <div className="mt-5 flex flex-col gap-3">
            <FormMessage state={state} />
            <div>
              <button type="submit" disabled={pending} className="btn-primary">
                {pending ? "جارِ الحفظ…" : "حفظ التحميل"}
              </button>
            </div>
          </div>
        </form>
      )}
    </Panel>
  );
}
