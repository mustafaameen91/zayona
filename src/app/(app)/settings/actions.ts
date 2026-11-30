"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { parseAmount } from "@/lib/money";
import { pushToAll } from "@/lib/push";
import type { FormState } from "@/components/ui";

const UNITS = [1, 50, 100, 250, 500, 1000];

export async function saveSettings(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const unit = Number(fd.get("rounding_unit"));
  const days = parseAmount(fd.get("overdue_alert_days"));
  const rate = parseAmount(fd.get("default_usd_rate"));
  const fieldErrors: Record<string, string> = {};
  if (!UNITS.includes(unit)) fieldErrors.rounding_unit = "اختر وحدة من القائمة.";
  if (days === null || !Number.isInteger(days) || days > 365) fieldErrors.overdue_alert_days = "عدد أيام بين 0 و 365.";
  if (!rate || rate < 100 || rate > 100000) fieldErrors.default_usd_rate = "سعر صرف غير منطقي.";
  if (Object.keys(fieldErrors).length) return { fieldErrors };
  const { error } = await supabase
    .from("settings")
    .update({ rounding_unit: unit, overdue_alert_days: days!, default_usd_rate: rate!, liquidity_alert_enabled: fd.get("liquidity_alert_enabled") === "on" })
    .eq("id", true);
  if (error) return { error: "تعذر الحفظ." };
  revalidatePath("/", "layout");
  return { ok: "انحفظت الإعدادات." };
}

export async function saveSubscription(sub: { endpoint: string; keys: { p256dh: string; auth: string } }) {
  const { supabase, userId } = await requireUser();
  if (!sub?.endpoint?.startsWith("https://") || !sub.keys?.p256dh || !sub.keys?.auth) return { error: "اشتراك غير صالح." };
  const { error } = await supabase.from("push_subscriptions").upsert({ endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth, user_id: userId });
  return error ? { error: "تعذر حفظ الاشتراك." } : { ok: true };
}

export async function sendTestPush() {
  const { supabase } = await requireUser();
  const sent = await pushToAll(supabase, { title: "بورصة زيونة", body: "الإشعارات شغالة على هذا الجهاز.", url: "/settings", tag: "test" });
  return sent ? { ok: `انرسل لـ ${sent} جهاز.` } : { error: "ماكو أجهزة مشتركة." };
}
