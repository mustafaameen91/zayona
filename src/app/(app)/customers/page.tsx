import type { Metadata } from "next";
import { Hourglass, TriangleAlert, Users } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import Link from "next/link";
import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import { Badge, EmptyState, Table } from "@/components/ui";
import { formatMoney, formatAmount } from "@/lib/money";

export const metadata: Metadata = { title: "العملاء" };

export default async function CustomersPage(props: PageProps<"/customers">) {
  const sp = await props.searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().replace(/[%,()]/g, "") : "";
  const rep = typeof sp.rep === "string" ? sp.rep : "";
  const show = sp.show === "disabled" ? "disabled" : "active";
  const { supabase } = await requireUser();

  let query = supabase.from("customers").select("id, name, phone, disabled, notifications_muted, employees(name)").eq("disabled", show === "disabled").order("name").limit(300);
  if (q) query = query.or(`name.ilike.%${q}%,phone.ilike.%${q}%,phone2.ilike.%${q}%`);
  if (rep === "none") query = query.is("rep_id", null);
  else if (rep) query = query.eq("rep_id", rep);

  const [{ data: customers }, { data: reps }, { data: balances }] = await Promise.all([
    query,
    supabase.from("employees").select("id, name").eq("is_rep", true).order("name"),
    supabase.from("sale_balances").select("customer_id, remaining, overdue_amount").eq("kind", "installment").neq("status", "cancelled"),
  ]);
  const owed = new Map<string, { remaining: number; overdue: number }>();
  for (const b of balances ?? []) {
    if (!b.customer_id) continue;
    const cur = owed.get(b.customer_id) ?? { remaining: 0, overdue: 0 };
    owed.set(b.customer_id, { remaining: cur.remaining + Number(b.remaining), overdue: cur.overdue + Number(b.overdue_amount) });
  }

  return (
    <>
      <PageHeader
        title="العملاء"
        description="المتبقي هو مجموع أقساط العميل غير المسددة"
        actions={
          <Link href="/customers/new" className="btn-primary">
            <Plus size={18} aria-hidden /> عميل جديد
          </Link>
        }
      />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3 mb-6">
        <StatCard icon={Users} label={show === "disabled" ? "عملاء موقوفين" : "عملاء فعّالين"} value={String(customers?.length ?? 0)} />
        <StatCard icon={Hourglass} tone="blue" label="الباقي بذمة العملاء" value={formatAmount([...owed.values()].reduce((a, o) => a + o.remaining, 0))} unit="د.ع" />
        <StatCard icon={TriangleAlert} tone="red" label="المتأخر" value={formatAmount([...owed.values()].reduce((a, o) => a + o.overdue, 0))} unit="د.ع" href="/collections?tab=overdue" danger={[...owed.values()].some((o) => o.overdue > 0)} />
      </div>
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="ابحث بالاسم أو الهاتف" className="field max-w-xs" aria-label="بحث" />
        <select name="rep" defaultValue={rep} className="field w-auto" aria-label="المندوب">
          <option value="">كل المندوبين</option>
          <option value="none">بدون مندوب</option>
          {(reps ?? []).map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <select name="show" defaultValue={show} className="field w-auto" aria-label="الحالة">
          <option value="active">الفعّالين</option>
          <option value="disabled">الموقوفين</option>
        </select>
        <button className="btn-quiet">عرض</button>
      </form>
      {!customers?.length ? (
        q || rep || show === "disabled" ? (
          <EmptyState title="ماكو نتائج" body="غيّر البحث أو الفلتر." />
        ) : (
          <EmptyState title="ماكو عملاء لحد هسه" body="أضف العميل مع مستمسكاته، وبعدها تقدر تبيعه بالأقساط من نقطة البيع." action={{ href: "/customers/new", label: "إضافة عميل" }} />
        )
      ) : (
        <Table>
          <thead>
            <tr>
              <th>العميل</th>
              <th>الهاتف</th>
              <th>المندوب</th>
              <th>المتبقي</th>
              <th>المتأخر</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => {
              const o = owed.get(c.id);
              return (
                <tr key={c.id}>
                  <td>
                    <Link href={`/customers/${c.id}`} className="font-medium hover:text-velvet-700 hover:underline underline-offset-4">
                      {c.name}
                    </Link>
                    {c.disabled && (
                      <span className="ms-2">
                        <Badge tone="overdue">موقوف</Badge>
                      </span>
                    )}
                  </td>
                  <td dir="ltr" className="text-end text-ink-soft">
                    {c.phone ?? "—"}
                  </td>
                  <td className="text-ink-soft">{c.employees?.name ?? "—"}</td>
                  <td className="whitespace-nowrap">{o?.remaining ? formatMoney(o.remaining) : "—"}</td>
                  <td className="whitespace-nowrap">{o?.overdue ? <span className="font-semibold text-overdue">{formatMoney(o.overdue)}</span> : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </>
  );
}
