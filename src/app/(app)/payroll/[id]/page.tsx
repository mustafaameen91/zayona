import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Printer } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import { Badge, Panel, Table } from "@/components/ui";
import { formatMoney, type Currency } from "@/lib/money";
import { formatDate, formatPeriod, todayBaghdad } from "@/lib/dates";
import { RUN_STATUS } from "@/lib/payroll";
import { ItemEditor, RunActions } from "../PayrollForms";

export const metadata: Metadata = { title: "مسير رواتب" };

export default async function PayrollRunPage(props: PageProps<"/payroll/[id]">) {
  const { id } = await props.params;
  const { supabase } = await requireUser();
  const [{ data: run }, { data: items }, { data: balances }] = await Promise.all([
    supabase.from("payroll_runs").select("*").eq("id", id).maybeSingle(),
    supabase.from("payroll_items").select("*, employees(is_rep)").eq("run_id", id).order("employee_name"),
    supabase.from("advance_balances").select("employee_id, outstanding"),
  ]);
  if (!run) notFound();
  const owed = new Map((balances ?? []).map((b) => [b.employee_id, Number(b.outstanding)]));
  const rows = (items ?? []).map((i) => ({
    ...i,
    currency: i.currency as Currency,
    base_salary: Number(i.base_salary),
    bonus: Number(i.bonus),
    incentive_value: i.incentive_value === null ? null : Number(i.incentive_value),
    incentive_amount: Number(i.incentive_amount),
    other_additions: Number(i.other_additions),
    absent_days: Number(i.absent_days),
    absence_deduction: Number(i.absence_deduction),
    penalty: Number(i.penalty),
    other_deductions: Number(i.other_deductions),
    advance_deduction: Number(i.advance_deduction),
    net: Number(i.net),
    is_rep: !!i.employees?.is_rep,
    // while a draft, the deduction being typed is not counted yet, so show what is owed before it
    advance_outstanding: owed.get(i.employee_id) ?? 0,
  }));
  const totals = (["IQD", "USD"] as Currency[]).map((c) => [c, rows.filter((r) => r.currency === c).reduce((a, r) => a + r.net, 0)] as const).filter(([, v]) => v);
  const st = RUN_STATUS[run.status];

  return (
    <>
      <PageHeader
        title={`رواتب ${formatPeriod(run.period)}`}
        description={run.status === "paid" ? `انصرفت بتاريخ ${formatDate(run.pay_date)}` : `${rows.length} موظف`}
        actions={
          <>
            <Badge tone={st.tone}>{st.label}</Badge>
            <a href={`/print/payroll/${run.id}`} target="_blank" rel="noreferrer" className="btn-quiet">
              <Printer size={16} aria-hidden /> قسائم الرواتب
            </a>
          </>
        }
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] items-start">
        <div className="flex flex-col gap-4">
          {run.status === "draft" ? (
            rows.map((r) => <ItemEditor key={r.id} item={r} />)
          ) : (
            <Table>
              <thead>
                <tr>
                  <th>الموظف</th>
                  <th>الاسمي</th>
                  <th>إضافات</th>
                  <th>خصومات</th>
                  <th>خصم سلفة</th>
                  <th>الصافي</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="font-medium">{r.employee_name}</td>
                    <td>{formatMoney(r.base_salary, r.currency)}</td>
                    <td>{formatMoney(r.bonus + r.incentive_amount + r.other_additions, r.currency)}</td>
                    <td>{formatMoney(r.absence_deduction + r.penalty + r.other_deductions, r.currency)}</td>
                    <td>{formatMoney(r.advance_deduction, r.currency)}</td>
                    <td className="font-semibold">{formatMoney(r.net, r.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </div>
        <div className="flex flex-col gap-4 lg:sticky lg:top-6">
          <Panel className="px-5 py-4">
            <p className="text-[13.5px] text-ink-soft">مجموع الصافي</p>
            {totals.length ? totals.map(([c, v]) => <p key={c} className="mt-1 text-[22px] font-semibold">{formatMoney(v, c)}</p>) : <p className="mt-1 text-[22px] font-semibold">—</p>}
          </Panel>
          <RunActions id={run.id} status={run.status} today={todayBaghdad()} />
        </div>
      </div>
    </>
  );
}
