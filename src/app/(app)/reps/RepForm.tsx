"use client";

import { useActionState } from "react";
import { saveRep } from "../customers/actions";
import { ActionForm, Field, FormMessage, Panel, SubmitButton, errProps, type FormState } from "@/components/ui";

export function RepForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(saveRep, {});
  return (
    <Panel className="p-5">
      <h2 className="text-[16px] font-semibold mb-4">مندوب جديد</h2>
      <ActionForm action={action} state={state} pending={pending} className="grid gap-4">
        <Field label="الاسم" name="name" error={state.fieldErrors?.name}>
          <input id="name" name="name" className="field" {...errProps("name", state)} />
        </Field>
        <Field label="الهاتف" name="phone">
          <input id="phone" name="phone" type="tel" dir="ltr" className="field text-start" />
        </Field>
        <p className="text-[13px] text-ink-soft">الراتب يتحدد من صفحة «الموظفين»، والحافز الشهري من «الرواتب».</p>
        <FormMessage state={state} />
        <SubmitButton>إضافة المندوب</SubmitButton>
      </ActionForm>
    </Panel>
  );
}
