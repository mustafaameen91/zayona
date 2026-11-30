"use client";

import { useState } from "react";
import { Field, errProps, type FormState } from "@/components/ui";

/** Amount + currency + rate. The rate field only appears for USD, prefilled with the default rate. */
export function MoneyInputs({
  state,
  defaultRate,
  amountLabel = "المبلغ",
  amountName = "amount",
  defaultCurrency = "IQD",
}: {
  state: FormState;
  defaultRate: number;
  amountLabel?: string;
  amountName?: string;
  defaultCurrency?: "IQD" | "USD";
}) {
  const [currency, setCurrency] = useState(defaultCurrency);
  const e = state.fieldErrors ?? {};
  return (
    <>
      <Field label={amountLabel} name={amountName} error={e[amountName]}>
        <input id={amountName} name={amountName} inputMode="decimal" dir="ltr" className="field text-start" required {...errProps(amountName, state)} />
      </Field>
      <Field label="العملة" name="currency">
        <select id="currency" name="currency" className="field" value={currency} onChange={(ev) => setCurrency(ev.target.value as "IQD" | "USD")}>
          <option value="IQD">دينار عراقي</option>
          <option value="USD">دولار أمريكي</option>
        </select>
      </Field>
      {currency === "USD" && (
        <Field label="سعر الصرف (دينار لكل دولار)" name="fx_rate" error={e.fx_rate} hint="سعر اليوم. ينحفظ ويّا العملية ولا يتغير بعدين.">
          <input id="fx_rate" name="fx_rate" inputMode="decimal" dir="ltr" className="field text-start" defaultValue={defaultRate} required {...errProps("fx_rate", state)} />
        </Field>
      )}
    </>
  );
}
