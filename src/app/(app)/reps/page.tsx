import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { repMonth } from "@/lib/reps";
import { PageHeader } from "@/components/shell/PageHeader";
import { EmptyState, Table } from "@/components/ui";
import { formatMoney } from "@/lib/money";
import { todayBaghdad } from "@/lib/dates";
import { RepForm } from "./RepForm";

export const metadata: Metadata = { title: "المندوبين" };

export default async function RepsPage(props: PageProps<"/reps">) {
  const sp = await props.searchParams;
  const month = typeof sp.month === "string" && /^\d{4}-\d{2}$/.test(sp.month) ? sp.month : todayBaghdad().slice(0, 7);
  const { supabase } = await requireUser();
  const [{ data: reps }, { data: customers }, stats] = await Promise.all([
    supabase.from("employees").select("id, name, phone, active").eq("is_rep", true).order("active", { ascending: false }).order("name"),
    supabase.from("customers").select("rep_id").eq("disabled", false).not("rep_id", "is", null),
    repMonth(supabase, month),
  ]);
  const custCount = new Map<string, number>();
  for (const c of customers ?? []) custCount.set(c.rep_id!, (custCount.get(c.rep_id!) ?? 0) + 1);

  return (
    <>
      <PageHeader title="المندوبين" description="للاطلاع: كم جهاز باع كل مندوب بالشهر، حتى تقررون المكافأة." />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] items-start">
        <div>
          <form className="mb-4 flex gap-2">
            <input type="month" name="month" defaultValue={month} dir="ltr" className="field w-auto" aria-label="الشهر" />
            <button className="btn-quiet">عرض</button>
          </form>
          {!reps?.length ? (
            <EmptyState title="ماكو مندوبين" body="أضف المندوب، وبعدها اربط العملاء بيه من صفحة العميل." />
          ) : (
            <Table>
              <thead>
                <tr>
                  <th>المندوب</th>
                  <th>العملاء</th>
                  <th>أجهزة هذا الشهر</th>
                  <th>قيمة المبيعات</th>
                </tr>
              </thead>
              <tbody>
                {reps.map((r) => {
                  const s = stats.get(r.id);
                  return (
                    <tr key={r.id} className={r.active ? "" : "opacity-60"}>
                      <td>
                        <Link href={`/reps/${r.id}`} className="font-medium hover:text-velvet-700 hover:underline underline-offset-4">
                          {r.name}
                        </Link>
                      </td>
                      <td>{custCount.get(r.id) ?? 0}</td>
                      <td className="font-semibold">{s?.devices ?? 0}</td>
                      <td>{formatMoney(s?.value ?? 0)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </div>
        <RepForm />
      </div>
    </>
  );
}
