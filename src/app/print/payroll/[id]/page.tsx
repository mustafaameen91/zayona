import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { PrintShell, printTable } from "@/components/print/PrintShell";
import { formatMoney, type Currency } from "@/lib/money";
import { formatDate, formatPeriod } from "@/lib/dates";

export const metadata = { title: "قسائم الرواتب" };

// All slips of a run, one per page; ?item=<id> prints a single slip.
export default async function PayslipsPage(props: PageProps<"/print/payroll/[id]">) {
  const { id } = await props.params;
  const sp = await props.searchParams;
  const { supabase } = await requireUser();
  const [{ data: run }, { data: items }] = await Promise.all([
    supabase.from("payroll_runs").select("*").eq("id", id).maybeSingle(),
    supabase.from("payroll_items").select("*").eq("run_id", id).order("employee_name"),
  ]);
  if (!run) notFound();
  const list = (items ?? []).filter((i) => typeof sp.item !== "string" || i.id === sp.item);

  return (
    <>
      {list.map((i, n) => {
        const cur = i.currency as Currency;
        const m = (v: number | string) => formatMoney(v, cur);
        const add: [string, number][] = [
          ["الراتب الاسمي", Number(i.base_salary)],
          ["مكافأة", Number(i.bonus)],
          ["حافز", Number(i.incentive_amount)],
          ["إضافات أخرى", Number(i.other_additions)],
        ];
        const ded: [string, number][] = [
          [`غياب (${Number(i.absent_days)} يوم)`, Number(i.absence_deduction)],
          ["عقوبة", Number(i.penalty)],
          ["خصومات أخرى", Number(i.other_deductions)],
          ["خصم سلفة", Number(i.advance_deduction)],
        ];
        return (
          <div key={i.id} className={n < list.length - 1 ? "break-after-page" : ""}>
            <PrintShell title="قسيمة راتب" number={formatPeriod(run.period)} numberLabel="الشهر" date={run.pay_date ? formatDate(run.pay_date) : undefined} size="A5" signatures={["الموظف", "المحاسب"]}>
              <p className="mb-3 text-[15px]">
                <strong>{i.employee_name}</strong> {i.job_title && <span className="text-ink-soft">· {i.job_title}</span>}
              </p>
              <table className={printTable}>
                <thead>
                  <tr>
                    <th>الاستحقاقات</th>
                    <th>المبلغ</th>
                    <th>الاستقطاعات</th>
                    <th>المبلغ</th>
                  </tr>
                </thead>
                <tbody>
                  {add.map(([a, av], k) => (
                    <tr key={a}>
                      <td>{a}</td>
                      <td>{m(av)}</td>
                      <td>{ded[k][0]}</td>
                      <td>{m(ded[k][1])}</td>
                    </tr>
                  ))}
                  <tr className="font-semibold">
                    <td>المجموع</td>
                    <td>{m(add.reduce((s, [, v]) => s + v, 0))}</td>
                    <td>المجموع</td>
                    <td>{m(ded.reduce((s, [, v]) => s + v, 0))}</td>
                  </tr>
                </tbody>
              </table>
              <p className="mt-4 text-[16px]">
                الصافي: <strong className="text-[18px]">{m(Number(i.net))}</strong>
              </p>
              {run.status !== "paid" && <p className="mt-2 text-[12px] text-due">المسير غير مدفوع بعد ({run.status === "draft" ? "مسودة" : "معتمد"}).</p>}
            </PrintShell>
          </div>
        );
      })}
    </>
  );
}
