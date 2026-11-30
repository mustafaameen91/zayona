import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import { Badge, EmptyState, Table } from "@/components/ui";
import { formatMoney, type Currency } from "@/lib/money";

export const metadata: Metadata = { title: "الموظفين" };

export default async function EmployeesPage() {
  const { supabase } = await requireUser();
  const [{ data: employees }, { data: balances }] = await Promise.all([
    supabase.from("employees").select("*").order("active", { ascending: false }).order("name"),
    supabase.from("advance_balances").select("employee_id, outstanding"),
  ]);
  const owed = new Map((balances ?? []).map((b) => [b.employee_id, Number(b.outstanding)]));
  return (
    <>
      <PageHeader
        title="الموظفين"
        description="الرواتب الاسمية والسلف"
        actions={
          <Link href="/employees/new" className="btn-primary">
            <Plus size={18} aria-hidden /> موظف جديد
          </Link>
        }
      />
      {!employees?.length ? (
        <EmptyState title="ماكو موظفين" body="أضف الموظفين برواتبهم حتى يدخلون بمسير الرواتب." action={{ href: "/employees/new", label: "إضافة موظف" }} />
      ) : (
        <Table>
          <thead>
            <tr>
              <th>الموظف</th>
              <th>الوظيفة</th>
              <th>الراتب الاسمي</th>
              <th>سلفة باقية</th>
              <th>
                <span className="sr-only">الحالة</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {employees.map((e) => (
              <tr key={e.id} className={e.active ? "" : "opacity-60"}>
                <td>
                  <Link href={`/employees/${e.id}`} className="font-medium hover:text-velvet-700 hover:underline underline-offset-4">
                    {e.name}
                  </Link>
                </td>
                <td className="text-ink-soft">{e.job_title ?? "—"}</td>
                <td className="whitespace-nowrap">{formatMoney(e.base_salary, e.salary_currency as Currency)}</td>
                <td className={owed.get(e.id) ? "text-due font-medium" : "text-ink-soft"}>{owed.get(e.id) ? formatMoney(owed.get(e.id), e.salary_currency as Currency) : "—"}</td>
                <td className="text-end">
                  {e.is_rep && <Badge tone="gold">مندوب</Badge>} {!e.active && <Badge>متوقف</Badge>}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  );
}
