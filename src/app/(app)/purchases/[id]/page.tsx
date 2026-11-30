import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import { Badge, Panel, Table } from "@/components/ui";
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

      <div className="grid gap-3 sm:grid-cols-4 mb-6">
        {[
          ["المورد", <Link key="s" href={`/suppliers/${po.suppliers?.id}`} className="hover:underline underline-offset-4">{po.suppliers?.name}</Link>],
          ["الدفع", PO_PAYMENT[po.payment]],
          ["العملة", cur === "USD" ? `دولار · بسعر ${Number(po.fx_rate).toLocaleString("en-US")}` : "دينار"],
          ["المجموع", <span key="t">{formatMoney(total?.total, cur)}{cur === "USD" && <span className="block text-[13px] font-normal text-ink-soft">{formatMoney(total?.total_iqd)}</span>}</span>],
        ].map(([label, value], i) => (
          <Panel key={i} className="px-5 py-4">
            <p className="text-[13.5px] text-ink-soft">{label}</p>
            <p className="mt-1 text-[16px] font-semibold">{value}</p>
          </Panel>
        ))}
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
