import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, CalendarClock, HandCoins, Package, ShoppingCart, TriangleAlert, Wallet } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import { Panel } from "@/components/ui";
import { StatCard } from "@/components/StatCard";
import { BarChart, TrendChart } from "@/components/charts/TrendChart";
import { formatMoney, type Currency } from "@/lib/money";
import { count, formatDate, formatPeriod, todayBaghdad } from "@/lib/dates";
import { LEDGER_KIND, ledgerHref } from "@/lib/ledger";

export const metadata: Metadata = { title: "الرئيسية" };

type Stats = {
  month_sales: number;
  month_sales_count: number;
  month_collected: number;
  due_today: number;
  due_today_count: number;
  overdue_amount: number;
  overdue_customers: number;
  alert_customers: number;
  alert_days: number;
  liquidity_alert: boolean;
  low_stock: number;
  box_iqd: number;
  box_usd: number;
};

const n = (v: unknown) => Number(v ?? 0);
const iqd = (v: number) => Math.round(v).toLocaleString("en-US");

export default async function DashboardPage() {
  const { supabase } = await requireUser();
  const today = todayBaghdad();
  const monthStart = `${today.slice(0, 7)}-01`;
  const weekStart = new Date(Date.parse(today + "T00:00:00Z") - 6 * 86_400_000).toISOString().slice(0, 10);
  const from = weekStart < monthStart ? weekStart : monthStart;

  const [{ data }, { data: sales }, { data: payments }, { data: ledger }, { data: late }] = await Promise.all([
    supabase.rpc("dashboard_stats"),
    supabase.from("sales").select("sale_date, total_iqd, customers(disabled)").gte("sale_date", monthStart).neq("status", "cancelled"),
    supabase.from("payments").select("paid_on, amount_iqd").gte("paid_on", from),
    supabase.from("cash_ledger").select("*").order("entry_date", { ascending: false }).order("created_at", { ascending: false }).limit(6),
    supabase.from("collection_list").select("*").gt("overdue_amount", 0).order("days_late", { ascending: false }).limit(4),
  ]);
  const s = data as unknown as Stats;
  const { data: lateBal } = late?.length ? await supabase.from("sale_balances").select("sale_id, total, remaining").in("sale_id", late.map((l) => l.sale_id!)) : { data: [] };
  const balOf = new Map((lateBal ?? []).map((b) => [b.sale_id, b]));

  // cumulative sales vs collections, day 1 → today
  const days = Number(today.slice(8, 10));
  const dayKey = (i: number) => `${today.slice(0, 7)}-${String(i + 1).padStart(2, "0")}`;
  const cum = (rows: { d: string; v: number }[]) => {
    let run = 0;
    return Array.from({ length: days }, (_, i) => (run += rows.filter((r) => r.d === dayKey(i)).reduce((a, r) => a + r.v, 0)));
  };
  const salesCum = cum((sales ?? []).filter((x) => !x.customers?.disabled).map((x) => ({ d: x.sale_date, v: n(x.total_iqd) })));
  const collCum = cum((payments ?? []).filter((p) => p.paid_on >= monthStart).map((p) => ({ d: p.paid_on, v: n(p.amount_iqd) })));

  const weekday = new Intl.DateTimeFormat("ar-IQ", { weekday: "short", timeZone: "UTC" });
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.parse(weekStart + "T00:00:00Z") + i * 86_400_000).toISOString().slice(0, 10);
    return { label: weekday.format(new Date(d + "T00:00:00Z")), value: (payments ?? []).filter((p) => p.paid_on === d).reduce((a, p) => a + n(p.amount_iqd), 0) };
  });
  const weekTotal = week.reduce((a, w) => a + w.value, 0);

  return (
    <>
      <PageHeader
        title="نظرة عامة"
        description={formatPeriod(today.slice(0, 7))}
        actions={
          <>
            <Link href="/collections" className="btn-quiet">
              <HandCoins size={18} aria-hidden /> الاستحصال
            </Link>
            <Link href="/pos" className="btn-primary">
              <ShoppingCart size={18} aria-hidden /> بيعة جديدة
            </Link>
          </>
        }
      />

      {s.liquidity_alert && (
        <div role="alert" className="mb-5 flex items-center gap-3 rounded-[var(--radius-panel)] bg-due-soft px-5 py-3.5 text-due">
          <AlertTriangle size={20} aria-hidden className="shrink-0" />
          <p className="text-[14px]">
            <strong className="font-semibold">تنبيه السيولة:</strong> مبيعات الشهر أكثر من المستحصل بفرق {formatMoney(s.month_sales - s.month_collected)}.
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4 mb-6">
        <StatCard icon={ShoppingCart} label="مبيعات الشهر" value={iqd(s.month_sales)} unit="د.ع" note={count(s.month_sales_count, "بيعة", "بيعات")} href="/sales" />
        <StatCard icon={HandCoins} tone="gold" label="المستحصل هذا الشهر" value={iqd(s.month_collected)} unit="د.ع" note="نقد ومقدمات وأقساط" href="/income" />
        <StatCard icon={CalendarClock} tone="blue" label="مستحق اليوم" value={iqd(s.due_today)} unit="د.ع" note={s.due_today_count ? count(s.due_today_count, "عميل", "عملاء") : "ماكو"} href="/collections" />
        <StatCard
          icon={TriangleAlert}
          tone="red"
          label="المتأخر"
          value={iqd(s.overdue_amount)}
          unit="د.ع"
          note={s.overdue_customers ? `${count(s.overdue_customers, "عميل", "عملاء")} · ${s.alert_customers} فوق ${s.alert_days} أيام` : "ماكو متأخرين"}
          href="/collections?tab=overdue"
          danger={s.overdue_amount > 0}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-5">
          <Panel className="p-5 lg:p-6">
            <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-[16px] font-semibold">المبيعات مقابل الاستحصال</h2>
              <p className="text-[12.5px] text-ink-faint">تراكمي من أول الشهر لليوم</p>
            </div>
            <div className="mb-4 flex flex-wrap gap-x-8 gap-y-1">
              <p className="text-[13px] text-ink-soft">
                المبيعات <strong className="ms-1 text-[18px] font-semibold text-ink">{iqd(s.month_sales)}</strong>
              </p>
              <p className="text-[13px] text-ink-soft">
                المستحصل <strong className="ms-1 text-[18px] font-semibold text-ink">{iqd(s.month_collected)}</strong>
              </p>
            </div>
            <TrendChart
              title="المبيعات والمستحصل التراكمي لهذا الشهر"
              labels={Array.from({ length: days }, (_, i) => String(i + 1))}
              series={[
                { key: "sales", label: "المبيعات", color: "var(--color-series-1)", values: salesCum },
                { key: "coll", label: "المستحصل", color: "var(--color-series-2)", values: collCum },
              ]}
            />
          </Panel>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Panel className="p-5 lg:p-6">
              <div className="mb-4 flex items-baseline justify-between gap-2">
                <h2 className="text-[16px] font-semibold">الاستحصال</h2>
                <p className="text-[12.5px] text-ink-faint">آخر 7 أيام · {iqd(weekTotal)} د.ع</p>
              </div>
              <BarChart title="المستحصل يومياً بآخر 7 أيام" color="var(--color-series-1)" data={week} />
            </Panel>

            <Panel className="p-5 lg:p-6">
              <div className="mb-4 flex items-baseline justify-between gap-2">
                <h2 className="text-[16px] font-semibold">المتأخرين</h2>
                <Link href="/collections?tab=overdue" className="text-[12.5px] font-medium text-velvet-800 hover:underline underline-offset-4">
                  الكل
                </Link>
              </div>
              {!late?.length ? (
                <p className="py-10 text-center text-[14px] text-ink-faint">كل العملاء ملتزمين.</p>
              ) : (
                <ul className="flex flex-col gap-4">
                  {late.map((l) => {
                    const b = balOf.get(l.sale_id);
                    const paid = b ? 1 - n(b.remaining) / Math.max(1, n(b.total)) : 0;
                    return (
                      <li key={l.sale_id}>
                        <Link href={`/sales/${l.sale_id}`} className="group block">
                          <div className="flex items-baseline justify-between gap-3 text-[14px]">
                            <span className="truncate font-medium group-hover:text-velvet-800">{l.customer_name}</span>
                            <span className="shrink-0 font-semibold text-overdue">{iqd(n(l.overdue_amount))}</span>
                          </div>
                          <div className="mt-2 h-2 overflow-hidden rounded-full bg-ground">
                            <div className="h-full rounded-full bg-[var(--color-series-1)]" style={{ width: `${Math.round(paid * 100)}%` }} />
                          </div>
                          <p className="mt-1.5 text-[12px] text-ink-faint">
                            سدد {Math.round(paid * 100)}% · متأخر {l.days_late} يوم
                          </p>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          {/* the feature card: the cash box, drawn like a bank card */}
          <Link
            href="/cash"
            className="relative block overflow-hidden rounded-[22px] p-6 text-white shadow-[0_18px_40px_-18px_rgba(11,90,69,0.75)] bg-[linear-gradient(135deg,#0e6b52_0%,#0b5a45_45%,#06402f_100%)]"
          >
            <svg aria-hidden className="absolute -start-10 -top-12 h-56 w-56 opacity-[0.13]" viewBox="140 120 232 300">
              <path d="M156 404 V236 a100 100 0 0 1 200 0 V404" fill="none" stroke="#E2CC9A" strokeWidth="18" />
            </svg>
            <div className="relative flex items-center justify-between">
              <span className="text-[14px] text-white/80">الصناديق</span>
              <Wallet size={20} aria-hidden className="text-gold-300" />
            </div>
            <p className="relative mt-6 text-[12.5px] text-white/70">صندوق الدينار</p>
            <p className="relative text-[30px] font-semibold tracking-[-0.01em]">
              {iqd(s.box_iqd)} <span className="text-[14px] font-normal text-white/70">د.ع</span>
            </p>
            <div className="relative mt-6 flex items-end justify-between border-t border-white/15 pt-4">
              <div>
                <p className="text-[12px] text-white/65">صندوق الدولار</p>
                <p className="text-[17px] font-semibold">{formatMoney(s.box_usd, "USD")}</p>
              </div>
              <span className="text-[12px] text-gold-300">بورصة زيونة</span>
            </div>
          </Link>

          <Panel className="p-5">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-[16px] font-semibold">آخر الحركات</h2>
              <Link href="/cash" className="text-[12.5px] font-medium text-velvet-800 hover:underline underline-offset-4">
                الكل
              </Link>
            </div>
            {!ledger?.length ? (
              <p className="py-8 text-center text-[14px] text-ink-faint">ماكو حركات.</p>
            ) : (
              <ul className="flex flex-col">
                {ledger.map((r) => {
                  const inflow = n(r.amount_in) > 0;
                  const href = ledgerHref(r.source!, r.link_id);
                  const row = (
                    <>
                      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-[12px] ${inflow ? "bg-chip-emerald text-velvet-900" : "bg-chip-red text-overdue"}`}>
                        {inflow ? <ArrowDownLeft size={18} aria-hidden /> : <ArrowUpRight size={18} aria-hidden />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-medium">{LEDGER_KIND[r.kind!] ?? r.kind}</span>
                        <span className="block text-[12px] text-ink-faint">{formatDate(r.entry_date)}</span>
                      </span>
                      <span className={`shrink-0 text-[14px] font-semibold ${inflow ? "text-paid" : "text-ink"}`}>
                        {inflow ? "+" : "−"}
                        {formatMoney(inflow ? r.amount_in : r.amount_out, r.box as Currency)}
                      </span>
                    </>
                  );
                  return (
                    <li key={`${r.source}-${r.ref_id}-${r.kind}`} className="border-b border-line/70 last:border-0">
                      {href ? (
                        <Link href={href} className="flex items-center gap-3 py-3 hover:opacity-80">
                          {row}
                        </Link>
                      ) : (
                        <div className="flex items-center gap-3 py-3">{row}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          {s.low_stock > 0 && (
            <Link href="/inventory" className="card flex items-center gap-3 px-5 py-4 hover:bg-velvet-50">
              <span className="grid h-10 w-10 place-items-center rounded-[12px] bg-chip-gold text-gold-600">
                <Package size={18} aria-hidden />
              </span>
              <span className="flex-1 text-[14px]">{count(s.low_stock, "منتج", "منتجات")} مخزونه منخفض</span>
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
