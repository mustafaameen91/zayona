import type { Metadata } from "next";
import Link from "next/link";
import { Phone } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import { Badge, EmptyState, Panel } from "@/components/ui";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { formatMoney } from "@/lib/money";
import { count, formatDate } from "@/lib/dates";

export const metadata: Metadata = { title: "الاستحصال" };

export default async function CollectionsPage(props: PageProps<"/collections">) {
  const sp = await props.searchParams;
  const tab = sp.tab === "overdue" ? "overdue" : "today";
  const { supabase } = await requireUser();
  const [{ data: rows }, { data: reps }] = await Promise.all([
    supabase.from("collection_list").select("*").order("days_late", { ascending: false }),
    supabase.from("employees").select("id, name").eq("is_rep", true),
  ]);
  const repName = new Map((reps ?? []).map((r) => [r.id, r.name]));
  // Today = everything collectable now: due today plus anything still overdue.
  const list = (rows ?? []).filter((r) => (tab === "today" ? Number(r.due_today) + Number(r.overdue_amount) > 0 : Number(r.overdue_amount) > 0));
  const groups = Object.entries(Object.groupBy(list, (r) => (r.rep_id ? (repName.get(r.rep_id) ?? "مندوب") : "بدون مندوب"))).sort(([a], [b]) => (a === "بدون مندوب" ? 1 : b === "بدون مندوب" ? -1 : a.localeCompare(b)));
  const total = list.reduce((a, r) => a + (tab === "today" ? Number(r.due_today) + Number(r.overdue_amount) : Number(r.overdue_amount)), 0);

  return (
    <>
      <PageHeader title="الاستحصال" description={`${list.length} عميل · ${formatMoney(total)}`} />
      <nav aria-label="القائمة" className="mb-5 inline-flex rounded-[var(--radius-control)] border border-line bg-panel p-1">
        {(
          [
            ["today", "استحصال اليوم"],
            ["overdue", "المتأخرين"],
          ] as const
        ).map(([t, label]) => (
          <Link key={t} href={`?tab=${t}`} aria-current={tab === t ? "page" : undefined} className={`h-9 px-4 grid place-items-center rounded-[8px] text-[14.5px] ${tab === t ? "bg-velvet-900 text-white" : "text-ink-soft hover:bg-ground"}`}>
            {label}
          </Link>
        ))}
      </nav>
      {!list.length ? (
        <EmptyState title={tab === "today" ? "ماكو استحصال اليوم" : "ماكو متأخرين"} body={tab === "today" ? "كل الأقساط المستحقة لحد اليوم مسددة." : "كل العملاء ملتزمين بالسداد."} />
      ) : (
        <div className="flex flex-col gap-6">
          {groups.map(([rep, items]) => (
            <section key={rep}>
              <h2 className="mb-2.5 text-[15px] font-semibold text-ink-soft">
                {rep} <span className="font-normal">· {items!.length}</span>
              </h2>
              <ul className="flex flex-col gap-2">
                {items!.map((r) => {
                  const amount = tab === "today" ? Number(r.due_today) + Number(r.overdue_amount) : Number(r.overdue_amount);
                  const late = Number(r.overdue_amount) > 0;
                  return (
                    <li key={r.sale_id}>
                      <Panel className={`p-4 flex flex-wrap items-center gap-x-5 gap-y-3 ${late ? "border-overdue/30" : ""}`}>
                        <div className="min-w-0 flex-1 basis-56">
                          <Link href={`/customers/${r.customer_id}`} className="font-semibold hover:underline underline-offset-4">
                            {r.customer_name}
                          </Link>
                          <p className="text-[13px] text-ink-soft">
                            بيعة #{r.sale_number} · {r.plan_name}
                            {late && ` · متأخر من ${formatDate(r.oldest_overdue)}`}
                          </p>
                        </div>
                        <div className="text-end">
                          <p className={`text-[17px] font-semibold ${late ? "text-overdue" : ""}`}>{formatMoney(amount)}</p>
                          {late ? <Badge tone="overdue">{count(Number(r.overdue_count), "قسط", "أقساط")} · {r.days_late} يوم</Badge> : <Badge tone="due">مستحق اليوم</Badge>}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {r.phone && (
                            <a href={`tel:${r.phone}`} aria-label={`اتصال ${r.customer_name}`} className="grid place-items-center h-9 w-9 rounded-[var(--radius-control)] border border-line hover:bg-ground">
                              <Phone size={16} aria-hidden />
                            </a>
                          )}
                          <WhatsAppButton phone={r.phone} name={r.customer_name!} amount={amount} overdue={late} />
                          <Link href={`/sales/${r.sale_id}`} className="btn-primary h-9 px-3.5 text-[13.5px]">
                            تسجيل دفعة
                          </Link>
                        </div>
                      </Panel>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
