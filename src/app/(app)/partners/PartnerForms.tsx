"use client";

import { useActionState, useState } from "react";
import { addPartner, recordPartnerMoney } from "./actions";
import { ActionForm, Field, FormMessage, Panel, SubmitButton, errProps, type FormState } from "@/components/ui";
import { MoneyInputs } from "@/components/forms/MoneyInputs";

export function MoneyForm({ partners, defaultRate, today }: { partners: { id: string; name: string }[]; defaultRate: number; today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(recordPartnerMoney, {});
  const [kind, setKind] = useState<"injection" | "repayment">("injection");
  return (
    <Panel className="p-5">
      <fieldset className="grid grid-cols-2 gap-2 mb-4">
        <legend className="sr-only">نوع الحركة</legend>
        {(
          [
            ["injection", "تعزيز صندوق"],
            ["repayment", "تسديد للشريك"],
          ] as const
        ).map(([k, label]) => (
          <label key={k} className={`flex items-center justify-center h-10 rounded-[var(--radius-control)] border text-[14.5px] cursor-pointer ${kind === k ? "border-velvet-900 bg-velvet-100 font-medium" : "border-line"}`}>
            <input type="radio" name="kind_ui" checked={kind === k} onChange={() => setKind(k)} className="sr-only" />
            {label}
          </label>
        ))}
      </fieldset>
      <p className="mb-4 text-[13.5px] text-ink-soft">{kind === "injection" ? "فلوس يدخلها الشريك للصندوق. تنحسب إيراد وتظل دين بذمة الشركة." : "الشركة ترجّع للشريك من التعزيز. تطلع من الصندوق."}</p>
      <ActionForm action={action} state={state} pending={pending} className="grid gap-4">
        <input type="hidden" name="kind" value={kind} />
        <Field label="الشريك" name="partner_id" error={state.fieldErrors?.partner_id}>
          <select id="partner_id" name="partner_id" className="field" defaultValue="" {...errProps("partner_id", state)}>
            <option value="" disabled>
              اختر…
            </option>
            {partners.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        <MoneyInputs state={state} defaultRate={defaultRate} />
        <Field label="التاريخ" name="entry_date">
          <input id="entry_date" name="entry_date" type="date" dir="ltr" className="field text-start" defaultValue={today} />
        </Field>
        <Field label="ملاحظات" name="notes">
          <input id="notes" name="notes" className="field" />
        </Field>
        <FormMessage state={state} />
        <SubmitButton pendingText="جارِ التسجيل…">{kind === "injection" ? "تسجيل التعزيز" : "تسجيل التسديد"}</SubmitButton>
      </ActionForm>
    </Panel>
  );
}

export function AddPartnerForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(addPartner, {});
  return (
    <Panel className="p-5">
      <h2 className="text-[15px] font-semibold mb-3">إضافة شريك</h2>
      <ActionForm action={action} state={state} pending={pending} className="flex flex-col gap-3">
        <Field label="الاسم" name="name" error={state.fieldErrors?.name}>
          <input id="name" name="name" className="field" {...errProps("name", state)} />
        </Field>
        <FormMessage state={state} />
        <SubmitButton className="btn-quiet">إضافة</SubmitButton>
      </ActionForm>
    </Panel>
  );
}
