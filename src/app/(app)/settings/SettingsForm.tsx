"use client";

import { useActionState } from "react";
import { saveSettings } from "./actions";
import { ActionForm, Field, FormMessage, Panel, SubmitButton, errProps, type FormState } from "@/components/ui";

type S = { rounding_unit: number; overdue_alert_days: number; default_usd_rate: number; liquidity_alert_enabled: boolean };

export function SettingsForm({ settings }: { settings: S }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSettings, {});
  const e = state.fieldErrors ?? {};
  return (
    <Panel className="p-5 lg:p-7">
      <ActionForm action={action} state={state} pending={pending} className="grid gap-5 md:grid-cols-2">
        <Field label="تقريب القسط لأقرب" name="rounding_unit" error={e.rounding_unit} hint="القسط ينزل لأقرب وحدة، والفرق على آخر قسط. يأثر على البيعات الجديدة بس.">
          <select id="rounding_unit" name="rounding_unit" className="field" defaultValue={settings.rounding_unit}>
            {[1, 50, 100, 250, 500, 1000].map((u) => (
              <option key={u} value={u}>
                {u === 1 ? "بدون تقريب" : `${u.toLocaleString("en-US")} دينار`}
              </option>
            ))}
          </select>
        </Field>
        <Field label="نبهني بعد تأخير (أيام)" name="overdue_alert_days" error={e.overdue_alert_days} hint="العميل المتأخر أكثر من هذا العدد يدخل بإشعار المتأخرين اليومي.">
          <input id="overdue_alert_days" name="overdue_alert_days" inputMode="numeric" dir="ltr" className="field text-start" defaultValue={settings.overdue_alert_days} {...errProps("overdue_alert_days", state)} />
        </Field>
        <Field label="سعر الصرف الافتراضي (دينار لكل دولار)" name="default_usd_rate" error={e.default_usd_rate} hint="يتعبى لحاله بكل فورمة بيها دولار، وتقدر تغيّره بالعملية.">
          <input id="default_usd_rate" name="default_usd_rate" inputMode="decimal" dir="ltr" className="field text-start" defaultValue={settings.default_usd_rate} {...errProps("default_usd_rate", state)} />
        </Field>
        <label className="flex items-start gap-2.5 self-end pb-2 text-[14.5px]">
          <input type="checkbox" name="liquidity_alert_enabled" defaultChecked={settings.liquidity_alert_enabled} className="mt-0.5 h-5 w-5 accent-velvet-900" />
          <span>
            تنبيه السيولة
            <span className="block text-[13px] text-ink-soft">إذا مبيعات الشهر صارت أكثر من الاستحصال.</span>
          </span>
        </label>
        <div className="md:col-span-2 flex flex-col gap-3">
          <FormMessage state={state} />
          <div>
            <SubmitButton>حفظ الإعدادات</SubmitButton>
          </div>
        </div>
      </ActionForm>
    </Panel>
  );
}
