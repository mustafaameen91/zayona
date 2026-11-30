import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, Banknote, HandCoins, Package, ShoppingCart } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import { Panel } from "@/components/ui";
import { formatMoney } from "@/lib/money";
import { count, formatPeriod, todayBaghdad } from "@/lib/dates";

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

export default async function DashboardPage() {
  const { supabase } = await requireUser();
  const { data } = await supabase.rpc("dashboard_stats");
  const s = data as unknown as Stats;
  const max = Math.max(s.month_sales, s.month_collected, 1);

  return (
    <>
      <PageHeader
        title="الرئيسية"
        description={formatPeriod(todayBaghdad().slice(0, 7))}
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
        <div role="alert" className="mb-5 flex items-start gap-3 rounded-[var(--radius-panel)] border border-due/30 bg-due-soft p-4 text-due">
          <AlertTriangle size={20} aria-hidden className="mt-0.5 shrink-0" />
          <p className="text-[14.5px]">
            <strong className="font-semibold">تنبيه السيولة:</strong> مبيعات الشهر ({formatMoney(s.month_sales)}) أكثر من المستحصل ({formatMoney(s.month_collected)}) بفرق {formatMoney(s.month_sales - s.month_collected)}.
          </p>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <Link href="/cash?box=IQD" className="rounded-[var(--radius-panel)] bg-velvet-900 px-5 py-4 text-white hover:bg-velvet-800 transition-colors">
          <p className="text-[13.5px] text-velvet-100">صندوق الدينار</p>
          <p className="mt-1 text-[22px] font-semibold">{formatMoney(s.box_iqd)}</p>
        </Link>
        <Link href="/cash?box=USD" className="rounded-[var(--radius-panel)] border border-line bg-panel px-5 py-4 hover:border-velvet-200 transition-colors">
          <p className="text-[13.5px] text-ink-soft">صندوق الدولار</p>
          <p className="mt-1 text-[22px] font-semibold">{formatMoney(s.box_usd, "USD")}</p>
        </Link>
        <Link href="/collections" className="rounded-[var(--radius-panel)] border border-line bg-panel px-5 py-4 hover:border-velvet-200 transition-colors">
          <p className="text-[13.5px] text-ink-soft">مستحق اليوم</p>
          <p className="mt-1 text-[22px] font-semibold">{formatMoney(s.due_today)}</p>
          <p className="text-[13px] text-ink-soft">{s.due_today_count ? count(s.due_today_count, "عميل", "عملاء") : "ماكو"}</p>
        </Link>
        <Link href="/collections?tab=overdue" className={`rounded-[var(--radius-panel)] border px-5 py-4 transition-colors ${s.overdue_amount ? "border-overdue/30 bg-overdue-soft hover:border-overdue/60" : "border-line bg-panel hover:border-velvet-200"}`}>
          <p className={`text-[13.5px] ${s.overdue_amount ? "text-overdue" : "text-ink-soft"}`}>المتأخر</p>
          <p className={`mt-1 text-[22px] font-semibold ${s.overdue_amount ? "text-overdue" : ""}`}>{formatMoney(s.overdue_amount)}</p>
          <p className={`text-[13px] ${s.overdue_amount ? "text-overdue" : "text-ink-soft"}`}>
            {s.overdue_customers ? `${count(s.overdue_customers, "عميل", "عملاء")} · ${s.alert_customers} أكثر من ${s.alert_days} أيام` : "ماكو متأخرين"}
          </p>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] items-start">
        <Panel className="p-5 lg:p-6">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-[16px] font-semibold">المبيعات مقابل الاستحصال</h2>
            <p className="text-[13px] text-ink-soft">من أول الشهر لليوم</p>
          </div>
          <dl className="mt-5 flex flex-col gap-4">
            {[
              ["المبيعات", s.month_sales, `${count(s.month_sales_count, "بيعة", "بيعات")}`, "bg-velvet-700"],
              ["المستحصل", s.month_collected, "نقد ومقدمات وأقساط", "bg-gold-500"],
            ].map(([label, v, sub, color]) => (
              <div key={label as string}>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-[14.5px]">
                    {label} <span className="text-[12.5px] text-ink-faint">{sub}</span>
                  </dt>
                  <dd className="text-[16px] font-semibold">{formatMoney(v as number)}</dd>
                </div>
                <div className="mt-1.5 h-2.5 rounded-full bg-ground">
                  <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(1, ((v as number) / max) * 100)}%` }} />
                </div>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-[13px] text-ink-soft">القاعدة: المبيعات ما لازم تتجاوز الاستحصال. التنبيه هسه للعلم، وما يمنع البيع.</p>
        </Panel>

        <Panel className="p-2">
          {[
            { href: "/collections", icon: HandCoins, label: "استحصال اليوم", note: s.due_today_count ? count(s.due_today_count, "عميل", "عملاء") : "" },
            { href: "/expenses", icon: Banknote, label: "تسجيل مصروف", note: "" },
            { href: "/inventory", icon: Package, label: "المخزون", note: s.low_stock ? `${s.low_stock} منخفض` : "" },
          ].map(({ href, icon: Icon, label, note }) => (
            <Link key={href} href={href} className="flex items-center gap-3 rounded-[var(--radius-control)] px-3 h-12 hover:bg-ground">
              <Icon size={18} aria-hidden className="text-velvet-700" />
              <span className="flex-1 text-[14.5px]">{label}</span>
              {note && <span className="text-[13px] text-due">{note}</span>}
              <ArrowLeft size={16} aria-hidden className="text-ink-faint" />
            </Link>
          ))}
        </Panel>
      </div>
    </>
  );
}
