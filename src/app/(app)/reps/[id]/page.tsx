import type { Metadata } from "next";
import { Smartphone, TrendingUp, Users } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { repMonth } from "@/lib/reps";
import { PageHeader } from "@/components/shell/PageHeader";
import {Badge, EmptyState, Table } from "@/components/ui";
import { formatMoney, formatAmount } from "@/lib/money";
import { todayBaghdad } from "@/lib/dates";

export const metadata: Metadata = { title: "مندوب" };

export default async function RepPage(props: PageProps<"/reps/[id]">) {
  const { id } = await props.params;
  const month = todayBaghdad().slice(0, 7);
  const { supabase } = await requireUser();
  const [{ data: rep }, { data: customers }, { data: balances }, stats] = await Promise.all([
    supabase.from("employees").select("*").eq("id", id).eq("is_rep", true).maybeSingle(),
    supabase.from("customers").select("id, name, phone, disabled").eq("rep_id", id).order("name"),
    supabase.from("sale_balances").select("customer_id, remaining, overdue_amount").eq("kind", "installment").eq("status", "active"),
    repMonth(supabase, month),
  ]);
  if (!rep) notFound();
  const owed = new Map<string, { remaining: number; overdue: number }>();
  for (const b of balances ?? []) {
    const c = owed.get(b.customer_id!) ?? { remaining: 0, overdue: 0 };
    owed.set(b.customer_id!, { remaining: c.remaining + Number(b.remaining), overdue: c.overdue + Number(b.overdue_amount) });
  }
  const s = stats.get(id);

  return (
    <>
      <PageHeader title={rep.name} description={rep.phone ?? "مندوب"} />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3 mb-6">
        <StatCard icon={Users} label="العملاء" value={String(customers?.length ?? 0)} />
        <StatCard icon={Smartphone} tone="blue" label="أجهزة هذا الشهر" value={String(s?.devices ?? 0)} />
        <StatCard icon={TrendingUp} tone="gold" label="مبيعات هذا الشهر" value={formatAmount(s?.value ?? 0)} unit="د.ع" />
      </div>
      {!customers?.length ? (
        <EmptyState title="ماكو عملاء لهذا المندوب" body="اربط العميل بالمندوب من صفحة تعديل العميل." />
      ) : (
        <Table>
          <thead>
            <tr>
              <th>العميل</th>
              <th>الهاتف</th>
              <th>المتبقي</th>
              <th>المتأخر</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => {
              const o = owed.get(c.id);
              return (
                <tr key={c.id}>
                  <td>
                    <Link href={`/customers/${c.id}`} className="font-medium hover:underline underline-offset-4">
                      {c.name}
                    </Link>
                    {c.disabled && (
                      <span className="ms-2">
                        <Badge tone="overdue">موقوف</Badge>
                      </span>
                    )}
                  </td>
                  <td dir="ltr" className="text-end text-ink-soft">
                    {c.phone ?? "—"}
                  </td>
                  <td>{o?.remaining ? formatMoney(o.remaining) : "—"}</td>
                  <td className={o?.overdue ? "font-semibold text-overdue" : ""}>{o?.overdue ? formatMoney(o.overdue) : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </>
  );
}
