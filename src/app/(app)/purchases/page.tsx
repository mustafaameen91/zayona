import type { Metadata } from "next";
import { ClipboardList, FilePen, PackageCheck } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import Link from "next/link";
import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import { Badge, EmptyState, Table } from "@/components/ui";
import { formatMoney, type Currency } from "@/lib/money";
import { formatDate } from "@/lib/dates";
import { PO_PAYMENT, PO_STATUS } from "@/lib/purchases";

export const metadata: Metadata = { title: "أوامر الشراء" };

export default async function PurchasesPage() {
  const { supabase } = await requireUser();
  const [{ data: orders }, { data: totals }] = await Promise.all([
    supabase.from("purchase_orders").select("id, number, order_date, currency, payment, status, suppliers(name)").order("number", { ascending: false }).limit(200),
    supabase.from("purchase_order_totals").select("id, total, units"),
  ]);
  const totalOf = new Map((totals ?? []).map((t) => [t.id, t]));

  return (
    <>
      <PageHeader
        title="أوامر الشراء"
        description="آخر 200 أمر"
        actions={
          <Link href="/purchases/new" className="btn-primary">
            <Plus size={18} aria-hidden /> أمر شراء جديد
          </Link>
        }
      />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3 mb-6">
        <StatCard icon={ClipboardList} label="أوامر الشراء" value={String(orders?.length ?? 0)} note="آخر 200" />
        <StatCard icon={FilePen} tone="gold" label="مسودات تنتظر الاستلام" value={String(orders?.filter((o) => o.status === "draft").length ?? 0)} />
        <StatCard icon={PackageCheck} tone="blue" label="مستلمة" value={String(orders?.filter((o) => o.status === "received").length ?? 0)} href="/inventory" />
      </div>
      {!orders?.length ? (
        <EmptyState title="ماكو أوامر شراء" body="أمر الشراء يدخل البضاعة للمخزن بكلفتها، ومنه تنحسب الأرباح." action={{ href: "/purchases/new", label: "أمر شراء جديد" }} />
      ) : (
        <Table>
          <thead>
            <tr>
              <th>الرقم</th>
              <th>المورد</th>
              <th>التاريخ</th>
              <th>القطع</th>
              <th>المجموع</th>
              <th>الدفع</th>
              <th>الحالة</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => {
              const t = totalOf.get(o.id);
              const st = PO_STATUS[o.status];
              return (
                <tr key={o.id}>
                  <td>
                    <Link href={`/purchases/${o.id}`} className="font-medium hover:text-velvet-700 hover:underline underline-offset-4">
                      #{o.number}
                    </Link>
                  </td>
                  <td>{o.suppliers?.name}</td>
                  <td className="text-ink-soft whitespace-nowrap">{formatDate(o.order_date)}</td>
                  <td>{t?.units ?? 0}</td>
                  <td className="whitespace-nowrap">{formatMoney(t?.total, o.currency as Currency)}</td>
                  <td className="text-ink-soft">{PO_PAYMENT[o.payment]}</td>
                  <td>
                    <Badge tone={st.tone}>{st.label}</Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </>
  );
}
