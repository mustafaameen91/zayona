import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

export async function getSettings(supabase: SupabaseClient<Database>) {
  const { data } = await supabase.from("settings").select("*").single();
  return data ?? { rounding_unit: 250, overdue_alert_days: 3, default_usd_rate: 1500, liquidity_alert_enabled: true };
}
