import type { Metadata } from "next";
import { Banknote, Coins, Package, Truck } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import {Badge, Table } from "@/components/ui";
import { formatMoney, type Currency } from "@/lib/money";
import { formatDate } from "@/lib/dates";
import { PO_PAYMENT, PO_STATUS } from "@/lib/purchases";
import { OrderActions } from "./OrderActions";

export const metadata: Metadata = { title: "أمر شراء" };

export default async function PurchasePage(props: PageProps<"/purchases/[id]">) {
  const { id } = await props.params;
  const { supabase } = await requireUser();
  const [{ data: po }, { data: items }, { data: total }] = await Promise.all([
    supabase.from("purchase_orders").select("*, suppliers(id, name)").eq("id", id).maybeSingle(),
    supabase.from("purchase_order_items").select("*, products(id, name)").eq("purchase_order_id", id),
    supabase.from("purchase_order_totals").select("*").eq("id", id).maybeSingle(),
  ]);
  if (!po) notFound();
  const cur = po.currency as Currency;
  const st = PO_STATUS[po.status];

  return (
    <>
      <PageHeader title={`أمر شراء #${po.number}`} description={`${po.suppliers?.name} · ${formatDate(po.order_date)}`} actions={<Badge tone={st.tone}>{st.label}</Badge>} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4 mb-6">
        <StatCard icon={Truck} label="المورد" value={po.suppliers?.name ?? "—"} href={`/suppliers/${po.suppliers?.id}`} />
        <StatCard icon={Banknote} tone="gold" label="الدفع" value={PO_PAYMENT[po.payment]} note={po.payment === "cash" ? "ينسدد من الصندوق عند الاستلام" : "يبقى دين بذمتنا"} />
        <StatCard icon={Coins} tone="blue" label="العملة" value={cur === "USD" ? "دولار" : "دينار"} note={cur === "USD" ? `بسعر ${Number(po.fx_rate).toLocaleString("en-US")}` : undefined} />
        <StatCard icon={Package} label="المجموع" value={formatMoney(total?.total, cur)} note={cur === "USD" ? formatMoney(total?.total_iqd) : `${total?.units ?? 0} قطعة`} />
      </div>

      <Table>
        <thead>
          <tr>
            <th>المنتج</th>
            <th>الكمية</th>
            <th>كلفة الوحدة</th>
            <th>المجموع</th>
            <th>أرقام تسلسلية</th>
          </tr>
        </thead>
        <tbody>
          {(items ?? []).map((it) => (
            <tr key={it.id}>
              <td className="font-medium">{it.products?.name}</td>
              <td>{it.qty}</td>
              <td className="whitespace-nowrap">{formatMoney(it.unit_cost, cur)}</td>
              <td className="whitespace-nowrap">{formatMoney(it.qty * Number(it.unit_cost), cur)}</td>
              <td dir="ltr" className="text-end text-[13px] text-ink-soft">
                {it.serials.length ? it.serials.join(", ") : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>

      {po.notes && <p className="mt-4 text-[14.5px] text-ink-soft">ملاحظات: {po.notes}</p>}

      <div className="mt-6">
        {po.status === "draft" ? (
          <OrderActions id={po.id} payment={po.payment} />
        ) : po.status === "received" ? (
          <p className="text-[14.5px] text-ink-soft">انستلم بتاريخ {formatDate(po.received_at)}. الأمر المستلم ما يتعدل.</p>
        ) : null}
      </div>
    </>
  );
}
