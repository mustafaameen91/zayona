"use client";

import { useActionState } from "react";
import { giveAdvance } from "../actions";
import { ActionForm, Field, FormMessage, Panel, SubmitButton, errProps, type FormState } from "@/components/ui";

export function AdvanceForm({ employeeId, currencyLabel, today }: { employeeId: string; currencyLabel: string; today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(giveAdvance, {});
  return (
    <Panel className="p-5">
      <h2 className="text-[16px] font-semibold">سلفة جديدة</h2>
      <p className="mt-1 mb-4 text-[13.5px] text-ink-soft">تطلع من الصندوق اليوم، وتنخصم من الراتب بالمسير بالمبلغ اللي تحدده كل شهر.</p>
      <ActionForm action={action} state={state} pending={pending} className="grid gap-4">
        <input type="hidden" name="employee_id" value={employeeId} />
        <Field label={`المبلغ (${currencyLabel}، نفس عملة الراتب)`} name="amount" error={state.fieldErrors?.amount}>
          <input id="amount" name="amount" inputMode="decimal" dir="ltr" className="field text-start" {...errProps("amount", state)} />
        </Field>
        <Field label="التاريخ" name="given_on">
          <input id="given_on" name="given_on" type="date" dir="ltr" className="field text-start" defaultValue={today} />
        </Field>
        <Field label="ملاحظات" name="notes">
          <input id="notes" name="notes" className="field" />
        </Field>
        <FormMessage state={state} />
        <SubmitButton pendingText="جارِ التسجيل…">تسجيل السلفة</SubmitButton>
      </ActionForm>
    </Panel>
  );
}
