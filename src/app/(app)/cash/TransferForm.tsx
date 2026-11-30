"use client";

import { useActionState, useState } from "react";
import { createTransfer } from "./actions";
import { ActionForm, Field, FormMessage, Panel, SubmitButton, errProps, type FormState } from "@/components/ui";
import { formatMoney, parseAmount } from "@/lib/money";

export function TransferForm({ defaultRate, today }: { defaultRate: number; today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createTransfer, {});
  const [from, setFrom] = useState<"USD" | "IQD">("USD");
  const [amount, setAmount] = useState("");
  const [rate, setRate] = useState(String(defaultRate));
  const a = parseAmount(amount);
  const r = parseAmount(rate);
  const result = a && r ? (from === "USD" ? formatMoney(a * r, "IQD") : formatMoney(Math.round((a / r) * 100) / 100, "USD")) : null;
  const e = state.fieldErrors ?? {};
  return (
    <Panel className="p-5">
      <h2 className="text-[16px] font-semibold">تحويل بين الصندوقين</h2>
      <p className="mt-1 mb-4 text-[13.5px] text-ink-soft">صرف دولار إلى دينار أو العكس.</p>
      <ActionForm action={action} state={state} pending={pending} className="grid gap-4">
        <Field label="من صندوق" name="from_currency">
          <select id="from_currency" name="from_currency" className="field" value={from} onChange={(ev) => setFrom(ev.target.value as "USD" | "IQD")}>
            <option value="USD">الدولار ← إلى الدينار</option>
            <option value="IQD">الدينار ← إلى الدولار</option>
          </select>
        </Field>
        <Field label={`المبلغ بال${from === "USD" ? "دولار" : "دينار"}`} name="amount_from" error={e.amount_from}>
          <input id="amount_from" name="amount_from" inputMode="decimal" dir="ltr" className="field text-start" value={amount} onChange={(ev) => setAmount(ev.target.value)} {...errProps("amount_from", state)} />
        </Field>
        <Field label="سعر الصرف (دينار لكل دولار)" name="fx_rate" error={e.fx_rate}>
          <input id="fx_rate" name="fx_rate" inputMode="decimal" dir="ltr" className="field text-start" value={rate} onChange={(ev) => setRate(ev.target.value)} {...errProps("fx_rate", state)} />
        </Field>
        {result && (
          <p className="rounded-[var(--radius-control)] bg-gold-100/70 px-3.5 py-2.5 text-[14.5px]">
            يدخل صندوق {from === "USD" ? "الدينار" : "الدولار"}: <strong className="font-semibold">{result}</strong>
          </p>
        )}
        <Field label="التاريخ" name="entry_date">
          <input id="entry_date" name="entry_date" type="date" dir="ltr" className="field text-start" defaultValue={today} />
        </Field>
        <Field label="ملاحظات" name="notes">
          <input id="notes" name="notes" className="field" />
        </Field>
        <FormMessage state={state} />
        <SubmitButton pendingText="جارِ التسجيل…">تسجيل التحويل</SubmitButton>
      </ActionForm>
    </Panel>
  );
}
