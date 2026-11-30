"use client";

import { useActionState, useState } from "react";
import { recordPayment } from "../actions";
import { ActionForm, Field, FormMessage, Panel, SubmitButton, errProps, type FormState } from "@/components/ui";
import { formatMoney } from "@/lib/money";

export function PaymentForm({ saleId, remaining, nextAmount, employees, defaultRate, today }: { saleId: string; remaining: number; nextAmount: number; employees: { id: string; name: string }[]; defaultRate: number; today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(recordPayment, {});
  const [kind, setKind] = useState<"installment" | "payoff">("installment");
  const [currency, setCurrency] = useState<"IQD" | "USD">("IQD");
  const e = state.fieldErrors ?? {};
  return (
    <Panel className="p-5">
      <h2 className="text-[16px] font-semibold mb-4">تسجيل دفعة</h2>
      <ActionForm action={action} state={state} pending={pending} className="grid gap-4">
        <input type="hidden" name="sale_id" value={saleId} />
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="sr-only">نوع الدفعة</legend>
          {(
            [
              ["installment", "قسط"],
              ["payoff", "تسديد كامل"],
            ] as const
          ).map(([k, label]) => (
            <label key={k} className={`flex items-center justify-center h-10 rounded-[var(--radius-control)] border text-[14.5px] cursor-pointer ${kind === k ? "border-velvet-900 bg-velvet-100 font-medium" : "border-line"}`}>
              <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="sr-only" />
              {label}
            </label>
          ))}
        </fieldset>
        <Field label="العملة" name="currency">
          <select id="currency" name="currency" className="field" value={currency} onChange={(ev) => setCurrency(ev.target.value as "IQD" | "USD")}>
            <option value="IQD">دينار</option>
            <option value="USD">دولار</option>
          </select>
        </Field>
        {currency === "USD" && (
          <Field label="سعر الصرف" name="fx_rate" error={e.fx_rate}>
            <input id="fx_rate" name="fx_rate" inputMode="decimal" dir="ltr" className="field text-start" defaultValue={defaultRate} {...errProps("fx_rate", state)} />
          </Field>
        )}
        <Field
          label="المبلغ المستلم"
          name="amount"
          error={e.amount}
          hint={kind === "payoff" ? `لازم يساوي المتبقي: ${formatMoney(remaining)}` : `القسط الجاي ${formatMoney(nextAmount)}. الزيادة تروح للقسط اللي بعده.`}
        >
          <input
            key={`${kind}-${currency}`}
            id="amount"
            name="amount"
            inputMode="decimal"
            dir="ltr"
            className="field text-start"
            defaultValue={currency === "IQD" ? (kind === "payoff" ? remaining : nextAmount) : ""}
            {...errProps("amount", state)}
          />
        </Field>
        <Field label="المستلم" name="received_by">
          <select id="received_by" name="received_by" className="field" defaultValue="">
            <option value="">بالمحل</option>
            {employees.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="التاريخ" name="paid_on">
          <input id="paid_on" name="paid_on" type="date" dir="ltr" className="field text-start" defaultValue={today} />
        </Field>
        <Field label="ملاحظات" name="notes">
          <input id="notes" name="notes" className="field" />
        </Field>
        <FormMessage state={state} />
        <SubmitButton pendingText="جارِ التسجيل…">{kind === "payoff" ? "تسجيل التسديد الكامل" : "تسجيل الدفعة"}</SubmitButton>
      </ActionForm>
    </Panel>
  );
}
