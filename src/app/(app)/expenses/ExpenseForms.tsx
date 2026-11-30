"use client";

import { useActionState } from "react";
import { addExpense, addExpenseType } from "./actions";
import { ActionForm, Field, FormMessage, Panel, SubmitButton, errProps, type FormState } from "@/components/ui";
import { MoneyInputs } from "@/components/forms/MoneyInputs";

export function ExpenseForm({ types, defaultRate, today }: { types: { id: string; name: string }[]; defaultRate: number; today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addExpense, {});
  const e = state.fieldErrors ?? {};
  return (
    <Panel className="p-5">
      <h2 className="text-[16px] font-semibold mb-4">مصروف جديد</h2>
      <ActionForm action={action} state={state} pending={pending} className="grid gap-4">
        <Field label="نوع المصروف" name="type_id" error={e.type_id}>
          <select id="type_id" name="type_id" className="field" defaultValue="" {...errProps("type_id", state)}>
            <option value="" disabled>
              اختر…
            </option>
            {types.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </Field>
        <MoneyInputs state={state} defaultRate={defaultRate} />
        <Field label="التاريخ" name="spent_on">
          <input id="spent_on" name="spent_on" type="date" dir="ltr" className="field text-start" defaultValue={today} />
        </Field>
        <Field label="منو صرف" name="paid_by">
          <input id="paid_by" name="paid_by" className="field" />
        </Field>
        <Field label="منو استلم" name="received_by">
          <input id="received_by" name="received_by" className="field" />
        </Field>
        <Field label="صورة الإيصال" name="receipt" error={e.receipt} hint="اختياري. صورة أو PDF.">
          <input id="receipt" name="receipt" type="file" accept="image/*,application/pdf" capture="environment" className="block w-full text-[14px] file:me-3 file:h-10 file:px-4 file:rounded-[var(--radius-control)] file:border file:border-line file:bg-ground file:text-ink" />
        </Field>
        <Field label="ملاحظات" name="notes">
          <input id="notes" name="notes" className="field" />
        </Field>
        <FormMessage state={state} />
        <SubmitButton pendingText="جارِ التسجيل…">تسجيل المصروف</SubmitButton>
      </ActionForm>
    </Panel>
  );
}

export function TypeForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(addExpenseType, {});
  return (
    <ActionForm action={action} state={state} pending={pending} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <input name="name" aria-label="نوع جديد" placeholder="نوع جديد" className="field h-9 text-[14px]" />
        <SubmitButton className="btn-quiet h-9 text-[14px] shrink-0" pendingText="…">
          إضافة
        </SubmitButton>
      </div>
      <FormMessage state={state} />
    </ActionForm>
  );
}
