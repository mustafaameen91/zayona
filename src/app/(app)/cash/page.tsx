import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/shell/PageHeader";
import { EmptyState, Table } from "@/components/ui";
import { formatMoney, type Currency } from "@/lib/money";
import { formatDate, todayBaghdad } from "@/lib/dates";
import { LEDGER_KIND, ledgerHref, monthRange, readMonth } from "@/lib/ledger";
import { TransferForm } from "./TransferForm";
import { OpeningForm } from "./OpeningForm";

export const metadata: Metadata = { title: "الصناديق" };

export default async function CashPage(props: PageProps<"/cash">) {
  const sp = await props.searchParams;
  const month = readMonth(sp.month, todayBaghdad().slice(0, 7));
  const box: Currency = sp.box === "USD" ? "USD" : "IQD";
  const { start, end } = monthRange(month);
  const { supabase } = await requireUser();

  const [{ data: balances }, { data: openingRaw }, { data: rows }, settings, { data: openings }] = await Promise.all([
    supabase.from("box_balances").select("*"),
    supabase.rpc("box_balance_before", { p_box: box, p_date: start }),
    supabase.from("cash_ledger").select("*").eq("box", box).gte("entry_date", start).lt("entry_date", end).order("entry_date").order("created_at"),
    getSettings(supabase),
    supabase.from("opening_balances").select("box"),
  ]);
  const missingOpening = (["IQD", "USD"] as const).filter((c) => !openings?.some((o) => o.box === c));
  const balanceOf = (c: Currency) => Number(balances?.find((b) => b.box === c)?.balance ?? 0);
  const opening = Number(openingRaw ?? 0);
  const lines = (rows ?? []).reduce<{ row: NonNullable<typeof rows>[number]; running: number }[]>((acc, row) => {
    const prev = acc.at(-1)?.running ?? opening;
    acc.push({ row, running: prev + Number(row.amount_in) - Number(row.amount_out) });
    return acc;
  }, []);
  const totalIn = lines.reduce((a, l) => a + Number(l.row.amount_in), 0);
  const totalOut = lines.reduce((a, l) => a + Number(l.row.amount_out), 0);

  return (
    <>
      <PageHeader title="الصناديق" description="الرصيد محسوب من كل حركة فلوس: المبيعات والأقساط، والمصروفات، والموردين، والشركاء، والتحويلات." />
      <div className="grid gap-3 sm:grid-cols-2 mb-6">
        {(["IQD", "USD"] as const).map((c) => (
          <Link key={c} href={`?box=${c}&month=${month}`} aria-current={box === c ? "true" : undefined} className={`rounded-[var(--radius-panel)] border px-5 py-4 transition-colors ${box === c ? "border-velvet-900 bg-velvet-900 text-white" : "border-line bg-panel hover:border-velvet-200"}`}>
            <p className={`text-[13.5px] ${box === c ? "text-velvet-100" : "text-ink-soft"}`}>صندوق {c === "IQD" ? "الدينار" : "الدولار"}</p>
            <p className={`mt-1 text-[24px] font-semibold ${balanceOf(c) < 0 ? (box === c ? "text-gold-300" : "text-overdue") : ""}`}>{formatMoney(balanceOf(c), c)}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] items-start">
        <div>
          <form className="mb-4 flex flex-wrap items-center gap-2">
            <input type="hidden" name="box" value={box} />
            <input type="month" name="month" defaultValue={month} dir="ltr" className="field w-auto" aria-label="الشهر" />
            <button className="btn-quiet">عرض</button>
            <p className="ms-auto text-[14px] text-ink-soft">
              أول الشهر {formatMoney(opening, box)} · داخل {formatMoney(totalIn, box)} · طالع {formatMoney(totalOut, box)}
            </p>
          </form>
          {!lines.length ? (
            <EmptyState title="ماكو حركات بهذا الشهر" body={`كل فلوس بال${box === "IQD" ? "دينار" : "دولار"} تدخل أو تطلع تظهر هنا.`} />
          ) : (
            <Table>
              <thead>
                <tr>
                  <th>التاريخ</th>
                  <th>البيان</th>
                  <th>داخل</th>
                  <th>طالع</th>
                  <th>الرصيد</th>
                </tr>
              </thead>
              <tbody>
                {lines.map(({ row, running }) => {
                  const href = ledgerHref(row.source!, row.link_id);
                  const label = `${LEDGER_KIND[row.kind!] ?? row.kind}${row.ref_number ? ` #${row.ref_number}` : ""}`;
                  return (
                    <tr key={`${row.source}-${row.ref_id}-${row.kind}`}>
                      <td className="whitespace-nowrap text-ink-soft">{formatDate(row.entry_date)}</td>
                      <td>{href ? <Link href={href} className="hover:underline underline-offset-4">{label}</Link> : label}</td>
                      <td className="whitespace-nowrap text-paid">{Number(row.amount_in) ? formatMoney(row.amount_in, box) : ""}</td>
                      <td className="whitespace-nowrap">{Number(row.amount_out) ? formatMoney(row.amount_out, box) : ""}</td>
                      <td className={`whitespace-nowrap font-medium ${running < 0 ? "text-overdue" : ""}`}>{formatMoney(running, box)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </div>
        <div className="flex flex-col gap-4">
          {missingOpening.length > 0 && <OpeningForm boxes={[...missingOpening]} today={todayBaghdad()} />}
          <TransferForm defaultRate={Number(settings.default_usd_rate)} today={todayBaghdad()} />
        </div>
      </div>
    </>
  );
}
