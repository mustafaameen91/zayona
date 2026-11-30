import type { Metadata } from "next";
import { HandCoins, Hourglass, Receipt, TriangleAlert } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText, Pencil, Plus, Printer } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import { Badge, EmptyState, Panel, Table } from "@/components/ui";
import { InstallmentChain } from "@/components/InstallmentChain";
import { formatMoney, type Currency, formatAmount } from "@/lib/money";
import { count, formatDate } from "@/lib/dates";
import { SALE_STATUS, PAYMENT_KIND } from "@/lib/sales";

export const metadata: Metadata = { title: "كشف حساب عميل" };

const VIEWS = [
  ["sale", "لكل شراء"],
  ["plan", "حسب الخطة"],
  ["total", "المجموع الكلي"],
] as const;

export default async function CustomerPage(props: PageProps<"/customers/[id]">) {
  const { id } = await props.params;
  const sp = await props.searchParams;
  const view = VIEWS.some(([v]) => v === sp.view) ? (sp.view as (typeof VIEWS)[number][0]) : "sale";
  const { supabase } = await requireUser();

  const [{ data: customer }, { data: sales }, { data: balances }, { data: docs }] = await Promise.all([
    supabase.from("customers").select("*, employees(id, name)").eq("id", id).maybeSingle(),
    supabase.from("sales").select("id, number, kind, sale_date, total, currency, plan_name, months, status, sale_items(products(name))").eq("customer_id", id).order("sale_date", { ascending: false }),
    supabase.from("sale_balances").select("*").eq("customer_id", id),
    supabase.from("customer_documents").select("*").eq("customer_id", id).order("created_at"),
  ]);
  if (!customer) notFound();
  const saleIds = (sales ?? []).map((s) => s.id);
  const [{ data: schedule }, { data: payments }] = await Promise.all([
    saleIds.length ? supabase.from("installment_status").select("sale_id, seq, status, amount, paid_amount, due_date").in("sale_id", saleIds).order("seq") : Promise.resolve({ data: [] as never[] }),
    saleIds.length ? supabase.from("payments").select("id, number, sale_id, kind, amount, currency, amount_iqd, paid_on").in("sale_id", saleIds).order("paid_on", { ascending: false }) : Promise.resolve({ data: [] as never[] }),
  ]);
  const docUrls = docs?.length ? (await supabase.storage.from("customer-docs").createSignedUrls(docs.map((d) => d.path), 3600)).data ?? [] : [];

  const bal = new Map((balances ?? []).map((b) => [b.sale_id, b]));
  const inst = (sales ?? []).filter((s) => s.kind === "installment" && s.status !== "cancelled");
  const sum = (rows: typeof inst, f: (b: NonNullable<ReturnType<typeof bal.get>>) => number) => rows.reduce((a, s) => a + (bal.get(s.id) ? f(bal.get(s.id)!) : 0), 0);
  const totals = {
    total: sum(inst, (b) => Number(b.total)),
    paid: sum(inst, (b) => Number(b.down_paid) + Number(b.installments_paid)),
    remaining: sum(inst, (b) => Number(b.remaining)),
    overdue: sum(inst, (b) => Number(b.overdue_amount)),
  };
  const byPlan = Object.entries(Object.groupBy(inst, (s) => s.plan_name ?? "—")).map(([plan, rows]) => ({
    plan,
    count: rows!.length,
    total: sum(rows!, (b) => Number(b.total)),
    paid: sum(rows!, (b) => Number(b.down_paid) + Number(b.installments_paid)),
    remaining: sum(rows!, (b) => Number(b.remaining)),
    overdue: sum(rows!, (b) => Number(b.overdue_amount)),
  }));
  const productNames = (s: (typeof inst)[number]) => s.sale_items.map((i) => i.products?.name).filter(Boolean).join("، ");

  return (
    <>
      <PageHeader
        title={customer.name}
        description={[customer.phone, customer.address, customer.employees ? `المندوب: ${customer.employees.name}` : "بدون مندوب"].filter(Boolean).join(" · ")}
        actions={
          <>
            {customer.disabled && <Badge tone="overdue">موقوف</Badge>}
            {customer.notifications_muted && <Badge>الإشعارات مطفية</Badge>}
            <Link href={`/customers/${id}/edit`} className="btn-quiet">
              <Pencil size={16} aria-hidden /> تعديل
            </Link>
            <a href={`/print/customer/${id}`} target="_blank" rel="noreferrer" className="btn-quiet">
              <Printer size={16} aria-hidden /> طباعة الكشف
            </a>
            {!customer.disabled && (
              <Link href="/pos" className="btn-primary">
                <Plus size={18} aria-hidden /> بيعة جديدة
              </Link>
            )}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4 mb-6">
        <StatCard icon={Receipt} label="مجموع الأقساط" value={formatAmount(totals.total)} unit="د.ع" note={count(inst.length, "بيعة", "بيعات")} />
        <StatCard icon={HandCoins} tone="gold" label="المسدد" value={formatAmount(totals.paid)} unit="د.ع" note={totals.total ? `${Math.round((totals.paid / totals.total) * 100)}% من المجموع` : undefined} />
        <StatCard icon={Hourglass} tone="blue" label="المتبقي" value={formatAmount(totals.remaining)} unit="د.ع" />
        <StatCard icon={TriangleAlert} tone="red" label="المتأخر" value={formatAmount(totals.overdue)} unit="د.ع" danger={totals.overdue > 0} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] items-start">
        <div className="flex flex-col gap-4">
          <nav aria-label="طريقة عرض الكشف" className="inline-flex self-start rounded-[var(--radius-control)] border border-line bg-panel p-1">
            {VIEWS.map(([v, label]) => (
              <Link key={v} href={`?view=${v}`} aria-current={view === v ? "page" : undefined} className={`h-9 px-4 grid place-items-center rounded-[8px] text-[14.5px] ${view === v ? "bg-velvet-900 text-white" : "text-ink-soft hover:bg-ground"}`}>
                {label}
              </Link>
            ))}
          </nav>

          {!sales?.length ? (
            <EmptyState title="ماكو مشتريات" body="مشتريات العميل وأقساطه تظهر هنا." />
          ) : view === "sale" ? (
            (sales ?? []).map((s) => {
              const b = bal.get(s.id);
              const links = (schedule ?? []).filter((i) => i.sale_id === s.id);
              const st = SALE_STATUS[s.status];
              return (
                <Panel key={s.id} className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <Link href={`/sales/${s.id}`} className="text-[16px] font-semibold hover:underline underline-offset-4">
                        {productNames(s)}
                      </Link>
                      <p className="text-[13.5px] text-ink-soft">
                        #{s.number} · {formatDate(s.sale_date)} · {s.kind === "installment" ? `${s.plan_name} ${count(Number(s.months), "شهر", "أشهر")}` : "نقدي"}
                      </p>
                    </div>
                    <Badge tone={b && Number(b.overdue_amount) > 0 ? "overdue" : st.tone}>{b && Number(b.overdue_amount) > 0 ? "متأخر" : st.label}</Badge>
                  </div>
                  {s.kind === "installment" && b && (
                    <>
                      <dl className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-[14px]">
                        <div><dt className="text-ink-soft">الكلي</dt><dd className="font-medium">{formatMoney(b.total)}</dd></div>
                        <div><dt className="text-ink-soft">المسدد</dt><dd className="font-medium">{formatMoney(Number(b.down_paid) + Number(b.installments_paid))}</dd></div>
                        <div><dt className="text-ink-soft">المتبقي</dt><dd className="font-medium">{formatMoney(b.remaining)}</dd></div>
                        <div><dt className="text-ink-soft">المتأخر</dt><dd className={`font-medium ${Number(b.overdue_amount) ? "text-overdue" : ""}`}>{formatMoney(b.overdue_amount)}</dd></div>
                      </dl>
                      {links.length > 0 && (
                        <div className="mt-4">
                          <InstallmentChain links={links.map((i) => ({ seq: i.seq!, status: i.status as "paid" | "due" | "overdue", paidRatio: Number(i.paid_amount) / Number(i.amount), label: `${formatDate(i.due_date)} · ${formatMoney(i.amount)}` }))} />
                        </div>
                      )}
                    </>
                  )}
                  {s.kind === "cash" && <p className="mt-3 text-[14px]">{formatMoney(s.total, s.currency as Currency)} نقداً</p>}
                </Panel>
              );
            })
          ) : view === "plan" ? (
            <Table>
              <thead>
                <tr>
                  <th>الخطة</th>
                  <th>المشتريات</th>
                  <th>الكلي</th>
                  <th>المسدد</th>
                  <th>المتبقي</th>
                  <th>المتأخر</th>
                </tr>
              </thead>
              <tbody>
                {byPlan.map((p) => (
                  <tr key={p.plan}>
                    <td className="font-medium">{p.plan}</td>
                    <td>{p.count}</td>
                    <td>{formatMoney(p.total)}</td>
                    <td>{formatMoney(p.paid)}</td>
                    <td>{formatMoney(p.remaining)}</td>
                    <td className={p.overdue ? "font-semibold text-overdue" : ""}>{formatMoney(p.overdue)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <Table>
              <thead>
                <tr>
                  <th>رقم الوصل</th>
                  <th>التاريخ</th>
                  <th>البيعة</th>
                  <th>النوع</th>
                  <th>المبلغ</th>
                </tr>
              </thead>
              <tbody>
                {(payments ?? []).map((p) => (
                  <tr key={p.id}>
                    <td className="text-ink-soft">#{p.number}</td>
                    <td>{formatDate(p.paid_on)}</td>
                    <td>
                      <Link href={`/sales/${p.sale_id}`} className="hover:underline underline-offset-4">
                        #{sales.find((s) => s.id === p.sale_id)?.number}
                      </Link>
                    </td>
                    <td>{PAYMENT_KIND[p.kind]}</td>
                    <td className="whitespace-nowrap">{formatMoney(p.amount, p.currency as Currency)}</td>
                  </tr>
                ))}
                <tr className="font-semibold">
                  <td colSpan={4}>مجموع المسدد بكل المشتريات</td>
                  <td>{formatMoney((payments ?? []).reduce((a, p) => a + Number(p.amount_iqd), 0))}</td>
                </tr>
              </tbody>
            </Table>
          )}
        </div>

        <Panel className="p-5">
          <h2 className="text-[15px] font-semibold mb-3">المستمسكات</h2>
          {!docs?.length ? (
            <p className="text-[14px] text-ink-soft">ماكو مستمسكات. أضفها من «تعديل».</p>
          ) : (
            <ul className="grid grid-cols-2 gap-2">
              {docs.map((d, i) => {
                const url = docUrls[i]?.signedUrl ?? undefined;
                const isPdf = d.path.toLowerCase().endsWith(".pdf");
                return (
                  <li key={d.id}>
                    <a href={url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-[var(--radius-control)] border border-line hover:border-velvet-200">
                      {isPdf || !url ? (
                        <span className="grid h-24 place-items-center bg-ground text-ink-soft">
                          <FileText size={24} aria-hidden />
                        </span>
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={url} alt={d.label ?? "مستمسك"} className="h-24 w-full object-cover" />
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
          {customer.notes && <p className="mt-4 text-[14px] text-ink-soft">{customer.notes}</p>}
        </Panel>
      </div>
    </>
  );
}
