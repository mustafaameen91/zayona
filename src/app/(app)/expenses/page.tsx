import type { Metadata } from "next";
import { Banknote, PieChart } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { FileText, Printer } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/shell/PageHeader";
import { EmptyState, Panel, Table } from "@/components/ui";
import { formatMoney, type Currency, formatAmount } from "@/lib/money";
import { formatDate, todayBaghdad } from "@/lib/dates";
import { monthRange, readMonth } from "@/lib/ledger";
import { ExpenseForm, TypeForm } from "./ExpenseForms";
import { toggleExpenseType } from "./actions";

export const metadata: Metadata = { title: "المصروفات" };

export default async function ExpensesPage(props: PageProps<"/expenses">) {
  const sp = await props.searchParams;
  const month = readMonth(sp.month, todayBaghdad().slice(0, 7));
  const type = typeof sp.type === "string" ? sp.type : "";
  const { start, end } = monthRange(month);
  const { supabase } = await requireUser();

  let q = supabase.from("expenses").select("*, expense_types(name)").gte("spent_on", start).lt("spent_on", end).order("spent_on", { ascending: false }).order("number", { ascending: false });
  if (type) q = q.eq("type_id", type);
  const [{ data: expenses }, { data: types }, settings] = await Promise.all([q, supabase.from("expense_types").select("*").order("name"), getSettings(supabase)]);
  const receipts = (expenses ?? []).filter((e) => e.receipt_path);
  const signed = receipts.length ? (await supabase.storage.from("receipts").createSignedUrls(receipts.map((e) => e.receipt_path!), 3600)).data ?? [] : [];
  const urlOf = new Map(receipts.map((e, i) => [e.id, signed[i]?.signedUrl]));
  const total = (expenses ?? []).reduce((a, e) => a + Number(e.amount_iqd), 0);
  const byType = Object.entries(Object.groupBy(expenses ?? [], (e) => e.expense_types?.name ?? "—"))
    .map(([name, rows]) => ({ name, sum: rows!.reduce((a, e) => a + Number(e.amount_iqd), 0) }))
    .sort((a, b) => b.sum - a.sum);

  return (
    <>
      <PageHeader title="المصروفات" description={`مجموع الشهر ${formatMoney(total)}`} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] items-start">
        <div className="flex flex-col gap-5">
          <form className="flex flex-wrap gap-2">
            <input type="month" name="month" defaultValue={month} dir="ltr" className="field w-auto" aria-label="الشهر" />
            <select name="type" defaultValue={type} className="field w-auto" aria-label="النوع">
              <option value="">كل الأنواع</option>
              {(types ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <button className="btn-quiet">عرض</button>
          </form>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
            <StatCard icon={Banknote} tone="red" label="مصروفات الشهر" value={formatAmount(total)} unit="د.ع" note={`${expenses?.length ?? 0} مصروف`} />
            <StatCard icon={PieChart} tone="gold" label="أكبر بند" value={byType[0]?.name ?? "—"} note={byType[0] ? `${formatAmount(byType[0].sum)} د.ع` : undefined} />
            <StatCard icon={FileText} tone="blue" label="بإيصال" value={`${receipts.length} من ${expenses?.length ?? 0}`} />
          </div>
          {byType.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {byType.map((t) => (
                <span key={t.name} className="rounded-full border border-line bg-panel px-3.5 py-1.5 text-[13.5px]">
                  {t.name}: <strong className="font-semibold">{formatMoney(t.sum)}</strong>
                </span>
              ))}
            </div>
          )}
          {!expenses?.length ? (
            <EmptyState title="ماكو مصروفات بهذا الشهر" body="سجّل المصروف ويّا صورة الإيصال، ويطلع من الصندوق لحاله." />
          ) : (
            <Table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>التاريخ</th>
                  <th>النوع</th>
                  <th>المبلغ</th>
                  <th>صرف / استلم</th>
                  <th>ملاحظات</th>
                  <th>الإيصال</th>
                  <th>
                    <span className="sr-only">طباعة</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((e) => (
                  <tr key={e.id}>
                    <td className="text-ink-soft">{e.number}</td>
                    <td className="whitespace-nowrap text-ink-soft">{formatDate(e.spent_on)}</td>
                    <td>{e.expense_types?.name}</td>
                    <td className="whitespace-nowrap">
                      {formatMoney(e.amount, e.currency as Currency)}
                      {e.currency === "USD" && <span className="block text-[12.5px] text-ink-faint">{formatMoney(e.amount_iqd)}</span>}
                    </td>
                    <td className="text-ink-soft">{[e.paid_by, e.received_by].filter(Boolean).join(" ← ") || "—"}</td>
                    <td className="text-ink-soft">{e.notes ?? ""}</td>
                    <td>
                      {urlOf.get(e.id) ? (
                        <a href={urlOf.get(e.id)!} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-velvet-700 hover:underline underline-offset-4">
                          <FileText size={16} aria-hidden /> عرض
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="text-end">
                      <a href={`/print/expense/${e.id}`} target="_blank" rel="noreferrer" aria-label={`طباعة سند صرف ${e.number}`} className="inline-grid place-items-center h-8 w-8 rounded-[8px] text-ink-soft hover:bg-ground hover:text-ink">
                        <Printer size={16} aria-hidden />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </div>
        <div className="flex flex-col gap-4">
          <ExpenseForm types={(types ?? []).filter((t) => t.active)} defaultRate={Number(settings.default_usd_rate)} today={todayBaghdad()} />
          <Panel className="p-5">
            <h2 className="text-[15px] font-semibold mb-3">أنواع المصروفات</h2>
            <ul className="mb-3 flex flex-wrap gap-2">
              {(types ?? []).map((t) => (
                <li key={t.id}>
                  <form action={toggleExpenseType}>
                    <input type="hidden" name="id" value={t.id} />
                    <input type="hidden" name="active" value={String(!t.active)} />
                    <button title={t.active ? "اضغط للإيقاف" : "اضغط للتفعيل"} className={`h-8 px-3 rounded-full border text-[13.5px] ${t.active ? "border-velvet-200 bg-velvet-100 text-velvet-900" : "border-line text-ink-faint line-through"}`}>
                      {t.name}
                    </button>
                  </form>
                </li>
              ))}
            </ul>
            <TypeForm />
          </Panel>
        </div>
      </div>
    </>
  );
}
