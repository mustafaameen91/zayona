"use client";

import { useActionState } from "react";
import { addTerms, createPlan } from "./actions";
import { ActionForm, Field, FormMessage, Panel, SubmitButton, errProps, type FormState } from "@/components/ui";
import { FREQUENCIES } from "@/lib/plans";

export function NewPlanForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createPlan, {});
  const e = state.fieldErrors ?? {};
  return (
    <Panel className="p-5">
      <h2 className="text-[16px] font-semibold mb-4">خطة جديدة</h2>
      <ActionForm action={action} state={state} pending={pending} className="grid gap-4">
        <Field label="اسم الخطة" name="name" error={e.name}>
          <input id="name" name="name" placeholder="مثلاً: الخطة اليومية" className="field" {...errProps("name", state)} />
        </Field>
        <Field label="نوع الدفع" name="frequency" error={e.frequency}>
          <select id="frequency" name="frequency" className="field" defaultValue="">
            <option value="" disabled>
              اختر…
            </option>
            {FREQUENCIES.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="المدد (بالأشهر)" name="months" error={e.months} hint="افصل بينها بفارزة، مثل: 4، 5، 6">
          <input id="months" name="months" dir="ltr" className="field text-start" {...errProps("months", state)} />
        </Field>
        <FormMessage state={state} />
        <SubmitButton>إضافة الخطة</SubmitButton>
      </ActionForm>
    </Panel>
  );
}

export function AddTermsForm({ planId }: { planId: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addTerms, {});
  return (
    <ActionForm action={action} state={state} pending={pending} className="flex flex-wrap items-start gap-2">
      <input type="hidden" name="plan_id" value={planId} />
      <div>
        <input name="months" aria-label="مدد جديدة بالأشهر" placeholder="مدة جديدة، مثل 7" dir="ltr" className="field h-9 w-44 text-start text-[14px]" />
        {state.fieldErrors?.months && <p className="mt-1 text-[12.5px] text-overdue">{state.fieldErrors.months}</p>}
      </div>
      <SubmitButton className="btn-quiet h-9 text-[14px]" pendingText="…">
        إضافة مدة
      </SubmitButton>
    </ActionForm>
  );
}
