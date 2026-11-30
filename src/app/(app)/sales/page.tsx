import type { Metadata } from "next";
import { Banknote, CalendarClock, Receipt } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import Link from "next/link";
import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import { Badge, EmptyState, Table } from "@/components/ui";
import { formatMoney, type Currency, formatAmount } from "@/lib/money";
import { formatDate, todayBaghdad } from "@/lib/dates";
import { SALE_STATUS } from "@/lib/sales";

export const metadata: Metadata = { title: "المبيعات" };

export default async function SalesPage(props: PageProps<"/sales">) {
  const sp = await props.searchParams;
  const month = typeof sp.month === "string" && /^\d{4}-\d{2}$/.test(sp.month) ? sp.month : todayBaghdad().slice(0, 7);
  const kind = sp.kind === "cash" || sp.kind === "installment" ? sp.kind : "";
  const { supabase } = await requireUser();
  const [y, m] = month.split("-").map(Number);
  const end = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);

  let q = supabase
    .from("sales")
    .select("id, number, kind, sale_date, total, total_iqd, currency, plan_name, status, customers(name), employees(name), sale_items(qty, products(name))")
    .gte("sale_date", `${month}-01`)
    .lt("sale_date", end)
    .order("number", { ascending: false });
  if (kind) q = q.eq("kind", kind);
  const { data: sales } = await q;
  const total = (sales ?? []).reduce((a, s) => a + Number(s.total_iqd), 0);

  return (
    <>
      <PageHeader
        title="المبيعات"
        description={`${sales?.length ?? 0} بيعة بمجموع ${formatMoney(total)}`}
        actions={
          <Link href="/pos" className="btn-primary">
            <Plus size={18} aria-hidden /> بيعة جديدة
          </Link>
        }
      />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3 mb-6">
        <StatCard icon={Receipt} label="مبيعات الشهر" value={formatAmount(total)} unit="د.ع" note={`${sales?.length ?? 0} بيعة`} />
        <StatCard icon={CalendarClock} tone="blue" label="بالأقساط" value={formatAmount((sales ?? []).filter((x) => x.kind === "installment").reduce((a, x) => a + Number(x.total_iqd), 0))} unit="د.ع" />
        <StatCard icon={Banknote} tone="gold" label="نقدي" value={formatAmount((sales ?? []).filter((x) => x.kind === "cash").reduce((a, x) => a + Number(x.total_iqd), 0))} unit="د.ع" />
      </div>
      <form className="mb-4 flex flex-wrap gap-2">
        <input type="month" name="month" defaultValue={month} dir="ltr" className="field w-auto" aria-label="الشهر" />
        <select name="kind" defaultValue={kind} className="field w-auto" aria-label="نوع البيع">
          <option value="">نقدي وأقساط</option>
          <option value="installment">أقساط</option>
          <option value="cash">نقدي</option>
        </select>
        <button className="btn-quiet">عرض</button>
      </form>
      {!sales?.length ? (
        <EmptyState title="ماكو مبيعات بهذا الشهر" body="المبيعات تنسجل من نقطة البيع." action={{ href: "/pos", label: "نقطة البيع" }} />
      ) : (
        <Table>
          <thead>
            <tr>
              <th>الرقم</th>
              <th>التاريخ</th>
              <th>العميل</th>
              <th>الأصناف</th>
              <th>النوع</th>
              <th>المبلغ</th>
              <th>الحالة</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((s) => (
              <tr key={s.id}>
                <td>
                  <Link href={`/sales/${s.id}`} className="font-medium hover:text-velvet-700 hover:underline underline-offset-4">
                    #{s.number}
                  </Link>
                </td>
                <td className="whitespace-nowrap text-ink-soft">{formatDate(s.sale_date)}</td>
                <td>{s.customers?.name ?? <span className="text-ink-faint">زبون نقدي</span>}</td>
                <td className="text-ink-soft">{s.sale_items.map((i) => `${i.products?.name}${i.qty > 1 ? ` ×${i.qty}` : ""}`).join("، ")}</td>
                <td>{s.kind === "installment" ? s.plan_name : "نقدي"}</td>
                <td className="whitespace-nowrap">{formatMoney(s.total, s.currency as Currency)}</td>
                <td>
                  <Badge tone={SALE_STATUS[s.status].tone}>{SALE_STATUS[s.status].label}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  );
}
