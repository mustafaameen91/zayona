import type { Metadata } from "next";
import { ClipboardList, HandCoins, Scale } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, Printer } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/shell/PageHeader";
import {EmptyState, Table } from "@/components/ui";
import { formatMoney, type Currency, formatAmount } from "@/lib/money";
import { PaymentForm } from "./PaymentForm";
import { formatDate, todayBaghdad } from "@/lib/dates";

export const metadata: Metadata = { title: "كشف حساب مورد" };

export default async function SupplierPage(props: PageProps<"/suppliers/[id]">) {
  const { id } = await props.params;
  const { supabase } = await requireUser();
  const [{ data: supplier }, { data: ledger }, settings] = await Promise.all([
    supabase.from("suppliers").select("*").eq("id", id).maybeSingle(),
    supabase.from("supplier_ledger").select("*").eq("supplier_id", id).order("entry_date").order("kind", { ascending: false }),
    getSettings(supabase),
  ]);
  if (!supplier) notFound();

  const rows = (ledger ?? []).reduce<((typeof ledger & object)[number] & { running: number })[]>((acc, l) => {
    const prev = acc.at(-1)?.running ?? 0;
    acc.push({ ...l, running: prev + Number(l.debit_iqd ?? 0) - Number(l.credit_iqd ?? 0) });
    return acc;
  }, []);
  const purchases = rows.reduce((s, r) => s + Number(r.debit_iqd ?? 0), 0);
  const paid = rows.reduce((s, r) => s + Number(r.credit_iqd ?? 0), 0);

  return (
    <>
      <PageHeader
        title={supplier.name}
        description={[supplier.phone, supplier.address].filter(Boolean).join(" · ") || "كشف حساب المورد"}
        actions={
          <>
            <Link href={`/suppliers/${id}/edit`} className="btn-quiet">
              <Pencil size={16} aria-hidden /> تعديل
            </Link>
            <a href={`/print/supplier/${id}`} target="_blank" rel="noreferrer" className="btn-quiet">
              <Printer size={16} aria-hidden /> طباعة الكشف
            </a>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3 mb-6">
        <StatCard icon={ClipboardList} label="مجموع المشتريات" value={formatAmount(purchases)} unit="د.ع" />
        <StatCard icon={HandCoins} tone="gold" label="مجموع التسديدات" value={formatAmount(paid)} unit="د.ع" />
        <StatCard icon={Scale} tone="red" label="المتبقي بذمتنا" value={formatAmount(purchases - paid)} unit="د.ع" danger={purchases - paid > 0} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] items-start">
        {!rows.length ? (
          <EmptyState title="ماكو حركات" body="أوامر الشراء المستلمة والتسديدات تظهر هنا." />
        ) : (
          <Table>
            <thead>
              <tr>
                <th>التاريخ</th>
                <th>البيان</th>
                <th>المبلغ الأصلي</th>
                <th>عليه (د.ع)</th>
                <th>له (د.ع)</th>
                <th>الرصيد</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.kind}-${r.ref_id}`}>
                  <td dir="ltr" className="text-end whitespace-nowrap text-ink-soft">
                    {formatDate(r.entry_date)}
                  </td>
                  <td>
                    {r.kind === "purchase" ? (
                      <Link href={`/purchases/${r.ref_id}`} className="hover:underline underline-offset-4">
                        أمر شراء رقم {r.ref_number}
                      </Link>
                    ) : (
                      "تسديد"
                    )}
                  </td>
                  <td className="whitespace-nowrap text-ink-soft">
                    {formatMoney(r.amount, r.currency as Currency)}
                    {r.currency === "USD" && <span className="block text-[12.5px] text-ink-faint">بسعر {Number(r.fx_rate).toLocaleString("en-US")}</span>}
                  </td>
                  <td className="whitespace-nowrap">{Number(r.debit_iqd) ? formatMoney(r.debit_iqd) : ""}</td>
                  <td className="whitespace-nowrap">{Number(r.credit_iqd) ? formatMoney(r.credit_iqd) : ""}</td>
                  <td className="whitespace-nowrap font-medium">{formatMoney(r.running)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <PaymentForm supplierId={id} defaultRate={Number(settings.default_usd_rate)} today={todayBaghdad()} />
      </div>
    </>
  );
}
