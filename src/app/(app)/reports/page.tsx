import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import { Panel, Table } from "@/components/ui";
import { StatCard } from "@/components/StatCard";
import { HandCoins, Hourglass, Package, Percent, Receipt, Sigma, TrendingUp, TriangleAlert, type LucideIcon } from "lucide-react";
import { formatAmount, formatMoney } from "@/lib/money";
import { formatDate, todayBaghdad } from "@/lib/dates";
import { categoryLabel, type Category } from "@/lib/catalog";
import { LEDGER_KIND } from "@/lib/ledger";
import { PrintButton } from "./PrintButton";

export const metadata: Metadata = { title: "التقارير" };

type R = {
  sales: { count: number; total: number; cost: number; profit: number; discounts: number };
  by_kind: { kind: "cash" | "installment"; count: number; total: number; profit: number }[];
  by_category: { category: Category; units: number; total: number; cost: number }[];
  by_plan: { plan: string; count: number; total: number; down: number }[];
  by_rep: { rep: string; devices: number; count: number; total: number }[];
  collected: { kind: string; total: number }[];
  expenses: { type: string; total: number }[];
  advances: number;
  supplier_payments: number;
  injections: number;
  repayments: number;
  outstanding: number;
  overdue: number;
};

function Kpi({ label, value, tone = "", icon = Sigma, chip = "emerald" }: { label: string; value: number; tone?: string; icon?: LucideIcon; chip?: "emerald" | "gold" | "blue" | "red" }) {
  return <StatCard icon={icon} tone={chip} label={label} value={formatAmount(value)} unit="د.ع" danger={tone === "text-overdue"} />;
}

const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

