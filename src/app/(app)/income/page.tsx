import type { Metadata } from "next";
import { BadgeCheck, Banknote, CalendarCheck, HandCoins, Landmark, Sigma } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import {EmptyState, Table } from "@/components/ui";
import { formatMoney, type Currency, formatAmount } from "@/lib/money";
import { formatDate, todayBaghdad } from "@/lib/dates";
import { LEDGER_KIND, monthRange, readMonth } from "@/lib/ledger";

export const metadata: Metadata = { title: "الإيرادات" };

const SALES_KINDS = ["cash_sale", "down_payment", "installment", "payoff"] as const;

export default async function IncomePage(props: PageProps<"/income">) {
  const sp = await props.searchParams;
  const month = readMonth(sp.month, todayBaghdad().slice(0, 7));
  const { start, end } = monthRange(month);
  const { supabase } = await requireUser();
  const [{ data: payments }, { data: injections }] = await Promise.all([
    supabase.from("payments").select("id, number, sale_id, kind, amount, currency, fx_rate, amount_iqd, paid_on, customers(name)").gte("paid_on", start).lt("paid_on", end).order("paid_on").order("number"),
    supabase.from("partner_injections").select("id, number, amount, currency, amount_iqd, entry_date, partners(name)").gte("entry_date", start).lt("entry_date", end).order("entry_date"),
  ]);
  const byKind = Object.fromEntries(SALES_KINDS.map((k) => [k, (payments ?? []).filter((p) => p.kind === k).reduce((a, p) => a + Number(p.amount_iqd), 0)]));
  const salesTotal = SALES_KINDS.reduce((a, k) => a + byKind[k], 0);
  const injTotal = (injections ?? []).reduce((a, i) => a + Number(i.amount_iqd), 0);

  return (
    <>
      <PageHeader title="الإيرادات" description="كل الفلوس اللي دخلت بالشهر، محوّلة للدينار بسعر صرف كل عملية." />
      <form className="mb-5 flex gap-2">
        <input type="month" name="month" defaultValue={month} dir="ltr" className="field w-auto" aria-label="الشهر" />
        <button className="btn-quiet">عرض</button>
      </form>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-6 mb-6">
        <StatCard icon={Banknote} label={LEDGER_KIND.cash_sale} value={formatAmount(byKind.cash_sale)} unit="د.ع" />
        <StatCard icon={CalendarCheck} tone="blue" label={LEDGER_KIND.down_payment} value={formatAmount(byKind.down_payment)} unit="د.ع" />
        <StatCard icon={HandCoins} tone="gold" label={LEDGER_KIND.installment} value={formatAmount(byKind.installment)} unit="د.ع" />
        <StatCard icon={BadgeCheck} label={LEDGER_KIND.payoff} value={formatAmount(byKind.payoff)} unit="د.ع" />
        <StatCard icon={Landmark} tone="blue" label="تعزيز صندوق" value={formatAmount(injTotal)} unit="د.ع" note="دين بذمة الشركة" />
        <StatCard icon={Sigma} tone="gold" label="المجموع" value={formatAmount(salesTotal + injTotal)} unit="د.ع" />
      </div>
      <p className="mb-6 text-[13.5px] text-ink-soft">
        إيرادات المبيعات {formatMoney(salesTotal)}. تعزيز الصندوق إيراد، بس يظل دين بذمة الشركة للشريك (شوف «الشركاء»).
      </p>

      {!payments?.length && !injections?.length ? (
        <EmptyState title="ماكو إيرادات بهذا الشهر" body="المبيعات والأقساط وتعزيزات الشركاء تظهر هنا." />
      ) : (
        <Table>
          <thead>
            <tr>
              <th>التاريخ</th>
              <th>النوع</th>
              <th>من</th>
              <th>المبلغ</th>
              <th>بالدينار</th>
            </tr>
          </thead>
          <tbody>
            {[
              ...(payments ?? []).map((p) => ({ key: p.id, date: p.paid_on, kind: LEDGER_KIND[p.kind], who: p.customers?.name ?? "زبون نقدي", href: `/sales/${p.sale_id}`, amount: p.amount, cur: p.currency as Currency, iqd: p.amount_iqd })),
              ...(injections ?? []).map((i) => ({ key: i.id, date: i.entry_date, kind: "تعزيز صندوق", who: i.partners?.name ?? "", href: "/partners", amount: i.amount, cur: i.currency as Currency, iqd: i.amount_iqd })),
            ]
              .sort((a, b) => a.date.localeCompare(b.date))
              .map((r) => (
                <tr key={r.key}>
                  <td className="whitespace-nowrap text-ink-soft">{formatDate(r.date)}</td>
                  <td>
                    <Link href={r.href} className="hover:underline underline-offset-4">
                      {r.kind}
                    </Link>
                  </td>
                  <td>{r.who}</td>
                  <td className="whitespace-nowrap">{formatMoney(r.amount, r.cur)}</td>
                  <td className="whitespace-nowrap">{formatMoney(r.iqd)}</td>
                </tr>
              ))}
          </tbody>
        </Table>
      )}
    </>
  );
}
