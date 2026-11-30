import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/shell/PageHeader";
import { SettingsForm } from "./SettingsForm";
import { PushControls } from "./PushControls";

export const metadata: Metadata = { title: "الإعدادات" };

export default async function SettingsPage() {
  const { supabase } = await requireUser();
  const [settings, { count }] = await Promise.all([getSettings(supabase), supabase.from("push_subscriptions").select("*", { count: "exact", head: true })]);
  return (
    <>
      <PageHeader title="الإعدادات" />
      <div className="flex flex-col gap-6 max-w-3xl">
        <SettingsForm settings={{ ...settings, default_usd_rate: Number(settings.default_usd_rate) }} />
        <PushControls devices={count ?? 0} />
      </div>
    </>
  );
}
