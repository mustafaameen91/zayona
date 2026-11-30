"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveEmployee } from "./actions";
import { ActionForm, Field, FormMessage, Panel, SubmitButton, errProps, type FormState } from "@/components/ui";
import type { Database } from "@/lib/database.types";

type Employee = Database["public"]["Tables"]["employees"]["Row"];

export function EmployeeForm({ employee }: { employee?: Employee }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveEmployee, {});
  const e = state.fieldErrors ?? {};
  return (
    <ActionForm action={action} state={state} pending={pending}>
      {employee && <input type="hidden" name="id" value={employee.id} />}
      <Panel className="p-5 lg:p-7">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="الاسم" name="name" error={e.name}>
            <input id="name" name="name" className="field" defaultValue={employee?.name} {...errProps("name", state)} />
          </Field>
          <Field label="الوظيفة" name="job_title">
            <input id="job_title" name="job_title" className="field" defaultValue={employee?.job_title ?? ""} placeholder="مثل: كاشير، مندوب، محاسب" />
          </Field>
          <Field label="الهاتف" name="phone">
            <input id="phone" name="phone" type="tel" dir="ltr" className="field text-start" defaultValue={employee?.phone ?? ""} />
          </Field>
          <div className="grid grid-cols-[1fr_9rem] gap-2">
            <Field label="الراتب الاسمي" name="base_salary" error={e.base_salary}>
              <input id="base_salary" name="base_salary" inputMode="decimal" dir="ltr" className="field text-start" defaultValue={employee?.base_salary ?? ""} {...errProps("base_salary", state)} />
            </Field>
            <Field label="العملة" name="salary_currency">
              <select id="salary_currency" name="salary_currency" className="field" defaultValue={employee?.salary_currency ?? "IQD"}>
                <option value="IQD">دينار</option>
                <option value="USD">دولار</option>
              </select>
            </Field>
          </div>
          <label className="flex items-center gap-2.5 text-[14.5px]">
            <input type="checkbox" name="is_rep" defaultChecked={employee?.is_rep} className="h-5 w-5 accent-velvet-900" />
            مندوب (يجيب عملاء ويستحصل)
          </label>
          {employee && (
            <label className="flex items-center gap-2.5 text-[14.5px]">
              <input type="checkbox" name="active" defaultChecked={employee.active} className="h-5 w-5 accent-velvet-900" />
              على رأس العمل (يدخل بمسير الرواتب)
            </label>
          )}
        </div>
        <div className="mt-6 flex flex-col gap-4">
          <FormMessage state={state} />
          <div className="flex gap-2">
            <SubmitButton>{employee ? "حفظ التعديلات" : "إضافة الموظف"}</SubmitButton>
            <Link href="/employees" className="btn-quiet">
              إلغاء
            </Link>
          </div>
        </div>
      </Panel>
    </ActionForm>
  );
}