export default async function ReportsPage(props: PageProps<"/reports">) {
  const sp = await props.searchParams;
  const today = todayBaghdad();
  const from = isDate(sp.from) ? sp.from : `${today.slice(0, 7)}-01`;
  const to = isDate(sp.to) ? sp.to : today;
  const { supabase } = await requireUser();
  const { data } = await supabase.rpc("report_summary", { p_from: from, p_to: to });
  const r = data as unknown as R;
  const collected = r.collected.reduce((a, c) => a + Number(c.total), 0);
  const expenses = r.expenses.reduce((a, e) => a + Number(e.total), 0);
  const cashOut = expenses + Number(r.advances) + Number(r.supplier_payments) + Number(r.repayments);
  const cashIn = collected + Number(r.injections);

  return (
    <>
      <PageHeader title="التقارير" description={`من ${formatDate(from)} إلى ${formatDate(to)} · العملاء الموقوفين خارج أرقام المبيعات`} actions={<PrintButton />} />
      <form className="mb-6 flex flex-wrap items-end gap-2 print:hidden">
        <label className="text-[13.5px] text-ink-soft">
          من
          <input type="date" name="from" defaultValue={from} dir="ltr" className="field mt-1 w-auto" />
        </label>
        <label className="text-[13.5px] text-ink-soft">
          إلى
          <input type="date" name="to" defaultValue={to} dir="ltr" className="field mt-1 w-auto" />
        </label>
        <button className="btn-quiet">عرض</button>
      </form>

      <h2 className="mb-3 text-[16px] font-semibold">المبيعات والأرباح</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-4">
        <Kpi icon={Receipt} label={`المبيعات (${r.sales.count})`} value={r.sales.total} />
        <Kpi icon={Package} chip="blue" label="الكلفة (FIFO)" value={r.sales.cost} />
        <Kpi icon={TrendingUp} chip="gold" label="الربح" value={r.sales.profit} tone={r.sales.profit >= 0 ? "" : "text-overdue"} />
        <Kpi icon={Percent} chip="red" label="الخصومات" value={r.sales.discounts} />
      </div>
      <p className="-mt-2 mb-4 text-[13px] text-ink-soft">
        هامش الربح: {r.sales.total ? ((r.sales.profit / r.sales.total) * 100).toFixed(1) : "0"}%. الربح ينحسب يوم البيع، والمستحصل فعلياً تحت.
      </p>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 mb-8">
        <Table minWidth={0}>
          <thead>
            <tr>
              <th>التصنيف</th>
              <th>القطع</th>
              <th>المبيعات</th>
              <th>الربح</th>
            </tr>
          </thead>
          <tbody>
            {r.by_category.map((c) => (
              <tr key={c.category}>
                <td>{categoryLabel(c.category)}</td>
                <td>{c.units}</td>
                <td>{formatMoney(c.total)}</td>
                <td>{formatMoney(Number(c.total) - Number(c.cost))}</td>
              </tr>
            ))}
            {r.by_kind.map((k) => (
              <tr key={k.kind} className="text-ink-soft">
                <td>{k.kind === "cash" ? "منها نقدي" : "منها أقساط"}</td>
                <td>{k.count} بيعة</td>
                <td>{formatMoney(k.total)}</td>
                <td>{formatMoney(k.profit)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
        <Table minWidth={0}>
          <thead>
            <tr>
              <th>الخطة</th>
              <th>البيعات</th>
              <th>المبلغ</th>
              <th>المقدمات</th>
            </tr>
          </thead>
          <tbody>
            {r.by_plan.length ? (
              r.by_plan.map((p) => (
                <tr key={p.plan}>
                  <td>{p.plan}</td>
                  <td>{p.count}</td>
                  <td>{formatMoney(p.total)}</td>
                  <td>{formatMoney(p.down)}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="text-ink-soft">ماكو بيعات أقساط بالفترة.</td>
              </tr>
            )}
          </tbody>
        </Table>
      </div>

      <h2 className="mb-3 text-[16px] font-semibold">الاستحصال والديون</h2>
      <div className="grid gap-3 sm:grid-cols-3 mb-4">
        <Kpi icon={HandCoins} chip="gold" label="المستحصل بالفترة" value={collected} />
        <Kpi icon={Hourglass} chip="blue" label="الباقي بذمة العملاء" value={r.outstanding} />
        <Kpi icon={TriangleAlert} chip="red" label="المتأخر اليوم" value={r.overdue} tone={r.overdue ? "text-overdue" : ""} />
      </div>
      <div className="mb-8 flex flex-wrap gap-2">
        {r.collected.map((c) => (
          <span key={c.kind} className="rounded-full border border-line bg-panel px-3.5 py-1.5 text-[13.5px]">
            {LEDGER_KIND[c.kind] ?? c.kind}: <strong className="font-semibold">{formatMoney(c.total)}</strong>
          </span>
        ))}
      </div>

      <h2 className="mb-3 text-[16px] font-semibold">الإيرادات والمصروفات</h2>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 mb-8">
        <Table minWidth={0}>
          <thead>
            <tr>
              <th>داخل</th>
              <th>المبلغ</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>المبيعات والأقساط</td>
              <td>{formatMoney(collected)}</td>
            </tr>
            <tr>
              <td>تعزيز صندوق</td>
              <td>{formatMoney(r.injections)}</td>
            </tr>
            <tr className="font-semibold">
              <td>المجموع</td>
              <td>{formatMoney(cashIn)}</td>
            </tr>
          </tbody>
        </Table>
        <Table minWidth={0}>
          <thead>
            <tr>
              <th>طالع</th>
              <th>المبلغ</th>
            </tr>
          </thead>
          <tbody>
            {r.expenses.map((e) => (
              <tr key={e.type}>
                <td>{e.type}</td>
                <td>{formatMoney(e.total)}</td>
              </tr>
            ))}
            <tr>
              <td>تسديد موردين</td>
              <td>{formatMoney(r.supplier_payments)}</td>
            </tr>
            <tr>
              <td>سلف موظفين</td>
              <td>{formatMoney(r.advances)}</td>
            </tr>
            <tr>
              <td>تسديد للشركاء</td>
              <td>{formatMoney(r.repayments)}</td>
            </tr>
            <tr className="font-semibold">
              <td>المجموع</td>
              <td>{formatMoney(cashOut)}</td>
            </tr>
          </tbody>
        </Table>
      </div>
      <Panel className="px-5 py-4 mb-8">
        <p className="text-[13.5px] text-ink-soft">صافي حركة الصناديق بالفترة (بالدينار)</p>
        <p className={`mt-1 text-[22px] font-semibold ${cashIn - cashOut >= 0 ? "text-paid" : "text-overdue"}`}>{formatMoney(cashIn - cashOut)}</p>
      </Panel>

      <h2 className="mb-3 text-[16px] font-semibold">المندوبين</h2>
      <Table minWidth={0}>
        <thead>
          <tr>
            <th>المندوب</th>
            <th>أجهزة</th>
            <th>بيعات</th>
            <th>المبلغ</th>
          </tr>
        </thead>
        <tbody>
          {r.by_rep.length ? (
            r.by_rep.map((x) => (
              <tr key={x.rep}>
                <td>{x.rep}</td>
                <td className="font-semibold">{x.devices}</td>
                <td>{x.count}</td>
                <td>{formatMoney(x.total)}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={4} className="text-ink-soft">ماكو مبيعات مندوبين بالفترة.</td>
            </tr>
          )}
        </tbody>
      </Table>
    </>
  );
}
