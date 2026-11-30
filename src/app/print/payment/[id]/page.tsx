import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Facts, PrintShell } from "@/components/print/PrintShell";
import { formatMoney, type Currency } from "@/lib/money";
import { formatDate } from "@/lib/dates";
import { PAYMENT_KIND } from "@/lib/sales";

export const metadata = { title: "وصل قبض" };

export default async function PaymentReceipt(props: PageProps<"/print/payment/[id]">) {
  const { id } = await props.params;
  const { supabase } = await requireUser();
  const { data: p } = await supabase.from("payments").select("*, customers(name, phone), employees(name), sales(number, plan_name, kind)").eq("id", id).maybeSingle();
  if (!p) notFound();
  const { data: bal } = await supabase.from("sale_balances").select("remaining").eq("sale_id", p.sale_id).maybeSingle();
  return (
    <PrintShell title="وصل قبض" number={p.number} date={formatDate(p.paid_on)} size="A5" signatures={["المستلم", "الدافع"]}>
      <p className="mb-4 text-[15px]">
        استلمنا من <strong>{p.customers?.name ?? "زبون نقدي"}</strong> مبلغاً قدره <strong className="text-[17px]">{formatMoney(p.amount, p.currency as Currency)}</strong>
      </p>
      <Facts
        rows={[
          ["عن", `${PAYMENT_KIND[p.kind]} · بيعة #${p.sales?.number}`],
          ["الخطة", p.sales?.plan_name ?? "نقدي"],
          ...(p.currency === "USD" ? ([["سعر الصرف", `${Number(p.fx_rate).toLocaleString("en-US")} (${formatMoney(p.amount_iqd)})`]] as [string, string][]) : []),
          ["المستلم", p.employees?.name ?? "بالمحل"],
          ...(p.sales?.kind === "installment" ? ([["الباقي على البيعة حالياً", formatMoney(bal?.remaining)]] as [string, string][]) : []),
        ]}
      />
      {p.notes && <p className="mt-3 text-ink-soft">ملاحظات: {p.notes}</p>}
    </PrintShell>
  );
}
