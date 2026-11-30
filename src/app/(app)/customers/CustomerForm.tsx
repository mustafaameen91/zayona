"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveCustomer } from "./actions";
import { ActionForm, Field, FormMessage, Panel, SubmitButton, errProps, type FormState } from "@/components/ui";
import type { Database } from "@/lib/database.types";

type Customer = Database["public"]["Tables"]["customers"]["Row"];

export function CustomerForm({ customer, reps }: { customer?: Customer; reps: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCustomer, {});
  const e = state.fieldErrors ?? {};
  return (
    <ActionForm action={action} state={state} pending={pending}>
      {customer && <input type="hidden" name="id" value={customer.id} />}
      <Panel className="p-5 lg:p-7">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="اسم العميل" name="name" error={e.name}>
            <input id="name" name="name" className="field" defaultValue={customer?.name} {...errProps("name", state)} />
          </Field>
          <Field label="المندوب" name="rep_id" hint="اختياري. العميل اللي جابه المندوب يتحسب على المندوب.">
            <select id="rep_id" name="rep_id" className="field" defaultValue={customer?.rep_id ?? ""}>
              <option value="">بدون مندوب (عميل مباشر)</option>
              {reps.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="الهاتف" name="phone">
            <input id="phone" name="phone" type="tel" dir="ltr" className="field text-start" defaultValue={customer?.phone ?? ""} />
          </Field>
          <Field label="هاتف ثاني" name="phone2">
            <input id="phone2" name="phone2" type="tel" dir="ltr" className="field text-start" defaultValue={customer?.phone2 ?? ""} />
          </Field>
          <div className="md:col-span-2">
            <Field label="العنوان" name="address">
              <input id="address" name="address" className="field" defaultValue={customer?.address ?? ""} />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field label="المستمسكات" name="documents" error={e.documents} hint="صور الهوية أو بطاقة السكن، صور أو PDF. تقدر تختار أكثر من ملف.">
              <input id="documents" name="documents" type="file" multiple accept="image/*,application/pdf" className="block w-full text-[14px] file:me-3 file:h-10 file:px-4 file:rounded-[var(--radius-control)] file:border file:border-line file:bg-ground file:text-ink" />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field label="ملاحظات" name="notes">
              <textarea id="notes" name="notes" rows={2} className="field h-auto py-2.5" defaultValue={customer?.notes ?? ""} />
            </Field>
          </div>
          {customer && (
            <div className="md:col-span-2 flex flex-col gap-3 rounded-[var(--radius-control)] bg-ground p-4">
              <label className="flex items-start gap-2.5 text-[14.5px]">
                <input type="checkbox" name="notifications_muted" defaultChecked={customer.notifications_muted} className="mt-0.5 h-5 w-5 accent-velvet-900" />
                <span>
                  إطفاء إشعارات التأخير لهذا العميل
                  <span className="block text-[13px] text-ink-soft">ما يوصلكم إشعار إذا تأخر بالسداد.</span>
                </span>
              </label>
              <label className="flex items-start gap-2.5 text-[14.5px]">
                <input type="checkbox" name="disabled" defaultChecked={customer.disabled} className="mt-0.5 h-5 w-5 accent-overdue" />
                <span>
                  إيقاف العميل
                  <span className="block text-[13px] text-ink-soft">ما ينباع له بعد، وما يدخل بالتقارير. دفعات أقساطه القديمة تظل تنسجل.</span>
                </span>
              </label>
            </div>
          )}
        </div>
        <div className="mt-6 flex flex-col gap-4">
          <FormMessage state={state} />
          <div className="flex gap-2">
            <SubmitButton>{customer ? "حفظ التعديلات" : "إضافة العميل"}</SubmitButton>
            <Link href={customer ? `/customers/${customer.id}` : "/customers"} className="btn-quiet">
              إلغاء
            </Link>
          </div>
        </div>
      </Panel>
    </ActionForm>
  );
}
