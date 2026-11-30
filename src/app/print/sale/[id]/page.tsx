import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Facts, PrintShell, printTable } from "@/components/print/PrintShell";
import { formatMoney, type Currency } from "@/lib/money";
import { count, formatDate } from "@/lib/dates";
import { frequencyLabel } from "@/lib/plans";

export const metadata = { title: "عقد بيع" };

export default async function SaleDoc(props: PageProps<"/print/sale/[id]">) {
  const { id } = await props.params;
  const { supabase } = await requireUser();
  const [{ data: s }, { data: items }, { data: schedule }] = await Promise.all([
    supabase.from("sales").select("*, customers(name, phone, phone2, address), employees(name)").eq("id", id).maybeSingle(),
    supabase.from("sale_items").select("*, products(name, model), stock_units(serial)").eq("sale_id", id),
    supabase.from("installments").select("seq, due_date, amount").eq("sale_id", id).order("seq"),
  ]);
  if (!s) notFound();
  const cur = s.currency as Currency;
  const inst = s.kind === "installment";
  return (
    <PrintShell title={inst ? "عقد بيع بالأقساط" : "فاتورة بيع نقدي"} number={s.number} date={formatDate(s.sale_date)} signatures={inst ? ["المشتري", "البائع"] : ["البائع"]}>
      {s.customers && (
        <div className="mb-5">
          <Facts
            rows={[
              ["المشتري", s.customers.name],
              ["الهاتف", <span key="p" dir="ltr">{[s.customers.phone, s.customers.phone2].filter(Boolean).join(" / ") || "—"}</span>],
              ["العنوان", s.customers.address ?? "—"],
              ["المندوب", s.employees?.name ?? "—"],
            ]}
          />
        </div>
      )}
      <table className={printTable}>
        <thead>
          <tr>
            <th>المادة</th>
            <th>الكمية</th>
            <th>السعر</th>
            <th>المجموع</th>
          </tr>
        </thead>
        <tbody>
          {(items ?? []).map((i) => (
            <tr key={i.id}>
              <td>
                {i.products?.name}
                {i.stock_units?.serial && <span dir="ltr" className="block text-[11px] text-ink-soft text-end">IMEI {i.stock_units.serial}</span>}
              </td>
              <td>{i.qty}</td>
              <td>{formatMoney(i.unit_price, cur)}</td>
              <td>{formatMoney(i.line_total, cur)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-4 ms-auto w-full max-w-[80mm]">
        <Facts
          cols={1}
          rows={[
            ...(Number(s.discount_amount) ? ([["الخصم", formatMoney(s.discount_amount, cur)]] as [string, string][]) : []),
            ["المبلغ الكلي", formatMoney(s.total, cur)],
            ...(inst ? ([["المقدمة", Number(s.down_payment) ? formatMoney(s.down_payment) : "بدون مقدمة"], ["المتبقي بالأقساط", formatMoney(Number(s.total) - Number(s.down_payment))]] as [string, string][]) : []),
          ]}
        />
      </div>
      {inst && schedule && (
        <section className="mt-6">
          <p className="mb-2 font-semibold">
            جدول الأقساط: {s.plan_name}، {count(Number(s.installment_count), "قسط", "أقساط")} {frequencyLabel(s.frequency!)}
          </p>
          <table className={printTable}>
            <thead>
              <tr>
                <th>#</th>
                <th>تاريخ الاستحقاق</th>
                <th>المبلغ</th>
                <th>#</th>
                <th>تاريخ الاستحقاق</th>
                <th>المبلغ</th>
              </tr>
            </thead>
            <tbody>
              {/* two installments per row keeps a 120-day daily plan on few pages */}
              {Array.from({ length: Math.ceil(schedule.length / 2) }, (_, r) => [schedule[r * 2], schedule[r * 2 + 1]]).map(([a, b]) => (
                <tr key={a.seq}>
                  <td>{a.seq}</td>
                  <td>{formatDate(a.due_date)}</td>
                  <td>{formatMoney(a.amount)}</td>
                  <td>{b?.seq ?? ""}</td>
                  <td>{b ? formatDate(b.due_date) : ""}</td>
                  <td>{b ? formatMoney(b.amount) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 text-[12px] leading-relaxed text-ink-soft">
            يتعهد المشتري بتسديد الأقساط بمواعيدها المذكورة أعلاه، والمادة المباعة جديدة واستلمها المشتري بحالة سليمة.
          </p>
        </section>
      )}
    </PrintShell>
  );
}
