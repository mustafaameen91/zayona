import type { Metadata } from "next";
import { HandCoins, Hourglass, Receipt, TrendingUp } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Printer } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/shell/PageHeader";
import { Badge, Panel, Table } from "@/components/ui";
import { InstallmentChain } from "@/components/InstallmentChain";
import { formatAmount, formatMoney, type Currency } from "@/lib/money";
import { count, formatDate, todayBaghdad } from "@/lib/dates";
import { frequencyLabel } from "@/lib/plans";
import { PAYMENT_KIND, SALE_STATUS } from "@/lib/sales";
import { PaymentForm } from "./PaymentForm";

export const metadata: Metadata = { title: "بيعة" };

export default async function SalePage(props: PageProps<"/sales/[id]">) {
  const { id } = await props.params;
  const { supabase } = await requireUser();
  const [{ data: sale }, { data: items }, { data: schedule }, { data: payments }, { data: balance }, { data: employees }, settings] = await Promise.all([
    supabase.from("sales").select("*, customers(id, name, phone), employees(name)").eq("id", id).maybeSingle(),
    supabase.from("sale_items").select("*, products(name), stock_units(serial)").eq("sale_id", id),
    supabase.from("installment_status").select("*").eq("sale_id", id).order("seq"),
    supabase.from("payments").select("*, employees(name)").eq("sale_id", id).order("created_at"),
    supabase.from("sale_balances").select("*").eq("sale_id", id).maybeSingle(),
    supabase.from("employees").select("id, name").eq("active", true).order("name"),
    getSettings(supabase),
  ]);
  if (!sale) notFound();
  const cur = sale.currency as Currency;
  const st = SALE_STATUS[sale.status];
  const isInst = sale.kind === "installment";
  const remaining = Number(balance?.remaining ?? 0);
  const next = (schedule ?? []).find((i) => i.status !== "paid");
  const nextAmount = next ? Number(next.amount) - Number(next.paid_amount) : 0;
  const overdue = (schedule ?? []).filter((i) => i.status === "overdue");

  return (
    <>
      <PageHeader
        title={`${isInst ? "بيعة أقساط" : "بيعة نقدية"} #${sale.number}`}
        description={[sale.customers?.name ?? "زبون نقدي", formatDate(sale.sale_date), sale.employees?.name && `المندوب: ${sale.employees.name}`].filter(Boolean).join(" · ")}
        actions={
          <>
            <Badge tone={st.tone}>{st.label}</Badge>
            <a href={`/print/sale/${id}`} target="_blank" rel="noreferrer" className="btn-quiet">
              <Printer size={16} aria-hidden /> {isInst ? "طباعة العقد" : "طباعة الفاتورة"}
            </a>
          </>
        }
      />

      {isInst && overdue.length > 0 && (
        <p role="alert" className="mb-5 rounded-[var(--radius-control)] bg-overdue-soft px-4 py-3 text-[14.5px] text-overdue">
          متأخر {count(overdue.length, "قسط", "أقساط")} بمبلغ {formatMoney(balance?.overdue_amount)}. أقدم قسط متأخر من {formatDate(overdue[0].due_date)}.
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] items-start">
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            <StatCard icon={Receipt} label="المبلغ الكلي" value={formatAmount(sale.total)} unit={cur === "USD" ? "$" : "د.ع"} note={Number(sale.discount_amount) ? `بعد خصم ${formatMoney(sale.discount_amount, cur)}` : undefined} />
            <StatCard icon={HandCoins} tone="gold" label={isInst ? "المسدد (مع المقدمة)" : "المدفوع"} value={formatAmount(Number(sale.total) - remaining)} unit={cur === "USD" ? "$" : "د.ع"} />
            {isInst ? (
              <StatCard icon={Hourglass} tone={overdue.length ? "red" : "blue"} label="المتبقي" value={formatAmount(remaining)} unit="د.ع" danger={overdue.length > 0} note={next ? `القسط الجاي ${formatDate(next.due_date)}` : "مسددة"} />
            ) : (
              <StatCard icon={TrendingUp} tone="blue" label="الربح" value={formatAmount(Number(sale.total_iqd) - Number(sale.cost_iqd))} unit="د.ع" note="البيع ناقص كلفة FIFO" />
            )}
          </div>

          {isInst && schedule && schedule.length > 0 && (
            <Panel className="p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
                <h2 className="text-[16px] font-semibold">
                  {sale.plan_name} · {count(Number(sale.months), "شهر", "أشهر")}
                </h2>
                <p className="text-[13.5px] text-ink-soft">
                  {count(Number(sale.installment_count), "قسط", "أقساط")} {frequencyLabel(sale.frequency!)}
                </p>
              </div>
              <InstallmentChain
                links={schedule.map((i) => ({
                  seq: i.seq!,
                  status: i.status as "paid" | "due" | "overdue",
                  paidRatio: Number(i.paid_amount) / Number(i.amount),
                  label: `${i.seq}. ${formatDate(i.due_date)} · ${formatMoney(i.amount)}`,
                }))}
                caption={`${schedule.filter((i) => i.status === "paid").length} مسدد من ${schedule.length}${next ? ` · القسط الجاي ${formatDate(next.due_date)}` : ""}`}
              />
              <details className="mt-4 group">
                <summary className="cursor-pointer text-[14px] text-velvet-700 hover:underline underline-offset-4">عرض جدول الأقساط</summary>
                <div className="mt-3">
                  <Table>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>تاريخ الاستحقاق</th>
                        <th>القسط</th>
                        <th>المسدد</th>
                        <th>الحالة</th>
                      </tr>
                    </thead>
                    <tbody>
                      {schedule.map((i) => (
                        <tr key={i.id}>
                          <td className="text-ink-soft">{i.seq}</td>
                          <td>{formatDate(i.due_date)}</td>
                          <td>{formatMoney(i.amount)}</td>
                          <td>{Number(i.paid_amount) ? formatMoney(i.paid_amount) : "—"}</td>
                          <td>{i.status === "paid" ? <Badge tone="paid">مسدد</Badge> : i.status === "overdue" ? <Badge tone="overdue">متأخر {i.days_late} يوم</Badge> : <Badge>مستحق</Badge>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              </details>
            </Panel>
          )}

          <section>
            <h2 className="text-[16px] font-semibold mb-3">الأصناف</h2>
            <Table>
              <thead>
                <tr>
                  <th>المنتج</th>
                  <th>الكمية</th>
                  <th>السعر النقدي</th>
                  {isInst && <th>التحميل</th>}
                  <th>السعر</th>
                </tr>
              </thead>
              <tbody>
                {(items ?? []).map((it) => (
                  <tr key={it.id}>
                    <td>
                      <span className="font-medium">{it.products?.name}</span>
                      {it.stock_units?.serial && (
                        <span dir="ltr" className="block text-[12.5px] text-ink-faint text-end">
                          IMEI {it.stock_units.serial}
                        </span>
                      )}
                    </td>
                    <td>{it.qty}</td>
                    <td>{formatMoney(it.unit_cash_price)}</td>
                    {isInst && <td>{it.markup_type === "percent" ? `${Number(it.markup_value)}%` : formatMoney(it.markup_value)}</td>}
                    <td>{formatMoney(it.line_total, cur)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
            {Number(sale.discount_amount) > 0 && <p className="mt-2 text-[14px] text-ink-soft">خصم: {formatMoney(sale.discount_amount, cur)}{sale.discount_type === "percent" ? ` (${Number(sale.discount_value)}%)` : ""}</p>}
            {sale.notes && <p className="mt-2 text-[14px] text-ink-soft">ملاحظات: {sale.notes}</p>}
          </section>

          <section>
            <h2 className="text-[16px] font-semibold mb-3">الدفعات</h2>
            {!payments?.length ? (
              <p className="text-[14.5px] text-ink-soft">ماكو دفعات لحد هسه.</p>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <th>رقم الوصل</th>
                    <th>التاريخ</th>
                    <th>النوع</th>
                    <th>المبلغ</th>
                    <th>المستلم</th>
                    <th>
                      <span className="sr-only">طباعة</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="text-ink-soft">#{p.number}</td>
                      <td>{formatDate(p.paid_on)}</td>
                      <td>{PAYMENT_KIND[p.kind]}</td>
                      <td className="whitespace-nowrap">
                        {formatMoney(p.amount, p.currency as Currency)}
                        {p.currency === "USD" && <span className="block text-[12.5px] text-ink-faint">{formatMoney(p.amount_iqd)} بسعر {Number(p.fx_rate).toLocaleString("en-US")}</span>}
                      </td>
                      <td className="text-ink-soft">{p.employees?.name ?? "بالمحل"}</td>
                      <td className="text-end">
                        <a href={`/print/payment/${p.id}`} target="_blank" rel="noreferrer" aria-label={`طباعة وصل ${p.number}`} className="inline-grid place-items-center h-8 w-8 rounded-[8px] text-ink-soft hover:bg-ground hover:text-ink">
                          <Printer size={16} aria-hidden />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </section>
        </div>

        <div className="flex flex-col gap-4">
          {sale.customers && (
            <Panel className="p-5">
              <p className="text-[13.5px] text-ink-soft">العميل</p>
              <Link href={`/customers/${sale.customers.id}`} className="mt-1 block text-[16px] font-semibold hover:underline underline-offset-4">
                {sale.customers.name}
              </Link>
              {sale.customers.phone && (
                <a href={`tel:${sale.customers.phone}`} dir="ltr" className="mt-1 block text-end text-[14px] text-velvet-700">
                  {sale.customers.phone}
                </a>
              )}
            </Panel>
          )}
          {isInst && sale.status === "active" && remaining > 0 && (
            <PaymentForm saleId={id} remaining={remaining} nextAmount={nextAmount} employees={employees ?? []} defaultRate={Number(settings.default_usd_rate)} today={todayBaghdad()} />
          )}
        </div>
      </div>
    </>
  );
}
