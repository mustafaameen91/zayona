import type { Metadata } from "next";
import { Printer } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/shell/PageHeader";
import { EmptyState, Panel, Table } from "@/components/ui";
import { formatMoney, type Currency } from "@/lib/money";
import { formatDate, todayBaghdad } from "@/lib/dates";
import { AddPartnerForm, MoneyForm } from "./PartnerForms";
import { PartnerName } from "./RenameForm";

export const metadata: Metadata = { title: "الشركاء" };

export default async function PartnersPage() {
  const { supabase } = await requireUser();
  const [{ data: partners }, { data: injections }, { data: repayments }, settings] = await Promise.all([
    supabase.from("partner_balances").select("*").order("name"),
    supabase.from("partner_injections").select("*, partners(name)").order("entry_date", { ascending: false }).limit(100),
    supabase.from("partner_repayments").select("*, partners(name)").order("entry_date", { ascending: false }).limit(100),
    getSettings(supabase),
  ]);
  const history = [
    ...(injections ?? []).map((i) => ({ ...i, kind: "تعزيز" as const })),
    ...(repayments ?? []).map((r) => ({ ...r, kind: "تسديد" as const })),
  ].sort((a, b) => b.entry_date.localeCompare(a.entry_date) || b.created_at.localeCompare(a.created_at));

  return (
    <>
      <PageHeader title="الشركاء" description="تعزيز الصندوق إيراد للشركة، بس يظل دين بذمتها للشريك لحد ما يتسدد." />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] items-start">
        <div className="flex flex-col gap-6">
          {!partners?.length ? (
            <EmptyState title="ماكو شركاء مسجلين" body="أضف الشريكين بأسمائهم حتى تقدر تسجل تعزيزات الصندوق." />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {partners.map((p) => (
                <Panel key={p.partner_id} className="p-5">
                  <PartnerName id={p.partner_id!} name={p.name!} />
                  <dl className="mt-3 grid grid-cols-3 gap-2 text-[14px]">
                    <div>
                      <dt className="text-ink-soft">عزّز</dt>
                      <dd className="font-medium">{formatMoney(p.injected_iqd)}</dd>
                    </div>
                    <div>
                      <dt className="text-ink-soft">تسدد له</dt>
                      <dd className="font-medium">{formatMoney(p.repaid_iqd)}</dd>
                    </div>
                    <div>
                      <dt className="text-ink-soft">بذمة الشركة</dt>
                      <dd className={`font-semibold ${Number(p.owed_iqd) > 0 ? "text-gold-600" : ""}`}>{formatMoney(p.owed_iqd)}</dd>
                    </div>
                  </dl>
                </Panel>
              ))}
            </div>
          )}
          {history.length > 0 && (
            <section>
              <h2 className="text-[16px] font-semibold mb-3">آخر الحركات</h2>
              <Table>
                <thead>
                  <tr>
                    <th>التاريخ</th>
                    <th>الشريك</th>
                    <th>الحركة</th>
                    <th>المبلغ</th>
                    <th>بالدينار</th>
                    <th>
                      <span className="sr-only">طباعة</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={`${h.kind}-${h.id}`}>
                      <td className="whitespace-nowrap text-ink-soft">{formatDate(h.entry_date)}</td>
                      <td>{h.partners?.name}</td>
                      <td>{h.kind === "تعزيز" ? <span className="text-paid">تعزيز صندوق</span> : "تسديد للشريك"}</td>
                      <td className="whitespace-nowrap">{formatMoney(h.amount, h.currency as Currency)}</td>
                      <td className="whitespace-nowrap">{formatMoney(h.amount_iqd)}</td>
                      <td className="text-end">
                        {h.kind === "تعزيز" && (
                          <a href={`/print/injection/${h.id}`} target="_blank" rel="noreferrer" aria-label={`طباعة سند قبض ${h.number}`} className="inline-grid place-items-center h-8 w-8 rounded-[8px] text-ink-soft hover:bg-ground hover:text-ink">
                            <Printer size={16} aria-hidden />
                          </a>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </section>
          )}
        </div>
        <div className="flex flex-col gap-4">
          {!!partners?.length && <MoneyForm partners={partners.map((p) => ({ id: p.partner_id!, name: p.name! }))} defaultRate={Number(settings.default_usd_rate)} today={todayBaghdad()} />}
          <AddPartnerForm />
        </div>
      </div>
    </>
  );
}
