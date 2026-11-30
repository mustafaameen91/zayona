import "server-only";
import { sendNotification, setVapidDetails } from "web-push";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

setVapidDetails("mailto:admin@zayona.invalid", process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);

/** Sends to every subscribed device; drops subscriptions the browser has revoked. Returns how many were delivered. */
export async function pushToAll(supabase: SupabaseClient<Database>, payload: { title: string; body: string; url?: string; tag?: string }) {
  const { data: subs } = await supabase.from("push_subscriptions").select("*");
  let sent = 0;
  for (const s of subs ?? []) {
    try {
      await sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload));
      sent++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await supabase.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
    }
  }
  return sent;
}
