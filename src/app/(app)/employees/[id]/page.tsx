import type { Metadata } from "next";
import { HandCoins, Hourglass, Wallet } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import {Table } from "@/components/ui";
import { formatMoney, type Currency } from "@/lib/money";
import { formatDate, formatPeriod, todayBaghdad } from "@/lib/dates";
import { EmployeeForm } from "../EmployeeForm";
import { AdvanceForm } from "./AdvanceForm";

export const metadata: Metadata = { title: "موظف" };

export default async function EmployeePage(props: PageProps<"/employees/[id]">) {
  const { id } = await props.params;
  const { supabase } = await requireUser();
  const [{ data: employee }, { data: history }, { data: advances }, { data: balance }, { data: deductions }] = await Promise.all([
    supabase.from("employees").select("*").eq("id", id).maybeSingle(),
    supabase.from("employee_salary_history").select("*").eq("employee_id", id).order("changed_at", { ascending: false }),
    supabase.from("advances").select("*").eq("employee_id", id).order("given_on", { ascending: false }),
    supabase.from("advance_balances").select("*").eq("employee_id", id).maybeSingle(),
    supabase.from("payroll_items").select("advance_deduction, payroll_runs!inner(period, status)").eq("employee_id", id).gt("advance_deduction", 0).in("payroll_runs.status", ["approved", "paid"]),
  ]);
  if (!employee) notFound();
  const cur = employee.salary_currency as Currency;

  return (
    <>
      <PageHeader title={employee.name} description={[employee.job_title, employee.is_rep && "مندوب"].filter(Boolean).join(" · ") || "موظف"} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] items-start">
        <div className="flex flex-col gap-6">
          <EmployeeForm employee={employee} />
          <section>
            <h2 className="text-[16px] font-semibold mb-3">السلف</h2>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 mb-4">
              <StatCard icon={Wallet} label="مجموع السلف" value={formatMoney(Number(balance?.given ?? 0), cur)} />
              <StatCard icon={HandCoins} tone="gold" label="انخصم من الراتب" value={formatMoney(Number(balance?.deducted ?? 0), cur)} />
              <StatCard icon={Hourglass} tone="red" label="الباقي عليه" value={formatMoney(Number(balance?.outstanding ?? 0), cur)} danger={Number(balance?.outstanding ?? 0) > 0} />
            </div>
            {(advances?.length || deductions?.length) ? (
              <Table>
                <thead>
                  <tr>
                    <th>التاريخ / الشهر</th>
                    <th>الحركة</th>
                    <th>المبلغ</th>
                    <th>ملاحظات</th>
                  </tr>
                </thead>
                <tbody>
                  {(advances ?? []).map((a) => (
                    <tr key={a.id}>
                      <td className="text-ink-soft">{formatDate(a.given_on)}</td>
                      <td>سلفة #{a.number}</td>
                      <td>{formatMoney(a.amount, cur)}</td>
                      <td className="text-ink-soft">{a.notes ?? ""}</td>
                    </tr>
                  ))}
                  {(deductions ?? []).map((d) => (
                    <tr key={d.payroll_runs.period}>
                      <td className="text-ink-soft">{formatPeriod(d.payroll_runs.period)}</td>
                      <td>خصم من الراتب</td>
                      <td className="text-paid">− {formatMoney(d.advance_deduction, cur)}</td>
                      <td />
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : (
              <p className="text-[14.5px] text-ink-soft">ماكو سلف.</p>
            )}
          </section>
          {history && history.length > 0 && (
            <section>
              <h2 className="text-[16px] font-semibold mb-3">تاريخ الراتب</h2>
              <Table>
                <thead>
                  <tr>
                    <th>التاريخ</th>
                    <th>من</th>
                    <th>إلى</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={h.id}>
                      <td className="text-ink-soft">{formatDate(h.changed_at)}</td>
                      <td>{h.previous_salary === null ? "—" : formatMoney(h.previous_salary, h.currency as Currency)}</td>
                      <td>{formatMoney(h.new_salary, h.currency as Currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </section>
          )}
        </div>
        {employee.active && <AdvanceForm employeeId={id} currencyLabel={cur === "USD" ? "دولار" : "دينار"} today={todayBaghdad()} />}
      </div>
    </>
  );
}
