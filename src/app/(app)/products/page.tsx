import type { Metadata } from "next";
import { Boxes, Package, PackageX } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import Link from "next/link";
import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import { Badge, EmptyState, Table } from "@/components/ui";
import { CATEGORIES, categoryLabel, type Category } from "@/lib/catalog";
import { formatMoney, formatAmount } from "@/lib/money";

export const metadata: Metadata = { title: "المنتجات" };

export default async function ProductsPage(props: PageProps<"/products">) {
  const sp = await props.searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const cat = typeof sp.cat === "string" ? (sp.cat as Category) : "";
  const { supabase } = await requireUser();

  let query = supabase.from("products").select("*").order("active", { ascending: false }).order("name");
  if (cat) query = query.eq("category", cat);
  if (q) query = query.or(`name.ilike.%${q.replace(/[%,()]/g, "")}%,brand.ilike.%${q.replace(/[%,()]/g, "")}%,model.ilike.%${q.replace(/[%,()]/g, "")}%`);
  const [{ data: products }, { data: stock }] = await Promise.all([query, supabase.from("product_stock").select("product_id, qty")]);
  const qtyOf = new Map((stock ?? []).map((s) => [s.product_id, s.qty ?? 0]));

  return (
    <>
      <PageHeader
        title="المنتجات"
        description="الأجهزة والإكسسوارات وأسعارها النقدية"
        actions={
          <Link href="/products/new" className="btn-primary">
            <Plus size={18} aria-hidden /> منتج جديد
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3 mb-6">
        <StatCard icon={Package} label="المنتجات" value={String(products?.filter((p) => p.active).length ?? 0)} note="فعّالة" />
        <StatCard icon={Boxes} tone="blue" label="قطع بالمخزن" value={formatAmount((products ?? []).reduce((a, p) => a + (qtyOf.get(p.id) ?? 0), 0))} href="/inventory" />
        <StatCard icon={PackageX} tone="red" label="منخفضة" value={String((products ?? []).filter((p) => p.active && (qtyOf.get(p.id) ?? 0) <= p.low_stock_threshold).length)} href="/purchases/new" />
      </div>
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="ابحث بالاسم أو الماركة أو الموديل" className="field max-w-xs" aria-label="بحث" />
        <select name="cat" defaultValue={cat} className="field w-auto" aria-label="التصنيف">
          <option value="">كل التصنيفات</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
        <button className="btn-quiet">عرض</button>
      </form>

      {!products?.length ? (
        q || cat ? (
          <EmptyState title="ماكو نتائج" body="جرّب كلمة بحث ثانية أو شيل فلتر التصنيف." />
        ) : (
          <EmptyState title="ماكو منتجات لحد هسه" body="أضف أول منتج بسعره النقدي، وبعدها استلمه بأمر شراء حتى يدخل المخزن." action={{ href: "/products/new", label: "إضافة منتج" }} />
        )
      ) : (
        <Table>
          <thead>
            <tr>
              <th>المنتج</th>
              <th>التصنيف</th>
              <th>السعر النقدي</th>
              <th>بالمخزن</th>
              <th>
                <span className="sr-only">الحالة</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const qty = qtyOf.get(p.id) ?? 0;
              const low = qty <= p.low_stock_threshold;
              return (
                <tr key={p.id} className={p.active ? "" : "opacity-60"}>
                  <td>
                    <Link href={`/products/${p.id}`} className="font-medium text-ink hover:text-velvet-700 hover:underline underline-offset-4">
                      {p.name}
                    </Link>
                    {(p.brand || p.model) && <div className="text-[13px] text-ink-faint">{[p.brand, p.model].filter(Boolean).join(" · ")}</div>}
                  </td>
                  <td className="text-ink-soft">{categoryLabel(p.category)}</td>
                  <td className="whitespace-nowrap">{formatMoney(p.cash_price)}</td>
                  <td>
                    <span className={low ? "font-semibold text-due" : ""}>{qty}</span>
                  </td>
                  <td className="text-end">
                    {!p.active ? <Badge>موقوف</Badge> : low ? <Badge tone="due">منخفض</Badge> : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </>
  );
}
