"use client";

import { useActionState } from "react";
import { setOpening } from "./actions";
import { ActionForm, Field, FormMessage, Panel, SubmitButton, errProps, type FormState } from "@/components/ui";

export function OpeningForm({ boxes, today }: { boxes: ("IQD" | "USD")[]; today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(setOpening, {});
  return (
    <Panel className="p-5 border-gold-500/60 bg-gold-100/40">
      <h2 className="text-[16px] font-semibold">الرصيد الافتتاحي</h2>
      <p className="mt-1 mb-4 text-[13.5px] text-ink-soft">الكاش الموجود بالصندوق يوم تبدون بالنظام. ينسجل مرة وحدة لكل صندوق وما يتعدل، فاحسبه زين قبل الحفظ.</p>
      <ActionForm action={action} state={state} pending={pending} className="grid gap-4">
        <Field label="الصندوق" name="box">
          <select id="box" name="box" className="field">
            {boxes.map((b) => (
              <option key={b} value={b}>
                {b === "IQD" ? "صندوق الدينار" : "صندوق الدولار"}
              </option>
            ))}
          </select>
        </Field>
        <Field label="المبلغ" name="amount" error={state.fieldErrors?.amount}>
          <input id="amount" name="amount" inputMode="decimal" dir="ltr" className="field text-start" {...errProps("amount", state)} />
        </Field>
        <Field label="التاريخ" name="entry_date">
          <input id="entry_date" name="entry_date" type="date" dir="ltr" className="field text-start" defaultValue={today} />
        </Field>
        <FormMessage state={state} />
        <SubmitButton>تسجيل الرصيد الافتتاحي</SubmitButton>
      </ActionForm>
    </Panel>
  );
}
