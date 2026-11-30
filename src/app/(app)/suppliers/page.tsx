import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import { Badge, EmptyState, Table } from "@/components/ui";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "الموردين" };

export default async function SuppliersPage() {
  const { supabase } = await requireUser();
  const [{ data: suppliers }, { data: balances }] = await Promise.all([
    supabase.from("suppliers").select("*").order("active", { ascending: false }).order("name"),
    supabase.from("supplier_balances").select("supplier_id, balance_iqd"),
  ]);
  const balanceOf = new Map((balances ?? []).map((b) => [b.supplier_id, Number(b.balance_iqd ?? 0)]));

  return (
    <>
      <PageHeader
        title="الموردين"
        description="الرصيد هو المتبقي بذمتنا للمورد، بالدينار"
        actions={
          <Link href="/suppliers/new" className="btn-primary">
            <Plus size={18} aria-hidden /> مورد جديد
          </Link>
        }
      />
      {!suppliers?.length ? (
        <EmptyState title="ماكو موردين لحد هسه" body="أضف المورد أول، وبعدها تقدر تسوي أمر شراء منه." action={{ href: "/suppliers/new", label: "إضافة مورد" }} />
      ) : (
        <Table>
          <thead>
            <tr>
              <th>المورد</th>
              <th>الهاتف</th>
              <th>المتبقي بذمتنا</th>
              <th>
                <span className="sr-only">الحالة</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {suppliers.map((s) => {
              const bal = balanceOf.get(s.id) ?? 0;
              return (
                <tr key={s.id} className={s.active ? "" : "opacity-60"}>
                  <td>
                    <Link href={`/suppliers/${s.id}`} className="font-medium hover:text-velvet-700 hover:underline underline-offset-4">
                      {s.name}
                    </Link>
                  </td>
                  <td dir="ltr" className="text-end text-ink-soft">
                    {s.phone ?? "—"}
                  </td>
                  <td className={`whitespace-nowrap ${bal > 0 ? "font-semibold text-due" : "text-ink-soft"}`}>{formatMoney(bal)}</td>
                  <td className="text-end">{!s.active && <Badge>موقوف</Badge>}</td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </>
  );
}
