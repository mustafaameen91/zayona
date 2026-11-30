import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import { Badge, EmptyState, Panel, Table } from "@/components/ui";
import { CATEGORIES, categoryLabel } from "@/lib/catalog";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "المخزون" };

export default async function InventoryPage() {
  const { supabase } = await requireUser();
  const [{ data: products }, { data: stock }] = await Promise.all([
    supabase.from("products").select("id, name, brand, model, category, low_stock_threshold").eq("active", true).order("name"),
    supabase.from("product_stock").select("*"),
  ]);
  const stockOf = new Map((stock ?? []).map((s) => [s.product_id, s]));
  const rows = (products ?? []).map((p) => {
    const s = stockOf.get(p.id);
    const qty = s?.qty ?? 0;
    return { ...p, qty, value: Number(s?.value_iqd ?? 0), low: qty <= p.low_stock_threshold };
  });
  const byCat = CATEGORIES.map((c) => ({ ...c, total: rows.filter((r) => r.category === c.value).reduce((s, r) => s + r.value, 0) }));
  const lowCount = rows.filter((r) => r.low).length;

  return (
    <>
      <PageHeader title="المخزون" description="القيمة محسوبة بكلفة الشراء (FIFO) بالدينار" />
      <div className="grid gap-3 sm:grid-cols-4 mb-6">
        {byCat.map((c) => (
          <Panel key={c.value} className="px-5 py-4">
            <p className="text-[13.5px] text-ink-soft">{c.label}</p>
            <p className="mt-1 text-[18px] font-semibold">{formatMoney(c.total)}</p>
          </Panel>
        ))}
        <Panel className="px-5 py-4">
          <p className="text-[13.5px] text-ink-soft">منتجات منخفضة</p>
          <p className={`mt-1 text-[18px] font-semibold ${lowCount ? "text-due" : ""}`}>{lowCount}</p>
        </Panel>
      </div>
      {!rows.length ? (
        <EmptyState title="المخزن فارغ" body="البضاعة تدخل المخزن من استلام أوامر الشراء." action={{ href: "/purchases/new", label: "أمر شراء جديد" }} />
      ) : (
        <Table>
          <thead>
            <tr>
              <th>المنتج</th>
              <th>التصنيف</th>
              <th>الكمية</th>
              <th>القيمة بالكلفة</th>
              <th>
                <span className="sr-only">الحالة</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link href={`/products/${r.id}`} className="font-medium hover:text-velvet-700 hover:underline underline-offset-4">
                    {r.name}
                  </Link>
                  {(r.brand || r.model) && <div className="text-[13px] text-ink-faint">{[r.brand, r.model].filter(Boolean).join(" · ")}</div>}
                </td>
                <td className="text-ink-soft">{categoryLabel(r.category)}</td>
                <td className={r.low ? "font-semibold text-due" : ""}>{r.qty}</td>
                <td className="whitespace-nowrap">{formatMoney(r.value)}</td>
                <td className="text-end">{r.qty === 0 ? <Badge tone="overdue">نافد</Badge> : r.low ? <Badge tone="due">منخفض</Badge> : null}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  );
}
