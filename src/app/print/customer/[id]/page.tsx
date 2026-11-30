import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Facts, PrintShell, printTable } from "@/components/print/PrintShell";
import { formatMoney, type Currency } from "@/lib/money";
import { formatDate, todayBaghdad } from "@/lib/dates";
import { PAYMENT_KIND } from "@/lib/sales";

export const metadata = { title: "كشف حساب عميل" };

export default async function CustomerStatement(props: PageProps<"/print/customer/[id]">) {
  const { id } = await props.params;
  const { supabase } = await requireUser();
  const [{ data: c }, { data: sales }, { data: balances }, { data: payments }] = await Promise.all([
    supabase.from("customers").select("*, employees(name)").eq("id", id).maybeSingle(),
    supabase.from("sales").select("id, number, sale_date, kind, plan_name, total, currency, sale_items(products(name))").eq("customer_id", id).neq("status", "cancelled").order("sale_date"),
    supabase.from("sale_balances").select("*").eq("customer_id", id),
    supabase.from("payments").select("number, sale_id, kind, amount, currency, paid_on").eq("customer_id", id).order("paid_on"),
  ]);
  if (!c) notFound();
  const bal = new Map((balances ?? []).map((b) => [b.sale_id, b]));
  const num = new Map((sales ?? []).map((s) => [s.id, s.number]));
  const sum = (f: (b: NonNullable<ReturnType<typeof bal.get>>) => number) => (sales ?? []).filter((s) => s.kind === "installment").reduce((a, s) => a + (bal.get(s.id) ? f(bal.get(s.id)!) : 0), 0);

  return (
    <PrintShell title="كشف حساب عميل" date={formatDate(todayBaghdad())} signatures={["المحاسب"]}>
      <div className="mb-5">
        <Facts
          rows={[
            ["العميل", c.name],
            ["الهاتف", <span key="p" dir="ltr">{c.phone ?? "—"}</span>],
            ["المندوب", c.employees?.name ?? "—"],
            ["العنوان", c.address ?? "—"],
          ]}
        />
      </div>
      <p className="mb-2 font-semibold">المشتريات</p>
      <table className={printTable}>
        <thead>
          <tr>
            <th>البيعة</th>
            <th>التاريخ</th>
            <th>المادة</th>
            <th>الخطة</th>
            <th>الكلي</th>
            <th>المسدد</th>
            <th>الباقي</th>
            <th>المتأخر</th>
          </tr>
        </thead>
        <tbody>
          {(sales ?? []).map((s) => {
            const b = bal.get(s.id);
            return (
              <tr key={s.id}>
                <td>#{s.number}</td>
                <td>{formatDate(s.sale_date)}</td>
                <td>{s.sale_items.map((i) => i.products?.name).join("، ")}</td>
                <td>{s.kind === "installment" ? s.plan_name : "نقدي"}</td>
                <td>{formatMoney(s.total, s.currency as Currency)}</td>
                <td>{b ? formatMoney(Number(b.down_paid) + Number(b.installments_paid)) : ""}</td>
                <td>{b && s.kind === "installment" ? formatMoney(b.remaining) : "—"}</td>
                <td>{b && Number(b.overdue_amount) ? formatMoney(b.overdue_amount) : "—"}</td>
              </tr>
            );
          })}
          <tr className="font-semibold">
            <td colSpan={4}>مجموع الأقساط</td>
            <td>{formatMoney(sum((b) => Number(b.total)))}</td>
            <td>{formatMoney(sum((b) => Number(b.down_paid) + Number(b.installments_paid)))}</td>
            <td>{formatMoney(sum((b) => Number(b.remaining)))}</td>
            <td>{formatMoney(sum((b) => Number(b.overdue_amount)))}</td>
          </tr>
        </tbody>
      </table>
      {!!payments?.length && (
        <>
          <p className="mt-6 mb-2 font-semibold">الدفعات</p>
          <table className={printTable}>
            <thead>
              <tr>
                <th>الوصل</th>
                <th>التاريخ</th>
                <th>البيعة</th>
                <th>النوع</th>
                <th>المبلغ</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.number}>
                  <td>#{p.number}</td>
                  <td>{formatDate(p.paid_on)}</td>
                  <td>#{num.get(p.sale_id)}</td>
                  <td>{PAYMENT_KIND[p.kind]}</td>
                  <td>{formatMoney(p.amount, p.currency as Currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </PrintShell>
  );
}
