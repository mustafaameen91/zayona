"use client";

import { startTransition, useActionState, useState } from "react";
import { approveRun, createRun, payRun, reopenRun, saveItem } from "./actions";
import { ActionForm, Field, FormMessage, Panel, SubmitButton, type FormState } from "@/components/ui";
import { formatMoney, type Currency } from "@/lib/money";

export function NewRunForm({ defaultPeriod }: { defaultPeriod: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createRun, {});
  return (
    <Panel className="p-5">
      <h2 className="text-[16px] font-semibold mb-1">مسير جديد</h2>
      <p className="mb-4 text-[13.5px] text-ink-soft">ينسحب كل موظف على رأس العمل براتبه الحالي.</p>
      <ActionForm action={action} state={state} pending={pending} className="grid gap-4">
        <Field label="الشهر" name="period">
          <input id="period" name="period" type="month" dir="ltr" className="field text-start" defaultValue={defaultPeriod} />
        </Field>
        <FormMessage state={state} />
        <SubmitButton>إنشاء المسير</SubmitButton>
      </ActionForm>
    </Panel>
  );
}

type Item = {
  id: string;
  employee_name: string;
  job_title: string | null;
  currency: Currency;
  base_salary: number;
  bonus: number;
  incentive_type: "percent" | "fixed" | null;
  incentive_value: number | null;
  incentive_amount: number;
  other_additions: number;
  absent_days: number;
  absence_deduction: number;
  penalty: number;
  other_deductions: number;
  advance_deduction: number;
  net: number;
  notes: string | null;
  advance_outstanding: number;
  is_rep: boolean;
};

const NumField = ({ name, label, value, hint }: { name: string; label: string; value: number; hint?: string }) => (
  <Field label={label} name={name} hint={hint}>
    <input id={name} name={name} inputMode="decimal" dir="ltr" className="field h-10 text-start" defaultValue={value || ""} placeholder="0" />
  </Field>
);

export function ItemEditor({ item }: { item: Item }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveItem, {});
  const [incType, setIncType] = useState(item.incentive_type ?? "");
  const cur = item.currency;
  return (
    <Panel className="p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <p className="text-[16px] font-semibold">
          {item.employee_name} <span className="text-[13.5px] font-normal text-ink-soft">{item.job_title}</span>
        </p>
        <p className="text-[14px] text-ink-soft">
          الراتب الاسمي {formatMoney(item.base_salary, cur)} · <span className="text-ink">الصافي <strong className="text-[16px]">{formatMoney(item.net, cur)}</strong></span>
        </p>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          startTransition(() => action(fd)); // not ActionForm: keep the typed values after saving
        }}
        className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4"
      >
        <input type="hidden" name="id" value={item.id} />
        <NumField name="bonus" label="مكافأة" value={item.bonus} />
        <Field label="الحافز" name="incentive_type" hint={incType === "percent" ? "نسبة من مبيعات الموظف بهذا الشهر" : undefined}>
          <div className="flex gap-1.5">
            <select id="incentive_type" name="incentive_type" className="field h-10 w-28 shrink-0" value={incType} onChange={(e) => setIncType(e.target.value as typeof incType)}>
              <option value="">بدون</option>
              <option value="fixed">مبلغ</option>
              {item.is_rep && item.currency === "IQD" && <option value="percent">نسبة %</option>}
            </select>
            <input name="incentive_value" aria-label="قيمة الحافز" disabled={!incType} inputMode="decimal" dir="ltr" className="field h-10 text-start" defaultValue={item.incentive_value ?? ""} />
          </div>
        </Field>
        <NumField name="other_additions" label="إضافات أخرى" value={item.other_additions} />
        <NumField name="absent_days" label="أيام الغياب" value={item.absent_days} hint={item.absence_deduction ? `خصم ${formatMoney(item.absence_deduction, cur)}` : "الراتب ÷ 30 × الأيام"} />
        <NumField name="penalty" label="عقوبة" value={item.penalty} />
        <NumField name="other_deductions" label="خصومات أخرى" value={item.other_deductions} />
        <NumField name="advance_deduction" label="خصم سلفة" value={item.advance_deduction} hint={item.advance_outstanding ? `الباقي عليه ${formatMoney(item.advance_outstanding, cur)}` : "ماكو سلفة"} />
        <Field label="ملاحظات" name="notes">
          <input id="notes" name="notes" className="field h-10" defaultValue={item.notes ?? ""} />
        </Field>
        <div className="sm:col-span-3 lg:col-span-4 flex flex-wrap items-center gap-3">
          <button type="submit" disabled={pending} className="btn-quiet h-10">
            {pending ? "جارِ الحفظ…" : "حفظ السطر"}
          </button>
          {item.incentive_amount > 0 && <span className="text-[13.5px] text-ink-soft">الحافز المحسوب: {formatMoney(item.incentive_amount, cur)}</span>}
          <FormMessage state={state} />
        </div>
      </form>
    </Panel>
  );
}

export function RunActions({ id, status, today }: { id: string; status: "draft" | "approved" | "paid"; today: string }) {
  const [a, approve, approving] = useActionState<FormState, FormData>(approveRun, {});
  const [r, reopen, reopening] = useActionState<FormState, FormData>(reopenRun, {});
  const [p, pay, paying] = useActionState<FormState, FormData>(payRun, {});
  const last = [p, a, r].reduce((x, y) => ((y.at ?? 0) > (x.at ?? 0) ? y : x), {} as FormState); // the button pressed last
  if (status === "paid") return null;
  return (
    <Panel className="p-5 flex flex-col gap-3">
      {status === "draft" ? (
        <form action={approve}>
          <input type="hidden" name="id" value={id} />
          <p className="mb-3 text-[13.5px] text-ink-soft">بعد الاعتماد المسير ينقفل، وخصم السلف يتحسب.</p>
          <button className="btn-primary w-full" disabled={approving}>
            {approving ? "جارِ الاعتماد…" : "اعتماد المسير"}
          </button>
        </form>
      ) : (
        <>
          <form action={pay} onSubmit={(e) => !confirm("صرف الرواتب؟ المبلغ يطلع من الصندوق.") && e.preventDefault()} className="grid gap-3">
            <input type="hidden" name="id" value={id} />
            <Field label="تاريخ الصرف" name="pay_date">
              <input id="pay_date" name="pay_date" type="date" dir="ltr" className="field text-start" defaultValue={today} />
            </Field>
            <button className="btn-primary w-full" disabled={paying}>
              {paying ? "جارِ الصرف…" : "صرف الرواتب"}
            </button>
          </form>
          <form action={reopen}>
            <input type="hidden" name="id" value={id} />
            <button className="btn-quiet w-full" disabled={reopening}>
              إرجاع لمسودة
            </button>
          </form>
        </>
      )}
      <FormMessage state={last} />
    </Panel>
  );
}
