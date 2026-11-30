"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveSupplier } from "./actions";
import { ActionForm, Field, FormMessage, Panel, SubmitButton, errProps, type FormState } from "@/components/ui";
import type { Database } from "@/lib/database.types";

type Supplier = Database["public"]["Tables"]["suppliers"]["Row"];

export function SupplierForm({ supplier }: { supplier?: Supplier }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSupplier, {});
  return (
    <ActionForm action={action} state={state} pending={pending}>
      {supplier && <input type="hidden" name="id" value={supplier.id} />}
      <Panel className="p-5 lg:p-7">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="اسم المورد" name="name" error={state.fieldErrors?.name}>
            <input id="name" name="name" className="field" defaultValue={supplier?.name} required {...errProps("name", state)} />
          </Field>
          <Field label="الهاتف" name="phone">
            <input id="phone" name="phone" type="tel" dir="ltr" className="field text-start" defaultValue={supplier?.phone ?? ""} />
          </Field>
          <div className="md:col-span-2">
            <Field label="العنوان" name="address">
              <input id="address" name="address" className="field" defaultValue={supplier?.address ?? ""} />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field label="ملاحظات" name="notes">
              <textarea id="notes" name="notes" rows={3} className="field h-auto py-2.5" defaultValue={supplier?.notes ?? ""} />
            </Field>
          </div>
          {supplier && (
            <label className="md:col-span-2 flex items-center gap-2.5 text-[14.5px]">
              <input type="checkbox" name="active" defaultChecked={supplier.active} className="h-5 w-5 accent-velvet-900" />
              المورد فعّال
            </label>
          )}
        </div>
        <div className="mt-6 flex flex-col gap-4">
          <FormMessage state={state} />
          <div className="flex gap-2">
            <SubmitButton>{supplier ? "حفظ التعديلات" : "إضافة المورد"}</SubmitButton>
            <Link href={supplier ? `/suppliers/${supplier.id}` : "/suppliers"} className="btn-quiet">
              إلغاء
            </Link>
          </div>
        </div>
      </Panel>
    </ActionForm>
  );
}
