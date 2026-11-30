"use client";

import { useActionState } from "react";
import { addSupplierPayment } from "../actions";
import { ActionForm, Field, FormMessage, Panel, SubmitButton, type FormState } from "@/components/ui";
import { MoneyInputs } from "@/components/forms/MoneyInputs";

export function PaymentForm({ supplierId, defaultRate, today }: { supplierId: string; defaultRate: number; today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addSupplierPayment, {});
  return (
    <Panel className="p-5">
      <h2 className="text-[16px] font-semibold mb-4">تسجيل تسديد للمورد</h2>
      <ActionForm action={action} state={state} pending={pending} className="grid gap-4">
        <input type="hidden" name="supplier_id" value={supplierId} />
        <MoneyInputs state={state} defaultRate={defaultRate} amountLabel="مبلغ التسديد" />
        <Field label="التاريخ" name="paid_on">
          <input id="paid_on" name="paid_on" type="date" dir="ltr" className="field text-start" defaultValue={today} />
        </Field>
        <Field label="ملاحظات" name="notes">
          <input id="notes" name="notes" className="field" />
        </Field>
        <FormMessage state={state} />
        <SubmitButton pendingText="جارِ التسجيل…">تسجيل التسديد</SubmitButton>
      </ActionForm>
    </Panel>
  );
}
