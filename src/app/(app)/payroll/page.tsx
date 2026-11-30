import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import { Badge, EmptyState, Table } from "@/components/ui";
import { formatMoney, type Currency } from "@/lib/money";
import { formatPeriod, todayBaghdad } from "@/lib/dates";
import { RUN_STATUS } from "@/lib/payroll";
import { NewRunForm } from "./PayrollForms";

export const metadata: Metadata = { title: "الرواتب" };

export default async function PayrollPage() {
  const { supabase } = await requireUser();
  const { data: runs } = await supabase.from("payroll_runs").select("id, period, status, pay_date, payroll_items(currency, net)").order("period", { ascending: false });
  return (
    <>
      <PageHeader title="الرواتب" description="مسير لكل شهر: مسودة، بعدها معتمد، بعدها مدفوع." />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] items-start">
        {!runs?.length ? (
          <EmptyState title="ماكو مسيرات" body="سوّ مسير الشهر، وعدّل لكل موظف المكافأة والحافز والغياب والخصومات." />
        ) : (
          <Table>
            <thead>
              <tr>
                <th>الشهر</th>
                <th>الموظفين</th>
                <th>صافي الرواتب</th>
                <th>الحالة</th>
              </tr>
            </thead>
            <tbody>
              {runs.map((r) => {
                const totals = (["IQD", "USD"] as Currency[])
                  .map((c) => [c, r.payroll_items.filter((i) => i.currency === c).reduce((a, i) => a + Number(i.net), 0)] as const)
                  .filter(([, v]) => v);
                return (
                  <tr key={r.id}>
                    <td>
                      <Link href={`/payroll/${r.id}`} className="font-medium hover:text-velvet-700 hover:underline underline-offset-4">
                        {formatPeriod(r.period)}
                      </Link>
                    </td>
                    <td>{r.payroll_items.length}</td>
                    <td className="whitespace-nowrap">{totals.map(([c, v]) => formatMoney(v, c)).join(" + ") || "—"}</td>
                    <td>
                      <Badge tone={RUN_STATUS[r.status].tone}>{RUN_STATUS[r.status].label}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
        <NewRunForm defaultPeriod={todayBaghdad().slice(0, 7)} />
      </div>
    </>
  );
}
