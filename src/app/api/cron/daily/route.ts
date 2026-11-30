import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { pushToAll } from "@/lib/push";

// Called once a day by the server's cron:  curl -H "Authorization: Bearer $CRON_SECRET" https://<host>/api/cron/daily
// Each alert kind goes out at most once per day (notification_log), so a retry or double call sends nothing twice.
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  if (!secret || given.length !== expected.length || !timingSafeEqual(given, expected)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc("dashboard_stats");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const s = data as { alert_customers: number; alert_amount: number; alert_days: number; liquidity_alert: boolean; month_sales: number; month_collected: number };
  const fmt = (n: number) => `${Math.round(n).toLocaleString("en-US")} د.ع`;

  const alerts: { kind: string; title: string; body: string; url: string }[] = [];
  if (s.alert_customers > 0)
    alerts.push({ kind: "overdue", title: "عملاء متأخرين", body: `${s.alert_customers} عميل متأخر أكثر من ${s.alert_days} أيام، بمبلغ ${fmt(s.alert_amount)}.`, url: "/collections?tab=overdue" });
  if (s.liquidity_alert)
    alerts.push({ kind: "liquidity", title: "تنبيه السيولة", body: `مبيعات الشهر ${fmt(s.month_sales)} أكثر من المستحصل ${fmt(s.month_collected)}.`, url: "/" });

  const sent: string[] = [];
  for (const a of alerts) {
    // claim today's slot first; a duplicate key means it already went out today
    const { error: dup } = await supabase.from("notification_log").insert({ kind: a.kind, body: a.body });
    if (dup) continue;
    await pushToAll(supabase, { title: a.title, body: a.body, url: a.url, tag: a.kind });
    sent.push(a.kind);
  }
  return NextResponse.json({ sent, checked: alerts.map((a) => a.kind) });
}
